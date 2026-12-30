import assert from "node:assert/strict";
import { test } from "node:test";
import { ALANLAR, HIZMETLER } from "../src/data/katalog.ts";
import { gunGelisleri, gunlukDoluluk, gunOzeti, varsayilanGun } from "../src/domain/gunluk.ts";
import { yeniMusteriSayisi } from "../src/domain/pano.ts";
import { panoVerisi } from "../src/domain/pano.ts";
import type { Booking, CrmVerisi, Customer } from "../src/domain/tipler.ts";

const an = (g: string, s: string) => `${g}T${s}:00+03:00`;
const m = (no: number, CustomerType: Customer["CustomerType"]): Customer =>
  ({ CustomerID: `C${no}`, DisplayName: `Müşteri ${no}`, CustomerType, AcquisitionChannel: "site", CreatedAt: an("2026-10-01", "10:00"), Status: "aktif", IsSynthetic: true });
const r = (BookingID: string, CustomerID: string, SpaceID: string | null, gun: string, bas: string, bit: string | null, Status: Booking["Status"], UnitsReserved = 1): Booking => ({
  BookingID, CustomerID, SpaceID, MembershipID: null, Channel: "site", CreatedAt: an("2026-10-01", "09:00"), StartAt: an(gun, bas), EndAt: bit && an(gun, bit),
  UnitsReserved, Status, CancelledAt: null, RefundAmount: 0, RefundedAt: null,
});

/** 12 Kasım: C1 kabinde 10–12 (check-in), C2 oda 10–13 iptal, C2 kafe, C3 oda4 11–13 bekliyor. C1 ilk kez 20 Ekim'de geldi. */
const veri = (): CrmVerisi => ({
  spaces: structuredClone(ALANLAR), services: structuredClone(HIZMETLER),
  customers: [m(1, "öğrenci"), m(2, "freelancer"), m(3, "ekip")],
  bookings: [
    r("B1", "C1", "SP1", "2026-11-12", "10:00", "12:00", "check-in"),
    r("B2", "C2", "SP3", "2026-11-12", "10:00", "13:00", "iptal"),
    r("B3", "C2", null, "2026-11-12", "15:00", null, "tamamlandı", 0),
    r("B4", "C3", "SP3", "2026-11-12", "11:00", "13:00", "beklemede"),
    r("B5", "C1", "SP1", "2026-10-20", "10:00", "11:00", "tamamlandı"),
    r("B6", "C2", "SP2", "2026-11-05", "06:00", "12:00", "tamamlandı"),
  ],
  bookingItems: [], memberships: [], interactions: [], consents: [], contacts: [], siteBookings: [],
  replies: [], campaignEmails: [],
  redemptions: [{ RedemptionID: "R1", CustomerID: "C1", ServiceID: "SV10", RedeemedAt: an("2026-11-12", "11:30") }],
  tickets: [], messages: [], campaigns: [], campaignEvents: [],
});

test("günün gelişleri: iptal ve kafe yok, saate göre sıralı", () => {
  assert.deepEqual(gunGelisleri(panoVerisi(veri()), "2026-11-12").map((x) => x.b.BookingID), ["B1", "B4"]);
});

test("gün özeti: gelecek, içeride, bekleyen, müşteri ve verilen içecek", () => {
  assert.deepEqual(gunOzeti(panoVerisi(veri()), "2026-11-12"), { gelis: 2, iceride: 1, beklemede: 1, musteri: 2, icecek: 1 });
});

test("günlük doluluk: saat başına 25 birimin (8 kabin, 17 oda) dolu payı, iptal yer tutmaz", () => {
  const d = gunlukDoluluk(panoVerisi(veri()), "2026-11-12");
  assert.equal(d.length, 24);
  assert.equal(d[9], 0);
  assert.equal(d[10], 1 / 25);
  assert.equal(d[11], 2 / 25);
  assert.equal(d[12], 1 / 25);
  assert.equal(d[13], 0);
});

test("varsayılan gün: bugünde rezervasyon yoksa verinin son günü", () => {
  const v = panoVerisi(veri());
  assert.equal(varsayilanGun(v, "2026-11-12", "2026-11-30"), "2026-11-12");
  assert.equal(varsayilanGun(v, "2026-12-17", "2026-11-30"), "2026-11-30");
});

test("yeni müşteri: ilk ziyareti dönemde olan, segmente göre", () => {
  const v = panoVerisi(veri());
  const kasim = { bas: "2026-11-01", bit: "2026-11-30", segment: null };
  // C1 ilk Ekim'de, C2 ilk 5 Kasım, C3 henüz gelmedi
  assert.equal(yeniMusteriSayisi(v, kasim), 1);
  assert.equal(yeniMusteriSayisi(v, { ...kasim, segment: "Öğrenci" }), 0);
  assert.equal(yeniMusteriSayisi(v, { ...kasim, bas: "2026-10-01" }), 2);
});
