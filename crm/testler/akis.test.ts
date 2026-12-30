import assert from "node:assert/strict";
import { test } from "node:test";
import { akisaBol, type AkisVerisi } from "../src/data/akis.ts";
import { uret } from "../src/data/uretici.ts";
import { gunu, tutarlilikSorunlari } from "../src/domain/kurallar.ts";
import { rezervasyonYildizi, YILDIZ_HAKKI } from "../src/domain/yildiz.ts";

const { veri } = uret();
const ANLAR = ["2026-11-30T12:00:00+03:00", "2026-12-22T09:00:00+03:00", "2026-12-29T14:30:00+03:00", "2027-01-15T00:00:00+03:00"];

test("hangi anda bölünürse bölünsün veri tutarlıdır ve gelecekten kayıt taşımaz", () => {
  for (const an of ANLAR) {
    const { simdiki, akis } = akisaBol(veri, an);
    const t = Date.parse(an);
    assert.deepEqual(tutarlilikSorunlari(simdiki), [], an);
    assert.ok(simdiki.bookings.every((b) => Date.parse(b.CreatedAt) <= t && (b.CancelledAt === null || Date.parse(b.CancelledAt) <= t)));
    assert.ok(simdiki.bookings.every((b) => !["tamamlandı", "no-show"].includes(b.Status) || Date.parse(b.EndAt ?? b.StartAt) <= t));
    assert.ok(simdiki.bookings.some((b) => gunu(b.StartAt) === an.slice(0, 10)), `${an} gününde rezervasyon olmalı`);
    // Az talepli bir günde hepsi işleme alınmış olabilir; en az bir çözülmemiş talep yeter
    assert.ok(simdiki.tickets.some((x) => x.Status === "açık" || x.Status === "işlemde"), an);
    assert.ok(akis.every((o, i) => Date.parse(o.Zaman) > t && o.Sira === i + 1));
  }
});
test("ikram içecek: her anda verilen, kazanılanı aşmaz ve müşterinin geldiği gün verilir", () => {
  for (const an of ANLAR) {
    const { simdiki } = akisaBol(veri, an);
    const yildiz = new Map<string, number>(), verilen = new Map<string, number>();
    for (const b of simdiki.bookings) yildiz.set(b.CustomerID, (yildiz.get(b.CustomerID) ?? 0) + rezervasyonYildizi(b));
    for (const x of simdiki.redemptions) verilen.set(x.CustomerID, (verilen.get(x.CustomerID) ?? 0) + 1);
    for (const [id, n] of verilen) assert.ok(n <= Math.floor((yildiz.get(id) ?? 0) / YILDIZ_HAKKI), `${an} ${id}`);
    const hak = [...yildiz.values()].reduce((t, y) => t + Math.floor(y / YILDIZ_HAKKI), 0);
    const pay = simdiki.redemptions.length / hak;
    assert.ok(pay > 0.5 && pay < 0.75, `${an}: kazanılan içeceklerin ${pay} kadarı verilmiş`);
    const gelis = new Set(simdiki.bookings.map((b) => `${b.CustomerID}|${gunu(b.StartAt)}`));
    const gunlu = simdiki.redemptions.filter((x) => gelis.has(`${x.CustomerID}|${gunu(x.RedeemedAt)}`)).length;
    assert.ok(gunlu / simdiki.redemptions.length > 0.98);
    assert.ok(simdiki.redemptions.every((x) => Date.parse(x.RedeemedAt) <= Date.parse(an)));
  }
});
test("sıra baştan sona işlenince üretilen verinin tamamına ulaşılır", () => {
  const { simdiki, akis } = akisaBol(veri, ANLAR[1]!);
  const son = structuredClone(simdiki) as unknown as Record<keyof AkisVerisi, Record<string, unknown>[]>;
  const yer = new Map(Object.entries(son).flatMap(([t, l]) => l.map((r) => [`${t}|${Object.values(r)[0]}`, r] as const)));
  for (const o of akis) {
    if (o.Zaman > "2027-01-31T12:00:00+03:00") continue;
    const r = yer.get(`${o.Tablo}|${o.Kimlik}`);
    assert.equal(r ? r["Status"] : null, o.Onceki, `${o.Tablo} ${o.Kimlik}`);
    if (r) Object.assign(r, o.Satir);
    else { const y = { ...o.Satir }; yer.set(`${o.Tablo}|${o.Kimlik}`, y); son[o.Tablo].push(y); }
  }
  for (const t of ["customers", "bookings", "bookingItems", "consents", "campaignEvents", "interactions"] as const) assert.equal(son[t].length, veri[t].length, t);
  // Onay bekleme süresi üretimden sonraya sarkan birkaç kayıt dışında durumlar da aynıdır
  const durum = new Map(veri.bookings.map((b) => [b.BookingID, b.Status]));
  const farkli = son.bookings.filter((b) => !["beklemede", "onaylandı"].includes(b["Status"] as string) && durum.get(b["BookingID"] as string) !== b["Status"]);
  assert.deepEqual(farkli, []);
});
