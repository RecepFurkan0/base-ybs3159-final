import assert from "node:assert/strict";
import { test } from "node:test";
import { DONEM_BASI, DONEM_SONU, uret, VERI_ANI } from "../src/data/uretici.ts";
import { gunu, tutarlilikSorunlari } from "../src/domain/kurallar.ts";

const { veri } = uret();

test("aynı seed aynı veriyi, farklı seed farklı veriyi üretir", () => {
  assert.equal(JSON.stringify(uret().veri), JSON.stringify(veri));
  assert.notEqual(JSON.stringify(uret(1).veri), JSON.stringify(veri));
});
test("üretilen veri bütün tutarlılık kurallarına uyar", () => {
  assert.deepEqual(tutarlilikSorunlari(veri), []);
  assert.deepEqual(tutarlilikSorunlari(uret(1).veri), []);
});
test("hiçbir olay dönem dışında ya da verinin çekildiği andan sonra değildir", () => {
  const simdi = Date.parse(VERI_ANI);
  const olaylar = [
    ...veri.customers.map((x) => x.CreatedAt),
    ...veri.bookings.flatMap((x) => [x.CreatedAt, x.CancelledAt, x.RefundedAt]),
    ...veri.memberships.flatMap((x) => [x.PaidAt, x.CancelledAt, x.RefundedAt]),
    ...veri.interactions.map((x) => x.InteractionDate),
    ...veri.tickets.flatMap((x) => [x.CreatedAt, x.ResolvedAt]),
    ...veri.campaignEvents.map((x) => x.EventDate),
  ].filter((x) => x !== null);
  assert.ok(olaylar.every((x) => gunu(x) >= DONEM_BASI && Date.parse(x) <= simdi));
  assert.ok(veri.bookings.every((x) => gunu(x.StartAt) >= DONEM_BASI && gunu(x.StartAt) <= DONEM_SONU));
});
test("yaşanmamış rezervasyon tamamlanmış görünmez", () => {
  const gelecek = veri.bookings.filter((b) => Date.parse(b.StartAt) > Date.parse(VERI_ANI));
  assert.ok(gelecek.length > 0);
  assert.ok(gelecek.every((b) => ["beklemede", "onaylandı", "iptal"].includes(b.Status)));
});
test("zamdan önceki satış eski fiyatla durur", () => {
  // Satış anı rezervasyonun kaydedildiği andır, ziyaret günü değil
  const gun = new Map(veri.bookings.map((b) => [b.BookingID, gunu(b.CreatedAt)]));
  // PODS kabini saati 60 TL; zamdan önce %10 ucuz ve 5 TL'ye yuvarlı: 55 TL
  const kabin = veri.bookingItems.filter((k) => k.ServiceID === "SV01");
  assert.ok(kabin.length > 0);
  assert.ok(kabin.every((k) => k.UnitPriceAtSale === (gun.get(k.BookingID)! < "2026-07-01" ? 5500 : 6000)));
  assert.ok(veri.bookings.some((b) => gunu(b.CreatedAt) < "2026-07-01" && gunu(b.StartAt) >= "2026-07-01"), "zam gününü aşan rezervasyon olmalı");
});
test("menüdeki her ürün satılır; ekstra tek başına satılmaz, sütlü içeceğin sütü bellidir", () => {
  const menu = new Map(veri.menuItems.map((m) => [m.ServiceID, m]));
  const satilan = new Set(veri.bookingItems.map((k) => k.ServiceID));
  assert.deepEqual(veri.menuItems.filter((m) => !satilan.has(m.ServiceID)), []);
  const urunlu = new Set(veri.bookingItems.filter((k) => menu.has(k.ServiceID) && menu.get(k.ServiceID)!.Category !== "Ekstralar").map((k) => k.BookingID));
  assert.ok(veri.bookingItems.every((k) => menu.get(k.ServiceID)?.Category !== "Ekstralar" || urunlu.has(k.BookingID)));
  assert.equal(veri.itemMilks.length, veri.bookingItems.filter((k) => menu.get(k.ServiceID)?.MilkChoice).length);
});
test("tanışma ziyareti kişi başına en çok bir kez", () => {
  const kim = new Map(veri.bookings.map((b) => [b.BookingID, b.CustomerID]));
  const tanisma = veri.bookingItems.filter((k) => k.ServiceID === "SV03").map((k) => kim.get(k.BookingID));
  assert.equal(new Set(tanisma).size, tanisma.length);
});
test("kayıtlar sentetik olarak işaretlidir ve davranış etiketi taşımaz", () => {
  assert.ok(veri.customers.every((c) => c.IsSynthetic && /^Müşteri \d{4}$/.test(c.DisplayName)));
  assert.doesNotMatch(JSON.stringify(veri), /pasifleşen|tek seferlik/);
});
