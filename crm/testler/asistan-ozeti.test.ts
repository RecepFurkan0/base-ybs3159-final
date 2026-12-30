import assert from "node:assert/strict";
import { test } from "node:test";
import { uret } from "../src/data/uretici.ts";
import { asistanOzeti, donemSozlugu, sorudakiDonem } from "../src/domain/asistanOzeti.ts";
import { tl, yuzde } from "../src/domain/bicim.ts";
import { hazirDonem, ozet, panoVerisi, type PanoFiltresi } from "../src/domain/pano.ts";
import { dolulukMatrisi, haftaTahmini } from "../src/domain/tahmin.ts";
import type { CrmVerisi } from "../src/domain/tipler.ts";

const mesaj = { MessageID: "M1", CustomerID: null, FullName: "Zeynepnur Ziyaretçi", Email: "zeynep@ornek.com", Subject: "Gizlikonu", Body: "Gizligövde", Status: "açık", AssignedTo: null, MailStatus: "kapalı", PrivacyNoticeAt: "2026-11-20T10:00:00+03:00", CreatedAt: "2026-11-20T10:00:00+03:00", ResolvedAt: null } as const;
const veri: CrmVerisi = { ...uret().veri, contacts: [], siteBookings: [], messages: [mesaj], redemptions: [], replies: [], campaignEmails: [] };
const v = panoVerisi(veri);
const m = dolulukMatrisi(v);
const hafta = haftaTahmini(m);
const [bas, bit] = hazirDonem("son30");
const f: PanoFiltresi = { bas, bit, segment: null };
const metin = { sahip: asistanOzeti(v, f, m, hafta, "sahip"), vardiya: asistanOzeti(v, f, m, hafta, "vardiya"), pazarlama: asistanOzeti(v, f, m, hafta, "pazarlama") };

test("özetteki gelir ve doluluk Genel Bakış ile aynıdır, sunucu sınırına sığar", () => {
  const { simdi, onceki } = ozet(v, f);
  assert.ok(metin.sahip.includes(`Gelir: ${tl(simdi.gelir)}, önceki dönem ${tl(onceki!.gelir)}`));
  assert.ok(metin.sahip.includes(`Oda ve kabin doluluğu: ${yuzde(simdi.doluluk)}`));
  for (const t of Object.values(metin)) assert.ok(t.length > 500 && t.length < 12_500, String(t.length));
  assert.ok(!/undefined|NaN|null/.test(Object.values(metin).join()));
});

test("özette müşteri adı, müşteri numarası ve mesaj içeriği yoktur", () => {
  for (const t of Object.values(metin)) {
    for (const c of veri.customers) assert.ok(!t.includes(c.DisplayName) && !t.includes(c.CustomerID), c.DisplayName);
    for (const gizli of [mesaj.FullName, mesaj.Email, mesaj.Subject, mesaj.Body]) assert.ok(!t.includes(gizli));
  }
});

test("rolün görmediği bilgi asistana da gitmez", () => {
  assert.ok(!metin.vardiya.includes(" TL") && !metin.vardiya.includes("[pazarlama]") && !metin.vardiya.includes("[analitik]"));
  assert.ok(metin.vardiya.includes("[tahmin]") && metin.vardiya.includes("personel"));
  assert.ok(!metin.pazarlama.includes("[destek]") && !metin.pazarlama.includes("[tahmin]") && !metin.pazarlama.includes("[rezervasyonlar]"));
  assert.ok(metin.pazarlama.includes("[pazarlama]"));
});

test("önceki dönemi olmayan seçimde karşılaştırma yazılmaz", () => {
  const [a, b] = hazirDonem("tum");
  const t = asistanOzeti(v, { bas: a, bit: b, segment: "Öğrenci" }, m, hafta, "sahip");
  assert.ok(t.includes("Önceki dönem yok") && !t.includes(", önceki dönem "));
});

test("dönem sözlüğü: dün, geçen hafta ve geçen ay son kayıt gününe göre", () => {
  const s = Object.fromEntries(donemSozlugu("2026-11-30").map(([ad, a, b]) => [ad, [a, b]]));
  assert.deepEqual(s["dün"], ["2026-11-29", "2026-11-29"]);
  assert.deepEqual(s["bu hafta"], ["2026-11-30", "2026-11-30"]); // 30 Kasım 2026 pazartesi
  assert.deepEqual(s["geçen hafta"], ["2026-11-23", "2026-11-29"]);
  assert.deepEqual(s["geçen hafta sonu"], ["2026-11-28", "2026-11-29"]);
  assert.deepEqual(s["geçen ay"], ["2026-10-01", "2026-10-31"]);
});

test("tek günün özeti o günün kendi sayılarını ve bir önceki günü verir", () => {
  const g = { bas: "2026-11-29", bit: "2026-11-29", segment: null };
  const { simdi, onceki } = ozet(v, g);
  const t = asistanOzeti(v, g, m, hafta, "sahip");
  assert.ok(simdi.gelir > 0 && t.includes(`Gelir: ${tl(simdi.gelir)}, önceki dönem ${tl(onceki!.gelir)}`));
  assert.ok(metin.sahip.includes(`29 Kasım 2026 Pazar: ${simdi.aktif} müşteri geldi, gelir ${tl(simdi.gelir)}`));
  assert.ok(metin.vardiya.includes(`29 Kasım 2026 Pazar: ${simdi.aktif} müşteri geldi, oda`));
});

test("sorudaki dönem CRM'de bulunur, belirsizse karar modele kalır", () => {
  const d = (s: string) => { const x = sorudakiDonem(s, "2026-11-30"); return x && `${x.bas} ${x.bit}`; };
  for (const s of ["Dün nasıl geçti?", "dünkü gelir", "Dünün özeti", "DÜN kaç kişi geldi"]) assert.equal(d(s), "2026-11-29 2026-11-29", s);
  assert.equal(d("Bugün kaç kişi geldi?"), "2026-11-30 2026-11-30");
  for (const s of ["Geçen hafta kaç yeni müşteri geldi?", "geçen haftaki gelir", "geçen haftanın özeti"]) assert.equal(d(s), "2026-11-23 2026-11-29", s);
  assert.equal(d("Geçen hafta sonu nasıldı?"), "2026-11-28 2026-11-29");
  for (const s of ["Geçen ay gelir ne?", "geçen ayki gelir", "Ekim ayında gelir", "ekimde kaç kişi"]) assert.equal(d(s), "2026-10-01 2026-10-31", s);
  assert.equal(d("Şubat nasıldı?"), "2026-02-01 2026-02-28");
  assert.equal(d("15 Ekim'de kaç müşteri geldi?"), "2026-10-15 2026-10-15");
  for (const s of ["Dünya nasıl?", "Gelir nasıl?", "Mart ile nisanı karşılaştır", "dün ile geçen hafta", "Aralık ayında ne olur?", "Yarın kaç personel lazım?", "31 Şubat", "markamız"]) assert.equal(d(s), null, s);
});
