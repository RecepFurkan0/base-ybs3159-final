import assert from "node:assert/strict";
import { test } from "node:test";
import { uret } from "../src/data/uretici.ts";
import { aylar, aylikDagilim, edinimHunisi, hesapla, hizmetDagilimi, iadeyiDagit, kpiVerisi, oncekiDonem, oran, type Filtre } from "../src/domain/kpi.ts";
import { HIZMET_TURLERI, MUSTERI_TIPLERI, type Veri } from "../src/domain/tipler.ts";
import { ornekVeri } from "./ornek.ts";

const KASIM: Filtre = { bas: "2026-11-01", bit: "2026-11-30", segment: null, hizmet: null };
const ornek = (f: Partial<Filtre> = {}, degistir: (v: Veri) => void = () => {}) => {
  const v = ornekVeri();
  degistir(v);
  return hesapla(kpiVerisi(v), { ...KASIM, ...f });
};
const yuzde = (x: number | null) => (x === null ? null : Math.round(x * 1000) / 10);
const ozet = (k: ReturnType<typeof hesapla>) => ({
  net: k.netGelir / 100, kullanim: k.kullanim, aktif: k.aktif, yeni: k.yeni, tekrar: yuzde(oran(k.tekrar)),
  basi: k.aktif === 0 ? null : oran(k.musteriBasi)! / 100, iptal: yuzde(oran({ pay: k.iptal + k.noShow, payda: k.rezervasyon })),
});

// ---- docs/kpi-sozlugu.md bölüm 6 ----
test("sözlük örneği: Kasım", () => {
  assert.deepEqual(ozet(ornek()), { net: 1700, kullanim: 3, aktif: 2, yeni: 2, tekrar: 50, basi: 850, iptal: 40 });
});
test("sözlük örneği: önceki dönem 2–31 Ekim", () => {
  const onceki = oncekiDonem(KASIM, "2026-01-01")!;
  assert.deepEqual([onceki.bas, onceki.bit], ["2026-10-02", "2026-10-31"]);
  assert.deepEqual(ozet(ornek(onceki)), { net: 150, kullanim: 1, aktif: 1, yeni: 1, tekrar: 0, basi: 150, iptal: 0 });
});
test("sözlük örneği: görüşme kabini filtresi", () => {
  assert.deepEqual(ozet(ornek({ hizmet: "görüşme kabini" })), { net: 300, kullanim: 1, aktif: 1, yeni: 1, tekrar: 0, basi: 300, iptal: 66.7 });
});
test("sözlük örneği: doluluk", () => {
  // Sıra: FOCUS masası, PODS kabini, MEET odaları (17 oda)
  assert.deepEqual(ornek().doluluk!.map((d) => [d.pay, d.payda]), [[30, 72000], [7, 5760], [0, 12240]]);
});
test("boş dönemde tutar 0, oranlar hesaplanamaz", () => {
  assert.deepEqual(ozet(ornek({ bas: "2026-08-01", bit: "2026-08-31" })), { net: 0, kullanim: 0, aktif: 0, yeni: 0, tekrar: null, basi: null, iptal: null });
});
test("iade yapıldığı döneme yazılır", () => {
  const iade = (v: Veri) => { const b = v.bookings[1]!; b.RefundAmount = 5000; b.RefundedAt = "2026-12-05T10:00:00+03:00"; };
  assert.equal(ornek({}, iade).netGelir, 170000);
  assert.equal(ornek({ bas: "2026-12-01", bit: "2026-12-31" }, iade).netGelir, -5000);
});
test("gelire girmemiş iptalin iadesi düşülmez", () => {
  assert.equal(ornek({}, (v) => { const b = v.bookings[2]!; b.RefundAmount = 10000; b.RefundedAt = "2026-11-12T10:00:00+03:00"; }).netGelir, 170000);
});

