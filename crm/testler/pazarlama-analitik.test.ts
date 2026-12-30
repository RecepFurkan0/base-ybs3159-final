import assert from "node:assert/strict";
import { test } from "node:test";
import { uret } from "../src/data/uretici.ts";
import { DONEM_BASI, DONEM_SONU } from "../src/data/donem.ts";
import { besliPuan, kanalPerformansi, kohortlar, musteriGeliri, rfmIzgarasi, rfmPuanlari, segmentle, segmentOzeti, SEGMENTLER } from "../src/domain/analitik.ts";
import { hesapla, hizmetDagilimi, kpiVerisi, type Filtre } from "../src/domain/kpi.ts";
import { edinimKanallari, hedefListe, kampanyaGelirleri, kampanyaHunileri } from "../src/domain/pazarlama.ts";
import type { Veri } from "../src/domain/tipler.ts";
import { ornekVeri } from "./ornek.ts";

const { veri } = uret();
const v = kpiVerisi(veri);
const KASIM: Filtre = { bas: "2026-11-01", bit: "2026-11-30", segment: null, hizmet: null };
const HEPSI: Filtre = { ...KASIM, bas: DONEM_BASI };

// ---- Pazarlama ----
test("PZ-1: aynı kişinin tekrar eden olayı bir kişi sayılır", () => {
  const v2: Veri = { ...ornekVeri(), campaigns: [{ CampaignID: "K1", CampaignName: "Deneme", Channel: "e-posta", TargetSegment: null, StartDate: "2026-11-01", EndDate: "2026-11-30", Budget: 30000 }] };
  const olay = (no: number, kisi: string, tur: Veri["campaignEvents"][number]["EventType"]) =>
    ({ EventID: `E${no}`, CampaignID: "K1", CustomerID: kisi, EventType: tur, EventDate: "2026-11-02T10:00:00+03:00", BookingID: null });
  v2.campaignEvents = [olay(1, "C1", "görüntüleme"), olay(2, "C1", "tıklama"), olay(3, "C1", "tıklama"), olay(4, "C1", "tıklama"), olay(5, "C2", "görüntüleme"), olay(6, "C1", "dönüşüm")];
  const [k] = kampanyaHunileri(v2);
  assert.deepEqual(k!.kisi, { "görüntüleme": 2, "tıklama": 1, "başvuru": 0, "dönüşüm": 1 });
  assert.equal(k!.donusumBasi, 30000);
});

test("PZ-1: sentetik kampanyalarda her adım bir öncekinden büyük olamaz", () => {
  const h = kampanyaHunileri(veri);
  assert.equal(h.length, veri.campaigns.length);
  for (const { kisi } of h) {
    assert.ok(kisi["tıklama"] <= kisi["görüntüleme"]);
    assert.ok(kisi["başvuru"] <= kisi["tıklama"]);
    assert.ok(kisi["dönüşüm"] <= kisi["başvuru"]);
  }
});

test("PZ-2: kanal başına kayıtlı ve ücretli müşteri, toplam müşteri sayısına eşit", () => {
  const k = edinimKanallari(v, DONEM_BASI, DONEM_SONU);
  assert.equal(k.reduce((t, x) => t + x.kayitli, 0), veri.customers.length);
  for (const x of k) assert.ok(x.ucretli <= x.kayitli);
});

test("PZ-3: izinsiz ve arşivdeki müşteri hedef listesine girmez, sayıları yazılır", () => {
  const ornek = ornekVeri();
  ornek.customers[1]!.Status = "arşiv";
  ornek.consents = [
    { ConsentID: "R1", CustomerID: "C1", Channel: "sms", PermissionStatus: "izinli", UpdatedAt: "2026-11-01T10:00:00+03:00" },
    { ConsentID: "R2", CustomerID: "C1", Channel: "sms", PermissionStatus: "izinsiz", UpdatedAt: "2026-11-20T10:00:00+03:00" },
    { ConsentID: "R3", CustomerID: "C4", Channel: "sms", PermissionStatus: "izinli", UpdatedAt: "2026-11-05T10:00:00+03:00" },
    { ConsentID: "R4", CustomerID: "C2", Channel: "sms", PermissionStatus: "izinli", UpdatedAt: "2026-11-05T10:00:00+03:00" },
  ];
  const l = hedefListe(ornek, () => true, "sms");
  assert.deepEqual([l.segmentte, l.izinsiz, l.arsiv, l.hedef.map((c) => c.CustomerID)], [4, 3, 1, ["C4"]]);
  const ogrenci = hedefListe(ornek, (c) => c.CustomerType === "öğrenci", "sms");
  assert.equal(ogrenci.segmentte, 3);
});

