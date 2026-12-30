import assert from "node:assert/strict";
import { test } from "node:test";
import { ALANLAR, HIZMETLER } from "../src/data/katalog.ts";
import {
  aylikGelir, donem, gelirTrendi, hazirDonem, kampanyaSonuclari, destekOzeti, musteriSatirlari, ozet, panoVerisi, rezervasyonOzeti, donemRezervasyonlari,
  rfmSegmenti, rPuani, saatlikDolulukOrani,
} from "../src/domain/pano.ts";
import type { Booking, CrmVerisi, Customer } from "../src/domain/tipler.ts";

const an = (g: string, s: string) => `${g}T${s}:00+03:00`;
const m = (no: number, CustomerType: Customer["CustomerType"]): Customer =>
  ({ CustomerID: `C${no}`, DisplayName: `Müşteri ${no}`, CustomerType, AcquisitionChannel: "site", CreatedAt: an("2026-10-01", "10:00"), Status: "aktif", IsSynthetic: true });
const r = (BookingID: string, CustomerID: string, SpaceID: string | null, gun: string, bas: string, bit: string | null, Status: Booking["Status"], UnitsReserved = 1): Booking => ({
  BookingID, CustomerID, SpaceID, MembershipID: null, Channel: "site", CreatedAt: an("2026-10-01", "09:00"), StartAt: an(gun, bas), EndAt: bit && an(gun, bit),
  UnitsReserved, Status, CancelledAt: null, RefundAmount: 0, RefundedAt: null,
});
const kalem = (BookingID: string, tl: number) => ({ BookingItemID: `${BookingID}-1`, BookingID, ServiceID: "SV01", Quantity: 1, UnitPriceAtSale: tl * 100, DiscountAmount: 0 });

/** C1 öğrenci: kabinde 2 saat + masada 6 saat geldi. C2 çalışan: oda iptal, kafede 110 TL, site mesajı. */
const veri = (): CrmVerisi => ({
  spaces: structuredClone(ALANLAR), services: structuredClone(HIZMETLER),
  customers: [m(1, "öğrenci"), m(2, "freelancer")],
  bookings: [
    r("B1", "C1", "SP1", "2026-11-10", "10:00", "12:00", "tamamlandı"),
    r("B2", "C1", "SP2", "2026-11-12", "06:00", "12:00", "tamamlandı"),
    r("B3", "C2", "SP3", "2026-11-12", "10:00", "13:00", "iptal"),
    r("B4", "C2", null, "2026-11-12", "15:00", null, "tamamlandı", 0),
    r("B5", "C1", "SP1", "2026-10-20", "10:00", "11:00", "tamamlandı"),
  ],
  bookingItems: [kalem("B1", 120), kalem("B2", 80), kalem("B3", 600), kalem("B4", 110), kalem("B5", 60)],
  memberships: [], interactions: [], consents: [], contacts: [], siteBookings: [], redemptions: [], replies: [], campaignEmails: [],
  tickets: [{ TicketID: "T1", CustomerID: "C1", BookingID: null, Category: "internet", Priority: "yüksek", Status: "kapandı", AssignedTo: null, CreatedAt: an("2026-11-11", "10:00"), ResolvedAt: an("2026-11-11", "13:30") }],
  messages: [{ MessageID: "M1", CustomerID: null, FullName: "Ziyaretçi", Email: "z@ornek.com", Subject: "Fiyat", Body: "Merhaba", Status: "açık", AssignedTo: null, MailStatus: "kapalı", PrivacyNoticeAt: an("2026-11-20", "10:00"), CreatedAt: an("2026-11-20", "10:00"), ResolvedAt: null }],
  campaigns: [{ CampaignID: "K1", CampaignName: "Kasım", Channel: "instagram", TargetSegment: null, StartDate: "2026-11-01", EndDate: "2026-11-30", Budget: 10000 }],
  campaignEvents: [{ EventID: "E1", CampaignID: "K1", CustomerID: "C2", EventType: "dönüşüm", EventDate: an("2026-11-12", "15:00"), BookingID: "B4" }],
});
const kasim = { bas: "2026-11-01", bit: "2026-11-30", segment: null };

