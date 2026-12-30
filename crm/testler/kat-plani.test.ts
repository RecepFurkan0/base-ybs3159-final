import assert from "node:assert/strict";
import { test } from "node:test";
import { ALANLAR } from "../src/data/katalog.ts";
import { DONEM_SONU } from "../src/data/donem.ts";
import { uret } from "../src/data/uretici.ts";
import { anlik, enYogunAn, gununKayitlari, gunBasi, saatlikDoluluk, yerlestir } from "../src/domain/katPlani.ts";
import type { Booking } from "../src/domain/tipler.ts";

const { veri } = uret();
const yer = yerlestir(veri.bookings, veri.spaces);
const SAAT = 3_600_000;

const rez = (id: string, alan: string, bas: string, bit: string, birim = 1, Status: Booking["Status"] = "onaylandı"): Booking => ({
  BookingID: id, CustomerID: "C1", SpaceID: alan, MembershipID: null, Channel: "site", CreatedAt: "2026-11-01T10:00:00+03:00",
  StartAt: `2026-11-20T${bas}:00:00+03:00`, EndAt: `2026-11-20T${bit}:00:00+03:00`, UnitsReserved: birim, Status, CancelledAt: null, RefundAmount: 0, RefundedAt: null,
});

test("bütün sentetik rezervasyonlar yerleşir, hiçbiri taşmaz", () => {
  assert.deepEqual(yer.tasan, []);
  const yerTutan = veri.bookings.filter((b) => b.SpaceID && b.SpaceID !== "SP5" && b.Status !== "iptal" && b.UnitsReserved > 0);
  assert.ok(yerTutan.every((b) => yer.birimler.get(b.BookingID)?.length === b.UnitsReserved));
});
test("aynı anda iki rezervasyon aynı birimde olmaz", () => {
  const birimler = new Map<string, { bas: number; bit: number }[]>();
  for (const b of veri.bookings) {
    for (const u of yer.birimler.get(b.BookingID) ?? []) {
      const anahtar = `${b.SpaceID}-${u}`;
      const l = birimler.get(anahtar) ?? [];
      const x = { bas: Date.parse(b.StartAt), bit: Date.parse(b.EndAt!) };
      assert.ok(l.every((y) => y.bit <= x.bas || x.bit <= y.bas), `${anahtar} çakışıyor`);
      l.push(x);
      birimler.set(anahtar, l);
    }
  }
});
test("yerleşim her seferinde aynıdır", () => {
  const ikinci = yerlestir(veri.bookings, veri.spaces);
  assert.deepEqual([...ikinci.birimler], [...yer.birimler]);
});
test("grup boşsa yan yana oturur; iptal yer tutmaz", () => {
  const y = yerlestir([rez("A", "SP2", "12", "18", 4), rez("İ", "SP2", "12", "18", 100, "iptal")], ALANLAR);
  const [a] = [y.birimler.get("A")!];
  assert.deepEqual(a, Array.from({ length: 4 }, (_, i) => a[0]! + i));
  assert.equal(y.birimler.has("İ"), false);
});
test("kapasiteyi aşan kayıt taşan olarak bildirilir", () => {
  const kayitlar = Array.from({ length: 9 }, (_, i) => rez(`K${i}`, "SP1", "12", "18"));
  assert.deepEqual(yerlestir(kayitlar, ALANLAR).tasan, ["K8"]);
});
test("bitişi biten rezervasyonun yeri aynı saatte başlayana verilebilir", () => {
  const kayitlar = Array.from({ length: 8 }, (_, i) => rez(`S${i}`, "SP1", "06", "12")).concat(Array.from({ length: 8 }, (_, i) => rez(`Ö${i}`, "SP1", "12", "18")));
  assert.deepEqual(yerlestir(kayitlar, ALANLAR).tasan, []);
});

test("anlık plan: onay bekleyen ayrı, gelmeyen ve biten boş görünür", () => {
  const kayitlar = [rez("D", "SP3", "14", "16"), rez("B", "SP3", "14", "15", 1, "beklemede"), rez("N", "SP3", "14", "16", 1, "no-show"), rez("E", "SP3", "10", "14")];
  const y = yerlestir(kayitlar, ALANLAR);
  const p = anlik(gununKayitlari(kayitlar, "2026-11-20"), ALANLAR, y, gunBasi("2026-11-20") + 14 * SAAT);
  const odalar = p.alanlar.get("SP3")!.filter((x) => x !== null).map((x) => [x.b.BookingID, x.durum]).sort();
  assert.deepEqual(odalar, [["B", "bekliyor"], ["D", "dolu"]]);
});
test("12 kişilik MEET odası tek birimdir, 2 kişilik odalar dört birim", () => {
  const kayitlar = [rez("T1", "SP6", "18", "21"), rez("T2", "SP5", "18", "19"), rez("T3", "SP5", "18", "19", 1, "beklemede")];
  const p = anlik(kayitlar, ALANLAR, yerlestir(kayitlar, ALANLAR), gunBasi("2026-11-20") + 18 * SAAT);
  assert.deepEqual(p.alanlar.get("SP6")!.map((x) => x?.durum ?? null), ["dolu"]);
  assert.deepEqual(p.alanlar.get("SP5")!.filter((x) => x !== null).map((x) => x.durum).sort(), ["bekliyor", "dolu"]);
  assert.equal(p.alanlar.get("SP5")!.length, 4);
  assert.deepEqual(saatlikDoluluk(kayitlar, "2026-11-20").slice(17, 22), [0, 3, 1, 1, 0]);
});
test("saatlik doluluk birim sayar ve gece yarısını aşan kaydı ertesi güne taşır", () => {
  const gece = { ...rez("G", "SP4", "22", "23"), EndAt: "2026-11-21T02:00:00+03:00" };
  const kayitlar = [rez("M", "SP2", "12", "18", 3), gece];
  assert.deepEqual(saatlikDoluluk(gununKayitlari(kayitlar, "2026-11-20"), "2026-11-20").filter((_, h) => [11, 12, 17, 18, 22, 23].includes(h)), [0, 3, 3, 0, 1, 1]);
  assert.deepEqual(saatlikDoluluk(gununKayitlari(kayitlar, "2026-11-21"), "2026-11-21").slice(0, 3), [1, 1, 0]);
});
test("en canlı an her alanın kendi doluluğuna bakar; boş veride yoktur", () => {
  const a = enYogunAn(veri.bookings, veri.spaces)!;
  assert.ok(a.gun >= "2026-01-01" && a.gun <= DONEM_SONU, a.gun);
  const p = anlik(gununKayitlari(veri.bookings, a.gun), veri.spaces, yer, gunBasi(a.gun) + a.saat * SAAT);
  const oran = (id: string) => p.alanlar.get(id)!.filter(Boolean).length / p.alanlar.get(id)!.length;
  const odalar = ["SP1", "SP3", "SP4"].flatMap((id) => p.alanlar.get(id)!);
  assert.ok(odalar.filter(Boolean).length / odalar.length >= 0.2, ["SP1", "SP2", "SP3", "SP4"].map(oran).join(" "));
  assert.equal(enYogunAn([], veri.spaces), null);
  // Tek oda dolu: 100 koltuktan 10'unun dolu olduğu saatten daha canlı sayılır
  const kayitlar = [rez("M", "SP2", "10", "11", 10), rez("O", "SP4", "14", "15")];
  assert.deepEqual(enYogunAn(kayitlar, ALANLAR), { gun: "2026-11-20", saat: 14 });
});
