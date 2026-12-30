// Sentetik veriyi üretir, hedeflerle karşılaştırır ve docs/veri-profili.md dosyasını yazar.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { DAVRANISLAR, DONEM_BASI, DONEM_SONU, SEED, uret, VERI_ANI } from "../src/data/uretici.ts";
import { kalemTutari, tutarlilikSorunlari } from "../src/domain/kurallar.ts";
import { ALAN_TURLERI, MUSTERI_TIPLERI } from "../src/domain/tipler.ts";

const { veri: v, davranis } = uret();
const ozet = createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const say = (n: number) => n.toLocaleString("tr-TR");
const ond = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const yuzde = (a: number, b: number) => `%${ond((100 * a) / b)}`;

const tutar = new Map<string, number>();
for (const k of v.bookingItems) tutar.set(k.BookingID, (tutar.get(k.BookingID) ?? 0) + kalemTutari(k));
const tip = new Map(v.customers.map((c) => [c.CustomerID, c.CustomerType]));
const bitti = v.bookings.filter((b) => b.Status === "tamamlandı" || b.Status === "check-in");
const rez = v.bookings.filter((b) => b.Channel !== "kapıdan");
const iptal = rez.filter((b) => b.Status === "iptal").length;
const noshow = rez.filter((b) => b.Status === "no-show").length;
const ucretli = bitti.filter((b) => b.MembershipID === null && tutar.get(b.BookingID)! > 0);
const ortalama = ucretli.reduce((t, b) => t + tutar.get(b.BookingID)!, 0) / ucretli.length / 100;

