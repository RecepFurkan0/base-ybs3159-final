import assert from "node:assert/strict";
import { test } from "node:test";
import { ALANLAR, HIZMETLER } from "../src/data/katalog.ts";
import { bugununIsleri } from "../src/domain/isler.ts";
import { gunEkle, panoVerisi, PANO_BUGUN } from "../src/domain/pano.ts";
import { dolulukMatrisi, gercek, haftaTahmini, haftalikOrtalama, isabet, personel, sina, tahminEt } from "../src/domain/tahmin.ts";
import type { Booking, CrmVerisi } from "../src/domain/tipler.ts";

const an = (g: string, s: string) => `${g}T${s}:00+03:00`;
let no = 0;
const r = (SpaceID: string, gun: string, bas: string, bit: string, UnitsReserved = 1, Status: Booking["Status"] = "tamamlandı"): Booking => ({
  BookingID: `B${++no}`, CustomerID: "C1", SpaceID, MembershipID: null, Channel: "site", CreatedAt: an("2026-10-01", "09:00"),
  StartAt: an(gun, bas), EndAt: an(gun, bit), UnitsReserved, Status, CancelledAt: null, RefundAmount: 0, RefundedAt: null,
});
const veri = (bookings: Booking[]): CrmVerisi => ({
  spaces: structuredClone(ALANLAR), services: structuredClone(HIZMETLER),
  customers: [{ CustomerID: "C1", DisplayName: "Müşteri 1", CustomerType: "öğrenci", AcquisitionChannel: "site", CreatedAt: an("2026-01-01", "10:00"), Status: "aktif", IsSynthetic: true }],
  bookings, bookingItems: [], memberships: [], payments: [], interactions: [], tickets: [], campaigns: [], campaignEvents: [], consents: [],
  contacts: [], siteBookings: [], messages: [], redemptions: [], replies: [], campaignEmails: [],
} as unknown as CrmVerisi);

/** PANO_BUGUN'den k hafta önceki aynı gün */
const once = (gun: string, k: number) => gunEkle(gun, -7 * k);
const YARIN = gunEkle(PANO_BUGUN, 1);

test("matris: saat saat dolu birim ve kişi; iptal yer tutmaz, yarım saat yarım sayılır", () => {
  const m = dolulukMatrisi(panoVerisi(veri([
    r("SP3", "2026-11-10", "10:00", "11:30"),
    r("SP2", "2026-11-10", "10:00", "12:00", 3),
    r("SP1", "2026-11-10", "10:00", "12:00", 1, "iptal"),
  ])));
  const d = gercek(m, "2026-11-10");
  assert.deepEqual([d.birim.MEET[10], d.birim.MEET[11], d.birim.FOCUS[11], d.birim.PODS[10]], [1, 0.5, 3, 0]);
  // 4 kişilik oda 4 kişi sayılır: 10.00'da 4 + 3 koltuk
  assert.equal(d.kisi[10], 7);
  assert.deepEqual(m.kapasite, { FOCUS: 100, PODS: 8, MEET: 17 });
});

test("tahmin: son haftaların aynı günü ve saatinin ortalaması; gece yarısını aşan kayıt ertesi güne geçer", () => {
  const m = dolulukMatrisi(panoVerisi(veri([
    r("SP1", once(YARIN, 1), "18:00", "19:00", 4),
    r("SP1", once(YARIN, 2), "18:00", "19:00", 2),
    r("SP1", gunEkle(once(YARIN, 1), -1), "23:00", "23:59"),
  ])));
  const t = haftalikOrtalama(m, YARIN, 2);
  assert.equal(t.birim.PODS[18], 3);
  assert.equal(t.birim.PODS[17], 0);
});

test("tahmin şimdiden alınmış rezervasyonun altına inmez", () => {
  const m = dolulukMatrisi(panoVerisi(veri([r("SP6", YARIN, "14:00", "16:00", 1, "onaylandı")])));
  assert.equal(tahminEt(m, YARIN).birim.MEET[14], 1);
});

test("isabet: 1 − sapma ÷ gerçekleşen; gerçekleşen yoksa null", () => {
  assert.equal(isabet([2, 2], [2, 2]), 1);
  assert.equal(isabet([1, 3], [2, 2]), 0.5);
  assert.equal(isabet([5], [0]), null);
});

test("sınama: her hafta aynı olan talep tam isabetle tahmin edilir, naif yöntem de", () => {
  const l: Booking[] = [];
  for (let i = 0; i < 120; i++) l.push(r("SP3", gunEkle(PANO_BUGUN, -i), "10:00", "12:00", 2));
  const s = sina(dolulukMatrisi(panoVerisi(veri(l))), "MEET");
  assert.equal(s.gunler.length, 28);
  assert.equal(s.isabet, 1);
  assert.equal(s.naifIsabet, 1);
});

test("personel: 20 kişiye 1, en az 1", () => {
  assert.deepEqual([personel(0), personel(20), personel(21), personel(55)], [1, 1, 2, 3]);
});

test("hafta tahmini 7 gün, 4 dilim; bugünün işleri role göre süzülür", () => {
  const v = panoVerisi(veri([r("SP3", once(YARIN, 1), "18:00", "20:00", 8), r("SP1", YARIN, "10:00", "11:00", 1, "beklemede")]));
  v.rez.at(-1)!.site = true;
  const m = dolulukMatrisi(v);
  const h = haftaTahmini(m);
  assert.equal(h.length, 7);
  assert.deepEqual(h[0]!.dilimler.map((d) => d.ad), ["Gece", "Sabah", "Öğleden sonra", "Akşam"]);
  // 8 oda × 4 kişi = 32 kişi, 8 haftanın yalnız birinde: ortalama 4 kişi, 1 personel
  assert.deepEqual([h[0]!.dilimler[3]!.kisi, h[0]!.dilimler[3]!.personel], [4, 1]);
  const vardiya = bugununIsleri(v, m, h, "vardiya").map((x) => x.id);
  assert.deepEqual(vardiya, ["onay", "personel"]);
  const pazarlama = bugununIsleri(v, m, h, "pazarlama").map((x) => x.id);
  assert.deepEqual(pazarlama, ["bos-dilim"]);
});