test("hazır dönemler 30 Kasım'a göre; önceki dönem aynı uzunlukta", () => {
  assert.deepEqual(hazirDonem("son30"), ["2026-10-31", "2026-11-29"]);
  assert.deepEqual(hazirDonem("son7"), ["2026-11-23", "2026-11-29"]);
  assert.deepEqual(donem("2026-11-01", "2026-11-30").onceki, { bas: "2026-10-02", bit: "2026-10-31" });
  assert.equal(donem("2026-01-01", "2026-01-31").onceki, null);
});
test("genel bakış: gelir gelinen alan + kafe, iptal hariç; aktif ve tekrar ziyaretten", () => {
  const o = ozet(panoVerisi(veri()), kasim);
  assert.equal(o.simdi.gelir, 31000);
  // C1 alan kullandı, C2 yalnız kafeden alışveriş yaptı: ikisi de geldi
  assert.equal(o.simdi.aktif, 2);
  assert.equal(o.simdi.tekrar, 0.5);
  // Kabinde 2 saat; oda iptal; masa dolulukta sayılmaz. 25 birim (8 kabin, 17 oda) × 24 saat × 30 gün
  assert.equal(o.simdi.doluluk, 2 / (25 * 24 * 30));
  assert.equal(o.onceki?.gelir, 6000);
  assert.equal(ozet(panoVerisi(veri()), { ...kasim, segment: "Çalışan" }).simdi.gelir, 11000);
});
test("saatlik doluluk: kabin 10.00 ve 11.00 dilimlerinde dolu", () => {
  const s = saatlikDolulukOrani(panoVerisi(veri()), kasim);
  assert.deepEqual([s[9], s[10], s[11], s[12]], [0, 1 / (25 * 30), 1 / (25 * 30), 0]);
});
test("aylık gelir: bütün aylar görünür, seçili döneme değen aylar işaretli", () => {
  const a = aylikGelir(panoVerisi(veri()), kasim);
  assert.equal(a.length, 11);
  assert.equal(a[0]!.anahtar, "2026-01-01");
  assert.deepEqual(a.slice(-2).map((x) => [x.anahtar, x.gelir, x.secili]), [["2026-10-01", 6000, false], ["2026-11-01", 31000, true]]);
  // Ayın bir kısmı seçiliyse de ay seçili sayılır, çubuk bütün ayın gelirini gösterir
  const k = aylikGelir(panoVerisi(veri()), { ...kasim, bas: "2026-10-20" });
  assert.deepEqual(k.slice(-2).map((x) => [x.gelir, x.secili]), [[6000, true], [31000, true]]);
  assert.equal(aylikGelir(panoVerisi(veri()), { ...kasim, segment: "Çalışan" }).at(-1)!.gelir, 11000);
});

test("gelir trendi: hafta pazartesi başlar, dönem dışına taşan hafta kısmi", () => {
  const t = gelirTrendi(panoVerisi(veri()), kasim, "hafta");
  assert.equal(t[0]!.anahtar, "2026-10-26");
  assert.equal(t[0]!.kismi, true);
  assert.equal(t.find((x) => x.anahtar === "2026-11-09")!.gelir, 31000);
  assert.deepEqual(gelirTrendi(panoVerisi(veri()), { ...kasim, bas: "2026-10-01" }, "ay").map((x) => [x.anahtar, x.gelir]), [["2026-10-01", 6000], ["2026-11-01", 31000]]);
});
test("yıldız: her gelinen çalışma saati; 9 saat 1 içecek ve 4 biriken", () => {
  const c1 = musteriSatirlari(panoVerisi(veri()), null).find((x) => x.id === "C1")!;
  assert.deepEqual([c1.yildiz, c1.kazanilan, c1.ilerleme, c1.ziyaret, c1.sonZiyaret], [9, 1, 4, 3, "2026-11-12"]);
});
test("rezervasyonlar: kafe sayılmaz, iptal oranı alan rezervasyonlarından", () => {
  const o = rezervasyonOzeti(donemRezervasyonlari(panoVerisi(veri()), kasim));
  assert.deepEqual([o.toplam, o.tamamlandi, o.iptal, o.iptalOrani], [3, 2, 1, 1 / 3]);
});
test("kampanya: dönüşüm rezervasyonunun tutarı gelir; ilk ziyaret yeni müşteri", () => {
  const [k] = kampanyaSonuclari(panoVerisi(veri()));
  assert.deepEqual([k!.gelir, k!.net, k!.roi, k!.yeniMusteri], [11000, 1000, 0.1, 1]);
});
test("destek: site mesajı açık sayılır, kapanan kayıt çözülmüş ve süresi saat", () => {
  const d = destekOzeti(panoVerisi(veri()), kasim);
  assert.deepEqual([d.acik, d.acikSite, d.yeni, d.ortCozum], [1, 1, 2, 3.5]);
});
test("RFM: R gün eşikli, segment haritası", () => {
  assert.deepEqual([0, 7, 8, 30, 60, 61].map(rPuani), [5, 5, 4, 3, 2, 1]);
  assert.equal(rfmSegmenti(5, 5), "Şampiyonlar");
  assert.equal(rfmSegmenti(1, 5), "Kaybetmemeliyiz");
  assert.equal(rfmSegmenti(5, 1), "Yeni müşteriler");
  assert.equal(rfmSegmenti(3, 2), "Uyumak üzere");
});