const satirlar: [string, string, string, boolean][] = [
  ["Müşteri", "1.000", say(v.customers.length), v.customers.length === 1000],
  ["Kullanım ve rezervasyon", "yaklaşık 9.000 (±%10)", say(v.bookings.length), Math.abs(v.bookings.length - 9000) <= 900],
  ["Üyelik dönemi", "yaklaşık 340 (±%10)", say(v.memberships.length), Math.abs(v.memberships.length - 340) <= 34],
  ["Etkileşim", "400", say(v.interactions.length), v.interactions.length === 400],
  ["Destek talebi", "180", say(v.tickets.length), v.tickets.length === 180],
  ["Kampanya", "7", say(v.campaigns.length), v.campaigns.length === 7],
  ["İptal oranı", "%5–8", yuzde(iptal, rez.length), iptal / rez.length >= 0.05 && iptal / rez.length <= 0.08],
  ["No-show oranı", "%4–7", yuzde(noshow, rez.length), noshow / rez.length >= 0.04 && noshow / rez.length <= 0.07],
  ["Ortalama ücretli kullanım tutarı", "150–300 TL", `${ond(ortalama)} TL`, ortalama >= 150 && ortalama <= 300],
  ["Tutarlılık sorunu", "0", say(tutarlilikSorunlari(v).length), tutarlilikSorunlari(v).length === 0],
];

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık", "Ocak 2027"];
const aylik = AYLAR.map((ad, i) => {
  const ay = `${2026 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
  const b = v.bookings.filter((x) => x.StartAt.startsWith(ay));
  const ogrenci = b.filter((x) => tip.get(x.CustomerID) === "öğrenci").length;
  const gece = b.filter((x) => Number(x.StartAt.slice(11, 13)) < 6).length;
  return `| ${ad} | ${say(v.customers.filter((c) => c.CreatedAt.startsWith(ay)).length)} | ${say(b.length)} | ${yuzde(ogrenci, b.length)} | ${yuzde(gece, b.length)} | ${say(v.memberships.filter((m) => m.PaidAt.startsWith(ay)).length)} |`;
});

const davranislar = DAVRANISLAR.map((d) => {
  const kisiler = new Set([...davranis].filter(([, x]) => x === d).map(([id]) => id));
  const b = v.bookings.filter((x) => kisiler.has(x.CustomerID)).length;
  return `| ${d} | ${kisiler.size} | ${say(b)} | ${ond(b / kisiler.size)} |`;
});
const doluluk = ALAN_TURLERI.map((tur) => {
  const alanlar = v.spaces.filter((s) => s.SpaceType === tur);
  const ids = new Set(alanlar.map((s) => s.SpaceID));
  const bas = Date.parse("2026-11-01T00:00:00+03:00"), son = Date.parse("2026-12-01T00:00:00+03:00");
  let dolu = 0;
  for (const b of v.bookings) {
    if (b.SpaceID === null || !ids.has(b.SpaceID) || b.EndAt === null || b.Status === "iptal" || b.Status === "beklemede") continue;
    const saat = (Math.min(son, Date.parse(b.EndAt)) - Math.max(bas, Date.parse(b.StartAt))) / 3_600_000;
    if (saat <= 0) continue;
    dolu += saat * b.UnitsReserved;
  }
  return `| ${tur} | ${yuzde(dolu, alanlar.reduce((t, s) => t + s.SellableUnits, 0) * 720)} |`;
});
const olay = (id: string, t: string) => new Set(v.campaignEvents.filter((e) => e.CampaignID === id && e.EventType === t).map((e) => e.CustomerID)).size;
const kampanyalar = v.campaigns.map((c) => `| ${c.CampaignName} | ${c.Channel} | ${c.TargetSegment ?? "herkes"} | ${olay(c.CampaignID, "görüntüleme")} | ${olay(c.CampaignID, "tıklama")} | ${olay(c.CampaignID, "başvuru")} | ${olay(c.CampaignID, "dönüşüm")} |`);

writeFileSync(new URL("../docs/veri-profili.md", import.meta.url), `# BASE CRM · Sentetik veri profili

Bu dosyayı \`npm run profil\` yazar; elle değiştirilmez. Üretici: \`src/data/uretici.ts\`.

**Bütün kayıtlar sentetiktir.** BASE'in gerçek müşterisi, geliri ya da doluluğu hakkında bilgi vermez.

- Seed: \`${SEED}\` · Veri özeti (SHA-256, ilk 16 hane): \`${ozet}\`. Aynı seed aynı özeti verir.
- Dönem: ${DONEM_BASI} – ${DONEM_SONU}. Veri, ${VERI_ANI.slice(0, 16).replace("T", " ")} anında çekilmiş gibidir: o günün öğleden sonrasındaki rezervasyonlar beklemede ya da onaylandı durumundadır.
- **Tarih kendiliğinden ilerler:** kurulum anına kadar yaşananlar tablolara yazılır, kalanlar \`sentetik_akis\` sırasında bekler ve vakti gelince CRM'e düşer (\`src/data/akis.ts\`, \`backend/lib/akis.js\`). Bu dosyadaki sayılar üretimin tamamına aittir; CRM'de bugüne kadarki kısmı görünür.

## Hedef ve gerçekleşen

| Ölçüm | Hedef | Gerçekleşen | Sonuç |
|---|---|---|---|
${satirlar.map(([a, h, g, ok]) => `| ${a} | ${h} | ${g} | ${ok ? "uygun" : "**sapma**"} |`).join("\n")}

İptal ve no-show oranı, KPI sözlüğündeki gibi kapıdan ziyaretler dışındaki ${say(rez.length)} rezervasyon üzerinden hesaplanır.

## Aylara göre

| Ay | Yeni kayıt | Kullanım | Öğrenci payı | Gece payı (00–06) | Üyelik ödemesi |
|---|---|---|---|---|---|
${aylik.join("\n")}

## Davranış tipleri

Üretici önce davranışı seçer, kullanımlar ondan doğar. Davranış **veriye yazılmaz**; analiz ekranları onu kullanım geçmişinden bulmalıdır.

| Davranış | Müşteri | Kullanım | Müşteri başına |
|---|---|---|---|
${davranislar.join("\n")}

Müşteri tipleri: ${MUSTERI_TIPLERI.map((t) => `${t} ${[...tip.values()].filter((x) => x === t).length}`).join(", ")}.

## Doluluk (Kasım, 24 saat üzerinden)

| Alan türü | Doluluk |
|---|---|
${doluluk.join("\n")}

## Kampanyalar (benzersiz müşteri)

| Kampanya | Kanal | Hedef | Görüntüleyen | Tıklayan | Başvuran | Dönüşen |
|---|---|---|---|---|---|---|
${kampanyalar.join("\n")}

## Üretimdeki varsayımlar

- **Sınav ve tatil tarihleri** yaklaşıktır, üniversitenin resmî takvimi değildir. Sınav: 5–18 Ocak, 30 Mart – 12 Nisan, 25 Mayıs – 14 Haziran, 9–22 Kasım, 4–17 Ocak 2027. Öğrenci kullanımı bu haftalarda artar; yarıyıl arasında ve yazın düşer.
- **Fiyat artışı:** 1 Temmuz 2026'dan önceki satışlar katalogdan yaklaşık %10 ucuzdur. Böylece satış anındaki fiyatın korunduğu denenebilir.
- **Alanlar** ara projedeki konseptten gelir: FOCUS sessiz çalışma masası (dilim ya da tam gün), PODS görüşme kabini (saatlik, tek kişi), MEET toplantı odası (2, 4, 8, 12 kişilik, saatlik), REFRESH kahve barı (rezervasyonsuz). Etkinlik alanı yoktur.
- **Topluluk ve ekip** FOCUS alanında bir seferde 2–4 koltuk ayırır; üyelikleri bu koltukları karşılar. Üyelik PODS ve MEET odasını karşılamaz.
- **İade:** tamamlanan kullanımların yaklaşık %1,5'inde kısmi iade, iptallerin yaklaşık %30'unda ön ödeme iadesi vardır. İkincisi net gelirden düşülmez (KPI sözlüğü 2.1).
- **Kampanya dönüşümü:** başvurudan sonra, kampanya bitmeden yapılan ve iptal edilmeyen ilk rezervasyondur. Kampanyanın o rezervasyona neden olduğunu kanıtlamaz.
`);
for (const [a, h, g, ok] of satirlar) console.log(ok ? "uygun " : "SAPMA ", a, "| hedef", h, "| görülen", g);
console.log("özet", ozet);
process.exit(satirlar.every((s) => s[3]) ? 0 : 1);