// ---- Filtre ve sınır durumları ----
test("üyelik filtresi: gelir ödemeden, kullanım üyelik ziyaretinden", () => {
  const k = ornek({ hizmet: "üyelik" });
  assert.deepEqual([k.netGelir, k.kullanim, k.aktif], [120000, 1, 1]);
});
test("kafe filtresinde doluluk uygulanmaz", () => assert.equal(ornek({ hizmet: "kafe" }).doluluk, null));
test("dönem sınırını aşan rezervasyonun yalnız içerideki saatleri sayılır", () => {
  assert.equal(ornek({ bas: "2026-11-03", bit: "2026-11-03" }).doluluk![0]!.pay, 18);
  assert.equal(ornek({ bas: "2026-11-04", bit: "2026-11-04" }).doluluk![0]!.pay, 6);
});
test("aynı saatte iki MEET odası tutulursa iki birim dolar", () => {
  const k = ornek({ bas: "2026-10-01", bit: "2026-10-31" }, (v) => {
    v.bookings.push({ ...v.bookings[3]!, BookingID: "B7" });
    v.bookingItems.push({ ...v.bookingItems[3]!, BookingItemID: "BI7", BookingID: "B7" });
  });
  assert.equal(k.doluluk![2]!.pay, 2);
});
test("kapıdan ücretsiz ziyaret kullanım sayılmaz, rezervasyonla gelen sayılır", () => {
  const tanisma = (kanal: "kapıdan" | "site") => ornek({}, (v) => {
    v.bookings.push({ ...v.bookings[5]!, BookingID: "B7", MembershipID: null, Channel: kanal });
    v.bookingItems.push({ BookingItemID: "BI7", BookingID: "B7", ServiceID: "SV03", Quantity: 1, UnitPriceAtSale: 0, DiscountAmount: 0 });
  });
  assert.deepEqual([tanisma("kapıdan").kullanim, tanisma("kapıdan").rezervasyon], [3, 5]);
  assert.deepEqual([tanisma("site").kullanim, tanisma("site").aktif], [4, 2]);
});
test("önceki dönem verinin başından önceye taşarsa karşılaştırma yok", () => {
  assert.equal(oncekiDonem({ ...KASIM, bas: "2026-01-15", bit: "2026-01-31" }, "2026-01-01"), null);
});
test("iade kalemlere kuruş kaybı olmadan dağılır", () => {
  assert.deepEqual(iadeyiDagit(100, [100, 100, 100]), [34, 33, 33]);
  assert.deepEqual(iadeyiDagit(1000, [3000, 7000]), [300, 700]);
  assert.deepEqual(iadeyiDagit(0, [0]), [0]);
});
test("aylar doğru bölünür ve kısmi ay işaretlenir", () => {
  assert.deepEqual(aylar({ ...KASIM, bas: "2026-01-15", bit: "2026-03-31" }).map((a) => [a.ay, a.kismi, a.filtre.bas, a.filtre.bit]), [
    ["2026-01", true, "2026-01-15", "2026-01-31"], ["2026-02", false, "2026-02-01", "2026-02-28"], ["2026-03", false, "2026-03-01", "2026-03-31"],
  ]);
});

// ---- Üretilen veride her filtrede tutması gereken eşitlikler ----
const v = kpiVerisi(uret().veri);
test("kartlar ve grafikler her filtrede birbirini tutar", () => {
  for (const segment of [null, ...MUSTERI_TIPLERI]) for (const hizmet of [null, ...HIZMET_TURLERI]) for (const [bas, bit] of [["2026-01-01", "2026-11-30"], ["2026-11-01", "2026-11-30"], ["2026-05-10", "2026-09-20"]] as const) {
    const f: Filtre = { bas, bit, segment, hizmet };
    const ad = JSON.stringify(f);
    const k = hesapla(v, f);
    const ay = aylikDagilim(v, f);
    assert.equal(ay.reduce((t, a) => t + a.netGelir, 0), k.netGelir, `ay toplamı ${ad}`);
    assert.equal(hizmetDagilimi(v, f).reduce((t, h) => t + h.netGelir, 0), k.netGelir, `hizmet toplamı ${ad}`);
    for (const a of aylar(f)) {
      const s = ay.find((x) => x.ay === a.ay)!;
      assert.equal(s.yeni + s.tekrarGelen, hesapla(v, a.filtre).aktif, `müşteri toplamı ${ad}`);
    }
    assert.ok(k.yeni <= k.aktif && k.tekrar.pay <= k.aktif, ad);
    const h = edinimHunisi(v, f);
    assert.ok(h.ilgi >= h.ziyaret && h.ziyaret >= h.ucretli && h.ucretli >= h.tekrar, `huni ${ad}`);
    assert.ok((k.doluluk ?? []).every((d) => d.pay >= 0 && d.pay <= d.payda), `doluluk ${ad}`);
  }
});
test("segmentlerin geliri ve müşterisi toplamı verir", () => {
  const parca = MUSTERI_TIPLERI.map((segment) => hesapla(v, { ...KASIM, segment }));
  const k = hesapla(v, KASIM);
  assert.equal(parca.reduce((t, p) => t + p.netGelir, 0), k.netGelir);
  assert.equal(parca.reduce((t, p) => t + p.aktif, 0), k.aktif);
});

test("KPI kartı küçük grafiği: son 6 ay, son ay dönemin bittiği ay, Kasım kısmi değil", async () => {
  const { sonAylar } = await import("../src/domain/kpi.ts");
  const v = kpiVerisi(uret().veri);
  const s = sonAylar(v, KASIM, 6, "2026-01-01");
  assert.deepEqual(s.map((x) => x.ay), ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]);
  assert.equal(s.at(-1)!.kpi.netGelir, hesapla(v, KASIM).netGelir);
  assert.equal(sonAylar(v, { ...KASIM, bas: "2026-02-01", bit: "2026-02-10" }, 6, "2026-01-01").length, 2);
  assert.equal(sonAylar(v, { ...KASIM, bas: "2026-11-01", bit: "2026-11-15" }, 6, "2026-01-01").at(-1)!.kismi, true);
});
