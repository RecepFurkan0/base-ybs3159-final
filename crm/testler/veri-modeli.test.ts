import assert from "node:assert/strict";
import { test } from "node:test";
import { kalemTutari, tutarlilikSorunlari } from "../src/domain/kurallar.ts";
import type { Booking, Veri } from "../src/domain/tipler.ts";
import { ornekVeri } from "./ornek.ts";

/** Örneği değiştirir ve bozulan kuralların adlarını döndürür. */
function boz(degistir: (v: Veri) => void): string[] {
  const v = ornekVeri();
  degistir(v);
  return [...new Set(tutarlilikSorunlari(v).map((s) => s.kural))].sort();
}
/** Var olan bir kaydı kalemiyle birlikte çoğaltır. */
function kopyala(v: Veri, id: string, adet: number, fark: Partial<Booking> = {}, miktar?: number) {
  const b = v.bookings.find((x) => x.BookingID === id)!;
  const k = v.bookingItems.find((x) => x.BookingID === id)!;
  for (let i = 1; i <= adet; i++) {
    v.bookings.push({ ...b, BookingID: `${id}-${i}`, ...fark });
    v.bookingItems.push({ ...k, BookingItemID: `${k.BookingItemID}-${i}`, BookingID: `${id}-${i}`, Quantity: miktar ?? k.Quantity });
  }
}

test("elle kontrol örneği bütün kurallara uyar", () => {
  assert.deepEqual(tutarlilikSorunlari(ornekVeri()), []);
});
test("katalogda 46 hizmet (35'i kafe menüsü), 17 MEET odası var; etkinlik alanı yok", () => {
  const v = ornekVeri();
  assert.equal(v.services.length, 46);
  assert.equal(v.menuItems.length, 35);
  assert.equal(v.spaces.filter((s) => s.SpaceType === "toplantı odası").reduce((t, s) => t + s.SellableUnits, 0), 17);
  assert.deepEqual(v.spaces.filter((s) => s.SpaceType === "toplantı odası").map((s) => s.MaxPeople).sort((a, b) => a - b), [2, 4, 8, 12]);
  assert.ok(v.services.every((s) => !/etkinlik|atölye/i.test(s.ServiceName)));
});
test("kalem tutarı indirimle hesaplanır", () => {
  assert.equal(kalemTutari(ornekVeri().bookingItems[2]!), 10000);
});

test("bir müşteriye çok rezervasyon, bir rezervasyona çok kalem bağlanır", () => {
  assert.deepEqual(boz((v) => v.bookingItems.push({ BookingItemID: "BI7", BookingID: "B1", ServiceID: "SV11", Quantity: 2, UnitPriceAtSale: 11000, DiscountAmount: 0 })), []);
});
test("8 kabin aynı anda dolabilir, dokuzuncu dolamaz", () => {
  assert.deepEqual(boz((v) => kopyala(v, "B2", 7)), []);
  assert.deepEqual(boz((v) => kopyala(v, "B2", 8)), ["kapasite"]);
});
test("iptal yer tutmaz, beklemede tutar", () => {
  assert.deepEqual(boz((v) => kopyala(v, "B2", 8, { Status: "iptal", CancelledAt: "2026-11-09T12:00:00+03:00" })), []);
  assert.deepEqual(boz((v) => kopyala(v, "B2", 8, { Status: "beklemede" })), ["kapasite"]);
});
test("biri biterken öteki başlayabilir", () => {
  assert.deepEqual(boz((v) => kopyala(v, "B2", 8, { StartAt: "2026-11-10T15:00:00+03:00", EndAt: "2026-11-10T20:00:00+03:00" })), []);
});
test("8 tane 4 kişilik oda aynı saatte dolabilir, dokuzuncusu dolamaz", () => {
  assert.deepEqual(boz((v) => kopyala(v, "B4", 7)), []);
  assert.deepEqual(boz((v) => kopyala(v, "B4", 8)), ["kapasite"]);
});
test("kapıdan kafe alışverişi alansız olabilir", () => {
  const kafe = (v: Veri, kanal: Booking["Channel"]) => {
    v.bookings.push({ ...v.bookings[0]!, BookingID: "B7", SpaceID: null, EndAt: null, UnitsReserved: 0, Channel: kanal });
    v.bookingItems.push({ BookingItemID: "BI7", BookingID: "B7", ServiceID: "SV13", Quantity: 1, UnitPriceAtSale: 3500, DiscountAmount: 0 });
  };
  assert.deepEqual(boz((v) => kafe(v, "kapıdan")), []);
  assert.deepEqual(boz((v) => kafe(v, "site")), ["alan ve hizmet"]);
});

const BOZUKLAR: [string, string, (v: Veri) => void][] = [
  ["alan hizmetle uyuşmuyor", "alan ve hizmet", (v) => { v.bookings[0]!.SpaceID = "SP1"; }],
  ["süre birimle uyuşmuyor", "süre ve birim", (v) => { v.bookings[2]!.EndAt = "2026-11-12T15:00:00+03:00"; }],
  ["rezervasyon müşteri kaydından önce", "olay sırası", (v) => { v.customers[0]!.CreatedAt = "2026-11-02T13:00:00+03:00"; v.campaignEvents = []; }],
  ["olmayan müşteri", "yabancı anahtar", (v) => { v.interactions[0]!.CustomerID = "C99"; }],
  ["indirim tutardan büyük", "kalem tutarı", (v) => { v.bookingItems[5]!.DiscountAmount = 9000; }],
  ["iade ödenenden büyük", "iade", (v) => { v.memberships[0]!.RefundAmount = 130000; v.memberships[0]!.RefundedAt = "2026-11-25T10:00:00+03:00"; }],
  ["üyelik süresi dışında ziyaret", "üyelik", (v) => { v.memberships[0]!.StartAt = "2026-11-21"; }],
  ["başkasının üyeliği", "üyelik", (v) => { v.bookings[0]!.MembershipID = "M1"; }],
  ["çözülen talebin zamanı yok", "talep", (v) => { v.tickets[0]!.ResolvedAt = null; }],
  ["izinsiz müşteriye kampanya", "izin", (v) => { v.consents[0]!.PermissionStatus = "izinsiz"; }],
  ["dönüşümün rezervasyonu yok", "dönüşüm", (v) => { v.campaignEvents[1]!.BookingID = null; }],
  ["iptal tarihi yok", "iptal", (v) => { v.bookings[2]!.CancelledAt = null; }],
];
for (const [ad, kural, degistir] of BOZUKLAR) {
  test(`bozuk kayıt yakalanır: ${ad}`, () => assert.ok(boz(degistir).includes(kural), `beklenen: ${kural}, bulunan: ${boz(degistir)}`));
}
test("üyelik tam günü karşılamaz", () => {
  assert.deepEqual(boz((v) => {
    v.bookings[5]!.EndAt = "2026-11-21T12:00:00+03:00";
    Object.assign(v.bookingItems[5]!, { ServiceID: "SV05", UnitPriceAtSale: 20000, DiscountAmount: 20000 });
  }), ["üyelik"]);
});
test("geçerli üyelik iadesi kabul edilir", () => {
  assert.deepEqual(boz((v) => { v.memberships[0]!.RefundAmount = 60000; v.memberships[0]!.RefundedAt = "2026-11-25T10:00:00+03:00"; }), []);
});