// ---- Analitik ----
test("AN-1: her müşteri tek bir segmentte, segmentler kayıtlardan hesaplanır", () => {
  const o = segmentle(v, DONEM_SONU, DONEM_BASI);
  assert.equal(o.length, veri.customers.length);
  const ozet = segmentOzeti(o);
  assert.equal(ozet.reduce((t, s) => t + s.kisi, 0), veri.customers.length);
  assert.deepEqual(ozet.map((s) => s.segment), [...SEGMENTLER]);
  for (const m of o) {
    if (m.segment === "henüz gelmedi") assert.equal(m.sonGelis, null);
    if (m.segment === "kaybedilmek üzere") assert.ok(m.gecenGun! >= 30 && m.gecenGun! <= 90);
    if (m.segment === "kaybedildi") assert.ok(m.gecenGun! > 90);
    if (m.segment === "sadık") assert.ok(m.siklik >= 6 && m.gecenGun! < 30);
  }
});

test("AN-1: sözlük örneğinde segmentler", () => {
  const o = segmentle(kpiVerisi(ornekVeri()), "2026-11-30", "2026-01-01");
  const s = Object.fromEntries(o.map((m) => [m.musteri.CustomerID, m.segment]));
  // C1 ve C5 Kasım'da ilk kez ücretli geldi; C3'ün etkinliği ücretli; C2 iptal etti, C4 gelmedi
  assert.deepEqual(s, { C1: "yeni", C2: "henüz gelmedi", C3: "kaybedilmek üzere", C4: "henüz gelmedi", C5: "yeni" });
});

test("AN-2: henüz yaşanmamış aylar 0 değil boş", () => {
  const k = kohortlar(v, DONEM_BASI, "2026-11-30");
  assert.ok(k.length > 0);
  const kasim = k.find((x) => x.ay === "2026-11")!;
  assert.equal(kasim.oranlar[0], 1);
  assert.equal(kasim.oranlar[1], null);
  const ocak = k.find((x) => x.ay === "2026-01")!;
  assert.equal(ocak.oranlar.filter((x) => x !== null).length, 11);
  for (const x of k) assert.equal(x.oranlar[0], 1);
});

test("AN-3: hizmet gelirleri ve kanal gelirleri Genel Bakış'taki net gelire eşit", () => {
  for (const f of [KASIM, HEPSI]) {
    const net = hesapla(v, f).netGelir;
    assert.equal(hizmetDagilimi(v, f).reduce((t, h) => t + h.netGelir, 0), net);
    assert.equal(kanalPerformansi(v, f).reduce((t, k) => t + k.netGelir, 0), net);
    assert.equal([...musteriGeliri(v, f.bas, f.bit).values()].reduce((t, x) => t + x, 0), net);
    assert.equal(kanalPerformansi(v, f).reduce((t, k) => t + k.aktif, 0), hesapla(v, f).aktif);
  }
});

test("Kampanya geliri: dönüşen rezervasyonun net geliri, aynı rezervasyon bir kez, iptal gelir getirmez", () => {
  const o = ornekVeri();
  o.campaigns = [{ CampaignID: "K1", CampaignName: "Deneme", Channel: "e-posta", TargetSegment: null, StartDate: "2026-11-01", EndDate: "2026-11-30", Budget: 50000 }];
  const olay = (no: number, b: string) => ({ EventID: `E${no}`, CampaignID: "K1", CustomerID: "C1", EventType: "dönüşüm" as const, EventDate: "2026-11-02T10:00:00+03:00", BookingID: b });
  o.campaignEvents = [olay(1, "B1"), olay(2, "B1"), olay(3, "B2"), olay(4, "B3")];
  // B1 200 TL + B2 300 TL; B1 iki kez sayılmaz, B3 iptal
  assert.equal(kampanyaGelirleri(kpiVerisi(o)).get("K1"), 50000);
});

test("RFM: beşli dilim puanı, eşit değerler aynı puanı alır", () => {
  const l = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.deepEqual(l.map((x) => besliPuan(l, x)), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  const esit = [3, 3, 3, 3, 9];
  assert.deepEqual(esit.map((x) => besliPuan(esit, x)), [1, 1, 1, 1, 5]);
});

test("RFM: ücretli kullanımı olan herkes ızgarada tek hücrede", () => {
  const l = rfmPuanlari(v, DONEM_SONU, DONEM_BASI);
  assert.equal(l.length, new Set(v.kullanimlar.filter((k) => k.ucretli && k.gun <= DONEM_SONU).map((k) => k.b.CustomerID)).size);
  for (const x of l) for (const p of [x.r, x.f, x.m]) assert.ok(p >= 1 && p <= 5);
  const iz = rfmIzgarasi(l);
  assert.equal(iz.length, 25);
  assert.equal(iz.reduce((t, h) => t + h.kisi, 0), l.length);
  const enYeni = l.filter((x) => x.r === 5), enEski = l.filter((x) => x.r === 1);
  assert.ok(Math.max(...enYeni.map((x) => x.gecenGun)) <= Math.min(...enEski.map((x) => x.gecenGun)));
});
