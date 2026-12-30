import assert from "node:assert/strict";
import { test } from "node:test";
import { uret } from "../src/data/uretici.ts";
import { kafeSatisi } from "../src/domain/menu.ts";
import { panoVerisi } from "../src/domain/pano.ts";
import type { CrmVerisi } from "../src/domain/tipler.ts";
import { ornekVeri } from "./ornek.ts";

const EK = { contacts: [], siteBookings: [], messages: [], redemptions: [], replies: [], campaignEmails: [] };
const kasim = { bas: "2026-11-01", bit: "2026-11-30", segment: null };

test("satış elle hesapla aynı: gelinmeyen sayılmaz, ekstra ürün sayısına girmez, süt bardak bardak sayılır", () => {
  const v: CrmVerisi = { ...ornekVeri(), ...EK };
  const kalem = (no: number, BookingID: string, ServiceID: string, Quantity: number, tl: number, indirim = 0) => v.bookingItems.push({ BookingItemID: `X${no}`, BookingID, ServiceID, Quantity, UnitPriceAtSale: tl * 100, DiscountAmount: indirim * 100 });
  kalem(1, "B2", "SV11", 3, 125, 25); // C1 öğrenci, 10 Kasım, tamamlandı
  kalem(2, "B2", "SV40", 1, 25);
  kalem(3, "B6", "SV14", 1, 185); // C5 öğrenci, 20 Kasım, tamamlandı
  kalem(4, "B3", "SV14", 9, 185); // iptal
  kalem(5, "B5", "SV14", 9, 185); // no-show
  kalem(6, "B4", "SV11", 2, 125); // C3, 15 Ekim: önceki dönem
  v.itemMilks.push({ BookingItemID: "X1", Milk: "Yulaf sütü" }, { BookingItemID: "X6", Milk: "Badem sütü" });
  const k = kafeSatisi(panoVerisi(v), kasim);
  assert.deepEqual(k.urunler.slice(0, 2).map((u) => [u.ad, u.adet, u.gelir, u.oncekiAdet]), [["Latte", 3, 35000, 2], ["Sandviç", 1, 18500, 0]]);
  assert.deepEqual([k.adet, k.oncekiAdet, k.gelir, k.oncekiGelir], [4, 2, 56000, 25000]);
  assert.deepEqual([k.ekstralar[0]!.ad, k.ekstralar[0]!.adet], ["Krema", 1]);
  assert.deepEqual(k.sutler, [{ sut: "Yulaf sütü", adet: 3 }]);
  assert.deepEqual([k.ziyaret, k.kafeli], [3, 2]); // B1, B2, B6 gelindi
  assert.equal(kafeSatisi(panoVerisi(v), { ...kasim, segment: "Çalışan" }).adet, 0);
});

test("sentetik satışlar inandırıcı dağılır: filtre kahve, latte ve çay önde, her üründen satış var, yazın soğuk artar", () => {
  const p = panoVerisi({ ...uret().veri, ...EK });
  const yil = kafeSatisi(p, { bas: "2026-01-01", bit: "2026-12-31", segment: null });
  assert.ok(yil.urunler.every((u) => u.adet > 0) && yil.ekstralar.every((u) => u.adet > 0));
  assert.deepEqual(new Set(yil.urunler.slice(0, 3).map((u) => u.ad)), new Set(["Çay", "Filtre kahve", "Latte"]));
  assert.equal(yil.sutler[0]!.sut, "Tam yağlı süt");
  const soguk = (bas: string, bit: string) => { const k = kafeSatisi(p, { bas, bit, segment: null }); return k.bolumler.find((b) => b.bolum === "Soğuk içecekler")!.adet / k.adet; };
  assert.ok(soguk("2026-06-01", "2026-09-30") > 1.5 * soguk("2026-10-01", "2026-12-31"));
});
