import assert from "node:assert/strict";
import { test } from "node:test";
import { uret } from "../src/data/uretici.ts";
import { musteriSatirlari, panoVerisi, rfmSatirlari } from "../src/domain/pano.ts";
import { musteriProfili } from "../src/domain/profil.ts";

const v = panoVerisi({ ...uret().veri, contacts: [], siteBookings: [], messages: [], redemptions: [], replies: [], campaignEmails: [] });

test("profil sayıları müşteri listesi ve RFM ile aynıdır", () => {
  const rfm = new Map(rfmSatirlari(v, null).map((x) => [x.id, x]));
  for (const s of musteriSatirlari(v, null).slice(0, 25)) {
    const p = musteriProfili(v, s.id)!;
    assert.deepEqual(p.ozet, s);
    assert.deepEqual(p.rfm, rfm.get(s.id) ?? null);
  }
});

test("geçmiş yalnız o müşterinin kayıtlarıdır ve en yeni önce gelir", () => {
  const id = v.veri.tickets[0]!.CustomerID;
  const p = musteriProfili(v, id)!;
  const beklenen = v.rez.filter((r) => r.musteri === id).length + (["tickets", "interactions", "memberships"] as const).reduce((t, k) => t + v.veri[k].filter((x) => x.CustomerID === id).length, 0);
  assert.equal(p.olaylar.length, beklenen);
  const z = p.olaylar.map((o) => Date.parse(o.an));
  assert.deepEqual(z, [...z].sort((a, b) => b - a));
});

test("RFM gününden sonra gelen müşterinin ziyareti profilde görünür", () => {
  const ornek = v.rez.find((r) => r.b.Status === "tamamlandı" && r.alanId !== null)!;
  const p = musteriProfili({ ...v, rez: [{ ...ornek, tarih: "2026-12-18" }] }, ornek.musteri)!;
  assert.equal(p.rfm, null);
  assert.equal(p.ozet.ziyaret, 1);
  assert.equal(p.ozet.sonZiyaret, "2026-12-18");
});

test("olmayan müşteride null döner", () => assert.equal(musteriProfili(v, "YOK"), null));
