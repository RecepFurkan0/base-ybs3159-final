import assert from "node:assert/strict";
import { test } from "node:test";
import { panoRolu, ROLLER } from "../src/app/roller.ts";
import { uret } from "../src/data/uretici.ts";
import { bildirimListesi, yeniMi } from "../src/domain/bildirimler.ts";
import type { CrmVerisi, Message } from "../src/domain/tipler.ts";

const an = (s: string) => `2026-12-22T${s}:00+03:00`;
const mesaj = (id: string, zaman: string, durum: Message["Status"]): Message => ({ MessageID: id, CustomerID: null, FullName: "Ada Soyad", Email: "a@b.com", Subject: "Priz", Body: "?", Status: durum, AssignedTo: null, MailStatus: "gönderildi", PrivacyNoticeAt: zaman, CreatedAt: zaman, ResolvedAt: null });
function veri(): CrmVerisi {
  const d: CrmVerisi = { ...uret(1).veri, contacts: [], siteBookings: [], messages: [], redemptions: [], replies: [], campaignEmails: [] };
  const c = d.customers[0]!, b = d.bookings.find((x) => x.SpaceID !== null)!;
  d.customers = [...d.customers, { ...c, CustomerID: "S1", DisplayName: "Bora Soyad", IsSynthetic: false }];
  d.bookings = [...d.bookings,
    { ...b, BookingID: "SB1", CustomerID: "S1", CreatedAt: an("10:00"), Status: "beklemede", CancelledAt: null },
    { ...b, BookingID: "SB2", CustomerID: "S1", CreatedAt: an("09:00"), Status: "iptal", CancelledAt: an("12:00") }];
  d.siteBookings = [{ BookingID: "SB1", Code: "BASE-1", PartySize: 1 }, { BookingID: "SB2", Code: "BASE-2", PartySize: 1 }];
  d.messages = [mesaj("M1", an("11:00"), "açık"), mesaj("M2", an("08:00"), "çözüldü")];
  d.consents = [...d.consents, { ConsentID: "RS1-1", CustomerID: "S1", Channel: "e-posta", PermissionStatus: "izinli", UpdatedAt: an("13:00") }];
  return d;
}

test("bildirimler yalnız gerçek kayıtlardan çıkar, en yeni önce; bekleyen iş işaretlenir", () => {
  const l = bildirimListesi(veri(), ROLLER.sahip.ekranlar);
  assert.deepEqual(l.map((x) => x.id), ["RS1-1-izinli", "SB2-iptal", "M1", "SB1", "SB2", "M2"]);
  assert.deepEqual(l.filter((x) => x.bekleyen).map((x) => [x.id, x.bekleyen]), [["M1", "Cevap bekliyor"], ["SB1", "Onay bekliyor"]]);
  assert.ok(l[0]!.baslik.startsWith("Bora Soyad kampanya listesine"));
});

test("rol yalnız açabildiği ekranın bildirimini görür", () => {
  assert.deepEqual(bildirimListesi(veri(), ROLLER.pazarlama.ekranlar).map((x) => x.yol), ["pazarlama"]);
  assert.ok(bildirimListesi(veri(), ROLLER.vardiya.ekranlar).every((x) => x.yol !== "pazarlama"));
});

test("liste 30 kayıtla sınırlı; panel açılınca eskiler yeni sayılmaz", () => {
  const d = veri();
  d.messages = Array.from({ length: 40 }, (_, i) => mesaj(`M${i}`, an(`07:${String(i).padStart(2, "0")}`), "açık"));
  const l = bildirimListesi(d, ROLLER.sahip.ekranlar);
  assert.equal(l.length, 30);
  assert.equal(l.filter((b) => yeniMi(b, null)).length, 30);
  assert.deepEqual(l.filter((b) => yeniMi(b, an("11:00"))).map((b) => b.id), ["RS1-1-izinli", "SB2-iptal"]);
  assert.equal(l.filter((b) => yeniMi(b, l[0]!.zaman)).length, 0);
});

test("demo sahibin ekranlarını görür ama hiçbir işlem yetkisi yoktur; iş listesi sahibinkidir", () => {
  const { ekranlar, rezervasyon, mesaj, icecek, musteri, kampanya } = ROLLER.demo;
  assert.deepEqual(ekranlar, ROLLER.sahip.ekranlar);
  assert.deepEqual([rezervasyon, mesaj, icecek, musteri, kampanya], [false, false, false, false, false]);
  assert.equal(panoRolu("demo"), "sahip");
  for (const r of ["sahip", "vardiya", "pazarlama"] as const) assert.equal(panoRolu(r), r);
});
