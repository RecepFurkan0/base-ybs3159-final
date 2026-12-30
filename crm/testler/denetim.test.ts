import assert from "node:assert/strict";
import { test } from "node:test";
import { uret } from "../src/data/uretici.ts";
import { denetle } from "../src/domain/denetim.ts";
import type { Veri } from "../src/domain/tipler.ts";
import { ornekVeri } from "./ornek.ts";

const { veri } = uret();
const asil = denetle(veri);
const anahtar = (s: { kayit: string; aciklama: string }) => `${s.kayit}: ${s.aciklama}`;

test("gerçek veride 18 kontrol çalışır, hiçbiri NOT RUN değildir", () => {
  assert.deepEqual(asil.map((k) => k.no), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.deepEqual(asil.filter((k) => k.sonuc === "NOT RUN"), []);
  assert.ok(asil.every((k) => k.gorulen && k.beklenen));
});
test("gerçek veri 18 kontrolün hepsinden geçer", () => {
  assert.deepEqual(asil.filter((k) => k.sonuc !== "PASS").map((k) => [k.no, k.gorulen, k.sorunlar.slice(0, 3)]), []);
});
test("denetim veriyi değiştirmez", () => {
  assert.equal(JSON.stringify(uret().veri), JSON.stringify(veri));
});
test("sözlükteki elle kontrol örneği kayıt kurallarından geçer", () => {
  // Hacim, oran ve davranış kontrolleri (1–3, 13–15) altı kayıtlık örnekte anlamlı değildir
  // Örnek 30 Kasım'daki haldir; denetim üretimin son gününe bakar, o güne kadar biten üyelik sona ermiştir
  const ornek = ornekVeri();
  for (const m of ornek.memberships) m.Status = "sona erdi";
  const kayitKurallari = denetle(ornek).filter((k) => (k.no >= 4 && k.no <= 12) || k.no >= 16);
  assert.deepEqual(kayitKurallari.filter((k) => k.sonuc !== "PASS").map((k) => [k.no, k.gorulen, k.sorunlar]), []);
});

// ---- Bilerek bozulan kayıtlar: [kontrol, ne bozuldu, beklenen açıklama, nasıl] ----
type Bozma = [no: number, ad: string, beklenen: RegExp, boz: (v: Veri) => void];
const bul = <T>(liste: T[], kosul: (x: T) => boolean): T => {
  const x = liste.find(kosul);
  assert.ok(x, "bozulacak kayıt bulunamadı");
  return x;
};
const rez = (v: Veri, durum: string) => bul(v.bookings, (b) => b.Status === durum && b.SpaceID !== null && b.Channel === "site");
const uyeZiyareti = (v: Veri) => bul(v.bookings, (b) => b.MembershipID !== null && b.SpaceID === "SP2");
const kalemi = (v: Veri, id: string) => bul(v.bookingItems, (k) => k.BookingID === id);
const yap = (nesne: object, alan: string, deger: unknown) => { (nesne as Record<string, unknown>)[alan] = deger; };
/** Bir rezervasyonu kalemiyle birlikte çoğaltır */
const cogalt = (v: Veri, b: Veri["bookings"][number], adet: number) => {
  const k = kalemi(v, b.BookingID);
  for (let i = 0; i < adet; i++) {
    v.bookings.push({ ...b, BookingID: `${b.BookingID}-${i}` });
    v.bookingItems.push({ ...k, BookingItemID: `${k.BookingItemID}-${i}`, BookingID: `${b.BookingID}-${i}` });
  }
};

const BOZMALAR: Bozma[] = [
  [1, "bir müşteri eksik", /999 müşteri/, (v) => { v.customers.pop(); }],
  [2, "kullanım aralığın altında", /8\.099 kayıt/, (v) => { v.bookings.length = 8099; }],
  [2, "kullanım aralığın üstünde", /9\.901 kayıt/, (v) => { cogalt(v, v.bookings[0]!, 9901 - v.bookings.length); }],
  [2, "bir etkileşim eksik", /399 kayıt/, (v) => { v.interactions.pop(); }],
  [2, "bir destek talebi eksik", /179 kayıt/, (v) => { v.tickets.pop(); }],
  [2, "bir kampanya eksik", /6 kayıt/, (v) => { v.campaigns.pop(); }],
  [3, "üyelik aralığın altında", /305 dönem/, (v) => { v.memberships.length = 305; }],
  [3, "üyelik aralığın üstünde", /375 dönem/, (v) => { while (v.memberships.length < 375) v.memberships.push({ ...v.memberships[0]! }); }],

  [4, "aynı BookingID iki kez", /birden çok kayıtta/, (v) => { v.bookings[1]!.BookingID = v.bookings[0]!.BookingID; }],
  [4, "aynı müşteri ve kanala iki izin", /birden çok kayıtta/, (v) => { v.consents.push({ ...v.consents[0]!, ConsentID: "R-yeni" }); }],
  [4, "bir üyelik iki kez yenilenmiş", /birden çok kayıtta/, (v) => { const [a, b] = v.memberships.filter((m) => m.RenewedFromID !== null); b!.RenewedFromID = a!.RenewedFromID; }],

  [5, "görünen ad boş", /DisplayName boş/, (v) => { v.customers[0]!.DisplayName = " "; }],
  [5, "fiyat alanı yok", /UnitPriceAtSale boş/, (v) => { yap(v.bookingItems[0]!, "UnitPriceAtSale", undefined); }],
  [5, "kalemsiz rezervasyon", /hizmet kalemi yok/, (v) => { const b = rez(v, "tamamlandı"); v.bookingItems = v.bookingItems.filter((k) => k.BookingID !== b.BookingID); }],
  [5, "alanlı rezervasyonun bitişi yok", /EndAt yalnız kapıdan/, (v) => { rez(v, "tamamlandı").EndAt = null; }],
  [5, "iptal tarihi yok", /CancelledAt uyuşmuyor/, (v) => { rez(v, "iptal").CancelledAt = null; }],
  [5, "iade tarihi yok", /RefundedAt uyuşmuyor/, (v) => { bul(v.bookings, (b) => b.RefundAmount > 0).RefundedAt = null; }],
  [5, "çözülen talebin zamanı yok", /ResolvedAt uyuşmuyor/, (v) => { bul(v.tickets, (t) => t.Status === "çözüldü").ResolvedAt = null; }],
  [5, "dönüşümün rezervasyonu yok", /yalnız dönüşümde/, (v) => { bul(v.campaignEvents, (e) => e.EventType === "dönüşüm").BookingID = null; }],

  [6, "olmayan müşteri", /Customers tablosunda yok/, (v) => { v.interactions[0]!.CustomerID = "C9999"; }],
  [6, "talep başka müşterinin rezervasyonuna bağlı", /başka müşteriye ait/, (v) => { const t = bul(v.tickets, (x) => x.BookingID !== null); t.CustomerID = t.CustomerID === "C0001" ? "C0002" : "C0001"; }],
  [6, "üyelik, üyelik olmayan bir hizmete bağlı", /üyelik hizmeti değil/, (v) => { v.memberships[0]!.ServiceID = "SV01"; }],
  [6, "müşteri hedef grupta değil", /hedef grubunda/, (v) => { bul(v.campaignEvents, (e) => e.CampaignID === "K1").CustomerID = bul(v.customers, (c) => c.CustomerType === "ekip").CustomerID; }],
  [6, "ayrılan alan hizmetle uyuşmuyor", /satılan hizmet/, (v) => { const b = bul(v.bookings, (x) => x.SpaceID === "SP1"); b.SpaceID = "SP2"; }],
  [6, "iki alan hizmeti", /2 alan hizmeti/, (v) => { const b = rez(v, "tamamlandı"); v.bookingItems.push({ ...kalemi(v, b.BookingID), BookingItemID: "BI-yeni" }); }],

  [6, "sütlü içeceğin sütü yok", /süt seçimi yok/, (v) => { v.itemMilks.pop(); }],
  [6, "menüde olmayan kafe ürünü", /bütün kafe ürünleri/, (v) => { v.menuItems.pop(); }],
  [7, "para metin olarak yazılmış", /beklenen türde değil/, (v) => { yap(v.bookingItems[0]!, "UnitPriceAtSale", "12000"); }],
  [7, "kuruş kesirli", /beklenen türde değil/, (v) => { v.memberships[0]!.PricePaid = 1000.5; }],
  [7, "an saat dilimsiz", /beklenen türde değil/, (v) => { v.bookings[0]!.StartAt = v.bookings[0]!.StartAt.slice(0, 19); }],
  [7, "takvimde olmayan gün", /beklenen türde değil/, (v) => { v.memberships[0]!.EndAt = "2026-02-30"; }],
  [7, "davranış etiketi sızmış", /veri modelinde yok/, (v) => { yap(v.customers[0]!, "Davranis", "üye"); }],

  [8, "geçersiz rezervasyon durumu", /Bookings\.Status geçersiz/, (v) => { yap(rez(v, "tamamlandı"), "Status", "bitti"); }],
  [8, "geçersiz talep önceliği", /Tickets\.Priority geçersiz/, (v) => { yap(v.tickets[0]!, "Priority", "acil"); }],
  [8, "kapıdan no-show", /kapıdan ziyaretin durumu/, (v) => { bul(v.bookings, (b) => b.Channel === "kapıdan").Status = "no-show"; }],
  [8, "bitmiş üyelik aktif", /durum "aktif"/, (v) => { bul(v.memberships, (m) => m.Status === "sona erdi").Status = "aktif"; }],

  [9, "ziyaret dönemden sonra", /StartAt aralık dışında/, (v) => { const b = rez(v, "onaylandı"); b.StartAt = "2027-02-02T12:00:00+03:00"; b.EndAt = "2027-02-02T18:00:00+03:00"; }],
  [9, "kayıt 2025'te", /CreatedAt aralık dışında/, (v) => { v.customers[0]!.CreatedAt = "2025-12-31T23:59:00+03:00"; }],
  [9, "olay veri çekildikten sonra", /InteractionDate aralık dışında/, (v) => { v.interactions[0]!.InteractionDate = "2027-01-31T12:01:00+03:00"; }],
  [9, "olay kampanya bittikten sonra", /kampanya tarihleri dışında/, (v) => { bul(v.campaignEvents, (e) => e.CampaignID === "K1").EventDate = "2026-03-01T00:00:00+03:00"; }],

  [10, "rezervasyon müşteri kaydından önce", /müşteri kaydı rezervasyon kaydından geç/, (v) => { v.customers.at(-1)!.CreatedAt = "2027-01-31T12:00:00+03:00"; v.bookings[0]!.CustomerID = v.customers.at(-1)!.CustomerID; }],
  [10, "bitiş başlangıçla aynı", /bitiş başlangıçtan sonra değil/, (v) => { const b = rez(v, "tamamlandı"); b.EndAt = b.StartAt; }],
  [10, "iptal başlangıçtan sonra", /iptal başlangıçtan geç/, (v) => { const b = rez(v, "iptal"); b.CancelledAt = b.EndAt; }],
  [10, "talep açılmadan çözülmüş", /çözüm açılıştan önce/, (v) => { bul(v.tickets, (t) => t.Status === "kapandı").ResolvedAt = "2026-01-01T00:00:00+03:00"; }],
  [10, "üyelik ödenmeden başlamış", /ödeme .* başlangıç/, (v) => { v.memberships[0]!.PaidAt = `${v.memberships[0]!.EndAt}T10:00:00+03:00`; }],
  [10, "yenileme önceki dönem bitmeden", /önceki dönem/, (v) => { const m = bul(v.memberships, (x) => x.RenewedFromID !== null); m.StartAt = bul(v.memberships, (x) => x.MembershipID === m.RenewedFromID).EndAt; }],
  [10, "iade işlemden önce", /iade işlemden önce/, (v) => { const b = bul(v.bookings, (x) => x.RefundAmount > 0); b.RefundedAt = b.CreatedAt.replace(/^2026-\d\d/, "2026-01"); b.StartAt = "2026-06-01T06:00:00+03:00"; b.CancelledAt = null; }],
  [10, "yaşanmamış ziyaret tamamlandı", /henüz gelmedi/, (v) => { rez(v, "onaylandı").Status = "tamamlandı"; }],
  [10, "geçmiş ziyaret hâlâ onaylandı", /durum hâlâ/, (v) => { rez(v, "tamamlandı").Status = "onaylandı"; }],
  [10, "bozuk tarih sessizce geçmez", /rezervasyon kaydı başlangıçtan geç/, (v) => { v.bookings[0]!.StartAt = "bozuk"; }],

  [11, "miktar sıfır", /miktar 0/, (v) => { v.bookingItems[0]!.Quantity = 0; }],
  [11, "negatif indirim", /indirim -100/, (v) => { v.bookingItems[0]!.DiscountAmount = -100; }],
  [11, "negatif fiyat", /birim fiyat -1/, (v) => { v.bookingItems[0]!.UnitPriceAtSale = -1; }],
  [11, "zamdan sonra eski fiyat", /FOCUS masa 70 TL, beklenen 80 TL/, (v) => { const son = new Set(v.bookings.filter((b) => b.CreatedAt > "2026-07-02").map((b) => b.BookingID)); bul(v.bookingItems, (k) => k.ServiceID === "SV04" && son.has(k.BookingID)).UnitPriceAtSale = 7000; }],
  [11, "zamdan önce ayırtılan yer zamlı fiyatla", /satışı 2026-06-\d\d, ziyaret 2026-07-.*FOCUS masa 80 TL/, (v) => { const gecis = new Set(v.bookings.filter((b) => b.CreatedAt < "2026-07-01" && b.StartAt >= "2026-07-01").map((b) => b.BookingID)); bul(v.bookingItems, (k) => k.ServiceID === "SV04" && k.DiscountAmount === 0 && gecis.has(k.BookingID)).UnitPriceAtSale = 8000; }],
  [11, "üyelik yanlış tutarla ödenmiş", /ödeme .* beklenen/, (v) => { v.memberships[0]!.PricePaid = 100; }],
  [11, "katalog fiyatı farklı", /katalogla uyuşmuyor/, (v) => { v.services[0]!.CurrentPrice = 13000; }],
  [11, "masa 5 saat ayrılmış", /süre 5 saat/, (v) => { const k = bul(v.bookingItems, (x) => x.ServiceID === "SV04"); const b = bul(v.bookings, (x) => x.BookingID === k.BookingID); b.EndAt = new Date(Date.parse(b.StartAt) + 5 * 3_600_000).toISOString(); }],
  [11, "ayrılan birim miktarla uyuşmuyor", /ayrılan birim 0, 1 olmalı/, (v) => { bul(v.bookings, (b) => b.SpaceID === "SP1").UnitsReserved = 0; }],
  [11, "ikinci tanışma ziyareti", /ikinci tanışma/, (v) => { const k = bul(v.bookingItems, (x) => x.ServiceID === "SV03"); cogalt(v, bul(v.bookings, (b) => b.BookingID === k.BookingID), 1); }],

  [12, "indirim tutardan büyük", / = -/, (v) => { const k = v.bookingItems[0]!; k.DiscountAmount = k.Quantity * k.UnitPriceAtSale + 100; }],
  [12, "rezervasyon iadesi ödenenden büyük", /iade .* kalem toplamı/, (v) => { bul(v.bookings, (b) => b.RefundAmount > 0).RefundAmount = 10_000_000; }],
  [12, "negatif iade", /iade -/, (v) => { v.bookings[0]!.RefundAmount = -100; }],
  [12, "üyelik iadesi ödenenden büyük", /iade .* ödenen/, (v) => { const m = bul(v.memberships, (x) => x.RefundAmount > 0); m.RefundAmount = m.PricePaid + 1; }],
  [12, "üyelik kalem olarak satılmış", /gelir iki kez/, (v) => { v.bookingItems[0]!.ServiceID = "SV16"; }],

  [13, "fiyatlar iki katı", /ortalama/, (v) => { for (const k of v.bookingItems) k.UnitPriceAtSale *= 2; }],
  [13, "tek kalemde aşırı tutar", /ortalama/, (v) => { const b = bul(v.bookings, (x) => x.Status === "tamamlandı" && x.MembershipID === null); kalemi(v, b.BookingID).UnitPriceAtSale = 100_000_000; }],

  [14, "iptal oranı yüksek", /iptal oranı/, (v) => { v.bookings.filter((b) => b.Status === "tamamlandı" && b.Channel !== "kapıdan").slice(0, 500).forEach((b) => { b.Status = "iptal"; }); }],
  [14, "no-show hiç yok", /no-show oranı/, (v) => { for (const b of v.bookings) if (b.Status === "no-show") b.Status = "tamamlandı"; }],

  [15, "herkes üye", /"düzenli" grubunda 0/, (v) => { v.memberships.push(...v.customers.map((c) => ({ ...v.memberships[0]!, CustomerID: c.CustomerID }))); }],
  [15, "mart boş", /0 kullanım/, (v) => { v.bookings = v.bookings.filter((b) => !b.StartAt.startsWith("2026-03")); }],
  [15, "ağustosta yeni kayıt yok", /yeni müşteri kaydı yok/, (v) => { for (const c of v.customers) c.CreatedAt = c.CreatedAt.replace("2026-08", "2026-07"); }],
  [15, "öğrenciler yazın yoğun", /temmuz–ağustosta/, (v) => { for (const b of v.bookings) b.StartAt = b.StartAt.replace(/^2026-(05|06|09|10)-(0\d|1\d|2\d)/, "2026-07-$2"); }],
  [15, "sınavda düşüş", /sınavda günde/, (v) => { v.bookings = v.bookings.filter((b) => b.StartAt < "2026-11-09" || b.StartAt > "2026-11-23").filter((b) => b.StartAt < "2026-05-25" || b.StartAt > "2026-06-15"); }],
  [15, "gece en kalabalık", /gece \d+ kullanım/, (v) => { for (const b of v.bookings) b.StartAt = b.StartAt.replace(/T(12|13|14|15|16|17)/, "T02"); }],

  [16, "sentetik işareti yok", /IsSynthetic/, (v) => { v.customers[0]!.IsSynthetic = false; }],
  [16, "gerçek ada benzeyen ad", /biçiminde değil/, (v) => { v.customers[0]!.DisplayName = "Örnek Kişi"; }],
  [16, "e-posta sütunu eklenmiş", /iletişim ya da kimlik alanı/, (v) => { yap(v.customers[0]!, "Email", "ornek@example.com"); }],
  [16, "notta telefon", /iletişim bilgisine benzeyen/, (v) => { v.interactions[0]!.Notes = "Geri arama: 0500 000 00 00"; }],
  [16, "notta e-posta", /iletişim bilgisine benzeyen/, (v) => { v.interactions[0]!.Notes = "ornek@example.com adresine yaz"; }],
  [16, "çalışan adı yazılmış", /Çalışan 1/, (v) => { bul(v.tickets, (t) => t.AssignedTo !== null).AssignedTo = "Örnek Kişi"; }],
  [16, "izinsiz müşteriye kampanya", /izni yok/, (v) => { const e = v.campaignEvents[0]!; const k = bul(v.campaigns, (x) => x.CampaignID === e.CampaignID); bul(v.consents, (c) => c.CustomerID === e.CustomerID && c.Channel === k.Channel).PermissionStatus = "izinsiz"; }],

  [17, "dolu kabine bir kayıt daha", /SP1: bu kayıtla aynı anda 9/, (v) => { cogalt(v, bul(v.bookings, (b) => b.SpaceID === "SP1" && b.Status !== "iptal"), 8); }],
  [17, "onay bekleyen de yer tutar", /SP4: bu kayıtla/, (v) => { const b = bul(v.bookings, (x) => x.SpaceID === "SP4" && x.Status === "tamamlandı"); for (let i = 0; i < 5; i++) v.bookings.push({ ...b, BookingID: `B-yeni-${i}`, Status: "beklemede" }); }],
  [17, "tek 12 kişilik odaya aynı anda iki kayıt", /SP6: bu kayıtla aynı anda 2/, (v) => { cogalt(v, bul(v.bookings, (b) => b.SpaceID === "SP6" && b.Status !== "iptal"), 1); }],
  [17, "kapasite büyütülmüş", /kapasite veri modelinden farklı/, (v) => { v.spaces[0]!.SellableUnits = 80; }],

  [18, "ziyaret üyelik bittikten sonra", /üyelik 2026-\d\d-\d\d – /, (v) => { const b = uyeZiyareti(v); bul(v.memberships, (m) => m.MembershipID === b.MembershipID).EndAt = "2026-01-01"; }],
  [18, "başkasının üyeliği", /adına/, (v) => { const b = uyeZiyareti(v); b.MembershipID = bul(v.memberships, (m) => m.CustomerID !== b.CustomerID).MembershipID; }],
  [18, "iptal edilmiş üyelik", /iptal edilmiş/, (v) => { const b = uyeZiyareti(v); bul(v.memberships, (m) => m.MembershipID === b.MembershipID).CancelledAt = b.StartAt; }],
  [18, "üyelikle MEET odası", /SP3 kullanımını karşılamaz/, (v) => { uyeZiyareti(v).SpaceID = "SP3"; }],
  [18, "üyelikle tam gün masa", /yalnız 6 saatlik dilimi/, (v) => { kalemi(v, uyeZiyareti(v).BookingID).ServiceID = "SV05"; }],
  [18, "üyelik ziyareti ücretli yazılmış", /karşılanan kalemin tutarı/, (v) => { kalemi(v, uyeZiyareti(v).BookingID).DiscountAmount = 0; }],
];

test("18 kontrolün her biri için en az bir bozma denemesi var", () => {
  assert.equal(new Set(BOZMALAR.map(([no]) => no)).size, 18);
});
for (const [no, ad, beklenen, boz] of BOZMALAR) {
  test(`${no}. kontrol yakalar: ${ad}`, () => {
    const v = structuredClone(veri);
    boz(v);
    const k = denetle(v)[no - 1]!;
    assert.equal(k.sonuc, "FAIL", k.gorulen);
    // FAIL yetmez: bozulan şeyin açıklaması da çıkmalı
    assert.ok(k.sorunlar.some((s) => beklenen.test(s.aciklama)), `beklenen ${beklenen}, bulunan: ${k.sorunlar.slice(0, 3).map(anahtar).join(" | ")}`);
  });
}

// ---- NOT RUN ve kabul aralığı sınırları ----
test("bakılacak kayıt yoksa sonuç NOT RUN olur, PASS sayılmaz", () => {
  const bos = Object.fromEntries(Object.keys(veri).map((t) => [t, []])) as unknown as Veri;
  const s = denetle(bos);
  assert.deepEqual(s.map((k) => k.sonuc), [...Array<string>(3).fill("FAIL"), ...Array<string>(15).fill("NOT RUN")]);
  assert.match(s[16]!.gorulen, /Bakılacak kayıt yok: Spaces/);
});
test("tablo hiç yoksa bütün kontroller nedeniyle birlikte NOT RUN olur", () => {
  const v = { ...veri } as Partial<Veri>;
  delete v.tickets;
  const s = denetle(v as Veri);
  assert.ok(s.every((k) => k.sonuc === "NOT RUN" && k.gorulen === "Tablo bulunamadı: Tickets"));
});
test("kapıdan olmayan rezervasyon yoksa oran hesaplanamaz ve NOT RUN olur", () => {
  const v = structuredClone(veri);
  for (const b of v.bookings) b.Channel = "kapıdan";
  assert.equal(denetle(v)[13]!.sonuc, "NOT RUN");
});
test("kabul aralığının iki ucu dahildir", () => {
  const v = structuredClone(veri);
  v.bookings.length = 8100;
  v.memberships.length = 306;
  const s = denetle(v);
  assert.deepEqual([s[1]!.sonuc, s[2]!.sonuc], ["PASS", "PASS"]);
});
