import assert from "node:assert/strict";
import { test } from "node:test";
import { anAdi, aralikAdi } from "../src/domain/bicim.ts";
import { simdikiGecisler } from "../src/domain/kurallar.ts";
import type { Booking, CrmVerisi } from "../src/domain/tipler.ts";
import { yildizHesaplari } from "../src/domain/yildiz.ts";

const b = (no: string, Status: Booking["Status"]) => ({ BookingID: no, CustomerID: "C1", Status, StartAt: "2026-12-20T10:00:00+03:00" }) as Booking;
/** Alanda saatlik kullanım: SP1 PODS kabin, SP2 FOCUS masa, SP3-SP6 MEET odaları, null kafe */
const g = (no: string, Status: Booking["Status"], SpaceID: string | null, saat: number) =>
  ({ ...b(no, Status), SpaceID, EndAt: SpaceID === null ? null : `2026-12-20T${String(10 + saat).padStart(2, "0")}:00:00+03:00` }) as Booking;
const veri = (bookings: Booking[], kullanilan = 0) =>
  ({ customers: [{ CustomerID: "C1" }, { CustomerID: "C2" }], bookings, bookingItems: [], redemptions: Array(kullanilan).fill({ CustomerID: "C1" }) }) as unknown as CrmVerisi;

test("her gelinen çalışma saati 1 yıldız: kabin, masa ve bütün odalar sayılır; kafe, iptal ve no-show sayılmaz", () => {
  const v = veri([
    g("1", "tamamlandı", "SP1", 2), g("2", "check-in", "SP2", 1), g("3", "tamamlandı", "SP3", 1), g("4", "tamamlandı", "SP4", 1),
    g("5", "iptal", "SP1", 5), g("6", "no-show", "SP1", 5), g("7", "onaylandı", "SP1", 5), g("8", "tamamlandı", "SP5", 3), g("9", "tamamlandı", null, 0),
  ]);
  assert.deepEqual(yildizHesaplari(v).map(({ yildiz, hak, biriken }) => [yildiz, hak, biriken]), [[8, 1, 3]]);
});
test("7 saat bir içecek ve 2 yıldız; kullanılan hak düşer", () => {
  const v = (n: number) => yildizHesaplari(veri([g("1", "tamamlandı", "SP2", 7)], n))[0]!;
  assert.deepEqual([v(0).hak, v(0).biriken, v(1).hak, v(1).biriken], [1, 2, 0, 2]);
});
test("durum düğmeleri zamana göre açılır", () => {
  const an = (s: string) => Date.parse(`2026-12-20T${s}:00+03:00`);
  assert.deepEqual(simdikiGecisler(b("1", "onaylandı"), an("08:30")), ["iptal"]);
  assert.deepEqual(simdikiGecisler(b("1", "onaylandı"), an("09:00")), ["check-in", "iptal"]);
  assert.deepEqual(simdikiGecisler(b("1", "onaylandı"), an("10:30")), ["check-in", "no-show"]);
  assert.deepEqual(simdikiGecisler(b("1", "tamamlandı"), an("10:30")), []);
});
test("geliş zamanı BASE saatiyle yazılır", () => {
  assert.equal(anAdi("2026-12-20T09:05:00+03:00"), "20 Aralık 2026, 09.05");
  assert.equal(aralikAdi("2026-12-20T10:00:00+03:00", "2026-12-20T12:00:00+03:00"), "20 Aralık 2026, 10.00–12.00");
  assert.equal(aralikAdi("2026-12-20T18:00:00+03:00", null), "20 Aralık 2026, 18.00");
});
