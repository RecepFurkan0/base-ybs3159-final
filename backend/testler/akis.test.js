import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
process.env.YEREL_VERI = "memory://";
process.env.DATABASE_URL = "";
process.env.SESSION_SECRET = "yalniz-test-icin-sabit-gizli-metin-0123456789";
const { parolaOzeti } = await import("../lib/oturum.js");
process.env.ADMIN_EMAIL = "yonetici@ornek.com";
process.env.ADMIN_PASSWORD_HASH = parolaOzeti("test-parolasi");
for (const r of ["VARDIYA", "PAZARLAMA", "DEMO"]) {
  process.env[`${r}_EMAIL`] = `${r.toLowerCase()}@ornek.com`;
  process.env[`${r}_PASSWORD_HASH`] = parolaOzeti(`${r.toLowerCase()}-parolasi`);
}
process.env.RESEND_API_KEY = "";
process.env.SMTP_USER = "";

const { uret } = await import("../../crm/src/data/uretici.ts");
const kurallar = await import("../../crm/src/domain/kurallar.ts");
const { db } = await import("../lib/db.js");
const { veritabaniKur } = await import("../../database/kur.js");
const crm = await import("../lib/crm.js");
const { rezervasyonYap, enCokDolu } = await import("../lib/rezervasyon.js");
const rez = await import("../api/reservations.js");
const musait = await import("../api/availability.js");
const iletisim = await import("../api/contact.js");
const bulten = await import("../api/newsletter.js");
const oturum = await import("../api/session.js");
const veriUcu = await import("../api/crm/data.js");
const odul = await import("../api/crm/rewards.js");
const mesajUcu = await import("../api/crm/messages.js");

const { akisaBol } = await import("../../crm/src/data/akis.ts");
// Testlerin takvimdeki bugüne bağlı kalmaması için veri 30 Kasım'da bölünür, sıra ayrı testte işlenir
const BOLUM_ANI = "2026-11-30T12:00:00+03:00";
const { simdiki: veri, akis } = akisaBol(uret().veri, BOLUM_ANI);
let sorgu;
before(async () => {
  assert.equal(await veritabaniKur(veri), "kuruldu");
  ({ sorgu } = await db());
});
beforeEach(() => sorgu("delete from request_log", []));
after(async () => (await db()).kapat());

const istek = (govde, { yontem = "POST", cerez, tur = "application/json", rol } = {}) =>
  new Request("http://localhost/api/x", { method: yontem, headers: { "content-type": tur, ...(cerez && { cookie: cerez }), ...(rol && { "x-base-rol": rol }) }, body: yontem === "GET" ? undefined : typeof govde === "string" ? govde : JSON.stringify(govde) });
const gunSonra = (n) => new Date(Date.now() + n * 86_400_000 + 3 * 3_600_000).toISOString().slice(0, 10);
const oda = (ek = {}) => ({ alan: "oda", tarih: gunSonra(3), kisi: 3, baslangic: 10, saat: 2, tip: "ekip", ad: "Deneme Kişi", email: "deneme@ornek.com", telefon: "0500 000 00 00", kvkk: true, ...ek });
const gir = async () => (await oturum.POST(istek({ email: "yonetici@ornek.com", parola: "test-parolasi" }))).headers.get("set-cookie").split(";")[0];
const rolGir = async (rol) => (await oturum.POST(istek({ email: `${rol}@ornek.com`, parola: `${rol}-parolasi` }))).headers.get("set-cookie").split(";")[0];
const hepsi = async (cerez) => {
  const y = await veriUcu.GET(istek(null, { yontem: "GET", cerez: cerez ?? await gir() }));
  const { gunzipSync } = await import("node:zlib");
  return JSON.parse(gunzipSync(Buffer.from(await y.arrayBuffer())).toString());
};
const beklenenHata = (kod) => (e) => e.kod === kod;

test("sentetik kayıtlar veritabanından hiç değişmeden geri okunur", async () => {
  const gelen = await hepsi();
  const sirala = (l) => [...l].sort((a, b) => (Object.values(a)[0] < Object.values(b)[0] ? -1 : 1));
  for (const t of Object.keys(veri)) assert.deepEqual(gelen[t], sirala(veri[t]), t);
});
test("kurulum dolu veritabanına dokunmaz", async () => assert.equal(await veritabaniKur(veri), "dolu"));
test("durum geçişleri ve yıldız kuralı CRM'dekiyle aynı", async () => {
  const yildiz = await import("../../crm/src/domain/yildiz.ts");
  assert.deepEqual(crm.DURUM_GECISLERI, kurallar.DURUM_GECISLERI);
  for (const ad of ["YILDIZ_HAKKI", "CALISMA_ALANLARI", "ICECEKLER"]) assert.deepEqual(crm[ad], yildiz[ad], ad);
});

test("siteden yapılan oda rezervasyonu CRM verisinde görünür", async () => {
  const y = await rez.POST(istek(oda()));
  assert.equal(y.status, 201);
  const onay = await y.json();
  assert.match(onay.kod, /^BASE-[A-Z2-9]{6}$/);
  assert.equal(onay.yildiz, 2);
  const v = await hepsi();
  const site = v.siteBookings.find((s) => s.Code === onay.kod);
  const b = v.bookings.find((x) => x.BookingID === site.BookingID);
  const k = v.bookingItems.find((x) => x.BookingID === b.BookingID);
  const m = v.customers.find((x) => x.CustomerID === b.CustomerID);
  assert.deepEqual([b.SpaceID, b.Channel, b.Status, b.StartAt, b.EndAt], ["SP3", "site", "beklemede", `${gunSonra(3)}T10:00:00+03:00`, `${gunSonra(3)}T12:00:00+03:00`]);
  assert.deepEqual([k.ServiceID, k.Quantity, k.UnitPriceAtSale], ["SV06", 2, 20000]);
  assert.deepEqual([m.DisplayName, m.IsSynthetic, m.AcquisitionChannel], ["Deneme Kişi", false, "site"]);
});
test("aynı e-posta ikinci kez müşteri açmaz, bilgiyi değiştirmez", async () => {
  await rez.POST(istek(oda({ email: "DENEME@ornek.com", ad: "Başka Ad", tarih: gunSonra(4) })));
  const v = await hepsi();
  const c = v.contacts.filter((x) => x.Email === "deneme@ornek.com");
  assert.equal(c.length, 1);
  assert.equal(v.customers.find((x) => x.CustomerID === c[0].CustomerID).DisplayName, "Deneme Kişi");
});
test("boş ve hatalı alanlar tek tek bildirilir", async () => {
  const y = await rez.POST(istek({ alan: "oda" }));
  assert.equal(y.status, 400);
  assert.deepEqual((await y.json()).alanlar, ["tarih", "kisi", "baslangic", "saat", "tip", "ad", "email", "telefon", "kvkk"]);
  for (const [ek, alan] of [[{ email: "a@b" }, "email"], [{ telefon: "123" }, "telefon"], [{ kisi: 13 }, "kisi"], [{ saat: 0 }, "saat"], [{ saat: 1.5 }, "saat"], [{ tarih: "2026-02-30" }, "tarih"], [{ tarih: gunSonra(-1) }, "tarih"], [{ tarih: gunSonra(90) }, "tarih"], [{ kvkk: "evet" }, "kvkk"], [{ ad: "   " }, "ad"]]) {
    assert.deepEqual((await (await rez.POST(istek(oda(ek)))).json()).alanlar, [alan], JSON.stringify(ek));
  }
});
test("bugünün geçmiş saati reddedilir", async () => {
  const simdi = Date.parse("2026-12-20T15:30:00+03:00");
  await assert.rejects(rezervasyonYap(istek(oda({ tarih: "2026-12-20", baslangic: 15 })), simdi), (e) => e.alanlar[0] === "baslangic");
  await assert.rejects(rezervasyonYap(istek(oda({ alan: "masa", dilim: "ogleden-sonra", tarih: "2026-12-20" })), simdi), (e) => e.alanlar[0] === "dilim");
  assert.ok((await rezervasyonYap(istek(oda({ tarih: "2026-12-20", baslangic: 16, email: "saat@ornek.com" })), simdi)).kod);
});
test("dolu saatte yer verilmez, sınırdaki saatte verilir", async () => {
  const t = gunSonra(10);
  // Bundan sonraki testler tek 8 kişilik odayla çalışır
  await sorgu("update spaces set sellable_units = 1 where space_id = 'SP4'", []);
  const yap = (ek) => rez.POST(istek(oda({ tarih: t, kisi: 8, ...ek })));
  assert.equal((await yap({ baslangic: 10, saat: 3 })).status, 201);
  const dolu = await yap({ baslangic: 12, saat: 1 });
  assert.equal(dolu.status, 409);
  assert.equal((await dolu.json()).kod, "dolu");
  assert.equal((await yap({ baslangic: 13, saat: 1 })).status, 201);
  assert.equal((await yap({ baslangic: 8, saat: 2 })).status, 201);
});
test("gece yarısını aşan oda ertesi günün saatini tutar", async () => {
  const yap = (tarih, baslangic, saat) => rez.POST(istek(oda({ tarih, baslangic, saat, kisi: 8 })));
  assert.equal((await yap(gunSonra(12), 22, 4)).status, 201);
  assert.equal((await yap(gunSonra(13), 1, 1)).status, 409);
  assert.equal((await yap(gunSonra(13), 2, 1)).status, 201);
});
test("aynı anda gelen iki istek son odayı birlikte alamaz", async () => {
  const t = gunSonra(14);
  const y = await Promise.all([1, 2, 3].map(() => rez.POST(istek(oda({ tarih: t, kisi: 8, baslangic: 9 })))));
  assert.deepEqual(y.map((x) => x.status).sort(), [201, 409, 409]);
});
test("PODS kabini tek kişiliktir, kişi sayısına göre MEET odası seçilir", async () => {
  assert.deepEqual((await (await rez.POST(istek(oda({ alan: "kabin", kisi: 2 })))).json()).alanlar, ["kisi"]);
  const t = gunSonra(15);
  const oda2 = await (await rez.POST(istek(oda({ tarih: t, kisi: 2, email: "iki@ornek.com" })))).json();
  const oda12 = await (await rez.POST(istek(oda({ tarih: t, kisi: 12, email: "oniki@ornek.com" })))).json();
  assert.deepEqual([oda2.hizmet, oda12.hizmet], ["MEET oda, 2 kişilik", "MEET oda, 12 kişilik"]);
  // Tek 12 kişilik oda aynı saatte ikinci kez verilmez
  assert.equal((await rez.POST(istek(oda({ tarih: t, kisi: 10, email: "on@ornek.com" })))).status, 409);
});
test("PODS kabini saatle tutulur, saat eksikse reddedilir", async () => {
  const tarih = gunSonra(16);
  const y = await rez.POST(istek(oda({ alan: "kabin", baslangic: 14, saat: 3, kisi: 1, tarih, email: "ozel@ornek.com" })));
  assert.equal(y.status, 201);
  const s = await y.json();
  assert.equal(s.baslangic, `${tarih}T14:00:00+03:00`);
  assert.equal(s.bitis, `${tarih}T17:00:00+03:00`);
  assert.equal(s.yildiz, 3);
  const eksik = await rez.POST(istek(oda({ alan: "masa", dilim: "ozel", baslangic: undefined, saat: 2, tarih })));
  assert.equal(eksik.status, 400);
  assert.ok((await eksik.json()).alanlar.includes("baslangic"));
});

test("boş yer ucu rezervasyonla azalır ve yalnız sayı verir", async () => {
  const tarih = gunSonra(17);
  const sor = async (sorgu) => musait.GET(new Request(`http://localhost/api/availability?${sorgu}`));
  const once = await (await sor(`tarih=${tarih}&dilim=sabah`)).json();
  assert.deepEqual(Object.keys(once.alanlar).sort(), ["kabin", "masa", "oda12", "oda2", "oda4", "oda8"]);
  assert.deepEqual(Object.keys(once.alanlar.kabin).sort(), ["bos", "toplam"]);
  assert.equal((await rez.POST(istek(oda({ alan: "masa", dilim: "sabah", kisi: 2, tarih, email: "bos@ornek.com" })))).status, 201);
  assert.equal((await rez.POST(istek(oda({ alan: "kabin", baslangic: 8, saat: 2, kisi: 1, tarih, email: "bos@ornek.com" })))).status, 201);
  const sonra = await (await sor(`tarih=${tarih}&dilim=sabah`)).json();
  assert.equal(sonra.alanlar.masa.bos, once.alanlar.masa.bos - 2);
  assert.equal(sonra.alanlar.kabin.bos, once.alanlar.kabin.bos - 1);
  const saatli = await (await sor(`tarih=${tarih}&baslangic=8&saat=2`)).json();
  assert.equal(saatli.alanlar.kabin.bos, once.alanlar.kabin.bos - 1);
  assert.equal((await sor(`tarih=${tarih}&baslangic=13&saat=2`)).status, 200);
  assert.equal((await sor("tarih=yanlis&dilim=sabah")).status, 400);
  assert.equal((await sor(`tarih=${tarih}&dilim=ozel&baslangic=99&saat=2`)).status, 400);
});

test("en çok dolu birim üst üste binen kayıtlardan bulunur", () => {
  assert.equal(enCokDolu([{ bas: 0, bit: 5, birim: 1 }, { bas: 5, bit: 9, birim: 1 }], 2), 1);
  assert.equal(enCokDolu([{ bas: 0, bit: 6, birim: 1 }, { bas: 5, bit: 9, birim: 2 }], 2), 3);
});
test("gizli alan, yanlış içerik türü ve çok deneme reddedilir", async () => {
  assert.equal((await rez.POST(istek(oda({ website: "x" })))).status, 422);
  assert.equal((await rez.POST(istek("alan=oda", { tur: "text/plain" }))).status, 415);
  assert.equal((await rez.POST(istek("{bozuk"))).status, 400);
  const mesaj = { ad: "Deneme", email: "sinir@ornek.com", konu: "Konu", mesaj: "Yeterince uzun bir mesaj", kvkk: true };
  const durumlar = [];
  for (let i = 0; i < 6; i++) durumlar.push((await iletisim.POST(istek(mesaj))).status);
  assert.deepEqual(durumlar, [201, 201, 201, 201, 201, 429]);
});

test("bize ulaş mesajı kaydedilir, tanınan müşteriye bağlanır ve güncellenir", async () => {
  const y = await iletisim.POST(istek({ ad: "Deneme Kişi", email: "deneme@ornek.com", konu: "Gürültü", mesaj: "Satır 1\r\n<b>Satır 2</b>", kvkk: true }));
  const { no } = await y.json();
  let m = (await hepsi()).messages.find((x) => x.MessageID === no);
  assert.deepEqual([m.Body, m.Status, m.MailStatus, m.CustomerID !== null], ["Satır 1\n<b>Satır 2</b>", "açık", "kapalı", true]);
  const cerez = await gir();
  assert.equal((await mesajUcu.PATCH(istek({ id: no, durum: "çözüldü", sorumlu: "Destek 1" }, { yontem: "PATCH", cerez }))).status, 200);
  m = (await hepsi()).messages.find((x) => x.MessageID === no);
  assert.ok(m.ResolvedAt && m.AssignedTo === "Destek 1");
});

test("destek cevabı: kaydedilir, müşteriye gider, durum yalnız gönderim başarılıysa değişir", async () => {
  const { no } = await (await iletisim.POST(istek({ ad: "Cevap Bekleyen", email: "cevap@ornek.com", konu: "Priz", mesaj: "Masada priz var mı?", kvkk: true }))).json();
  const cerez = await gir();
  const cevapla = (govde, c = cerez) => mesajUcu.POST(istek({ id: no, metin: "Merhaba, her masada priz var.", ...govde }, { cerez: c }));
  const oku = async () => { const v = await hepsi(); return { m: v.messages.find((x) => x.MessageID === no), c: v.replies.filter((x) => x.MessageID === no) }; };
  assert.equal((await mesajUcu.POST(istek({ id: no, metin: "Merhaba" }))).status, 401);
  assert.equal((await cevapla({}, await rolGir("pazarlama"))).status, 403);
  assert.equal((await hepsi(await rolGir("pazarlama"))).replies.length, 0);
  assert.equal((await cevapla({})).status, 409); // posta ayarı yok: kayıt da açılmaz
  assert.equal((await oku()).c.length, 0);

  const eskiFetch = globalThis.fetch, giden = [];
  let durum = 500;
  globalThis.fetch = async (_, s) => { giden.push(JSON.parse(s.body)); return new Response("{}", { status: durum }); };
  Object.assign(process.env, { RESEND_API_KEY: "re_test", MAIL_FROM: "BASE <onboarding@resend.dev>", MAIL_TO: "kutu@ornek.com" });
  try {
    assert.equal((await cevapla({})).status, 409); // deneme adresi müşteriye ulaşamaz
    process.env.MAIL_FROM = "BASE <destek@base.test>";
    assert.equal((await cevapla({ metin: " " })).status, 400);
    assert.equal((await cevapla({ coz: true })).status, 502);
    let s = await oku();
    assert.deepEqual([s.m.Status, s.c.map((x) => x.MailStatus)], ["açık", ["hata"]]);
    durum = 200;
    assert.equal((await cevapla({ sorumlu: "Destek 1" })).status, 201);
    assert.equal((await oku()).m.Status, "işlemde");
    assert.equal((await cevapla({ coz: true }, await rolGir("vardiya"))).status, 201);
    s = await oku();
    assert.deepEqual([s.m.Status, s.m.AssignedTo, s.m.ResolvedAt !== null, s.c.map((x) => [x.SentBy, x.MailStatus])], ["çözüldü", "Destek 1", true, [["sahip", "hata"], ["sahip", "gönderildi"], ["vardiya", "gönderildi"]]]);
    const son = giden.at(-1);
    assert.deepEqual([son.to, son.reply_to, son.subject], [["cevap@ornek.com"], "kutu@ornek.com", `Re: Priz [BASE ${no}]`]);
    assert.equal(son.text, "Merhaba, her masada priz var.\n\n> Masada priz var mı?");
  } finally {
    globalThis.fetch = eskiFetch;
    Object.assign(process.env, { RESEND_API_KEY: "", MAIL_FROM: "", MAIL_TO: "" });
  }
});

test("bülten: izin olmadan kayıt yok; kişi bir kez açılır, izin CRM'e düşer, telefon ilk rezervasyonda dolar", async () => {
  const kayit = { ad: "Bülten Kişisi", email: "bulten@ornek.com", tip: "öğrenci", izin: true };
  const red = await bulten.POST(istek({ ...kayit, izin: false }));
  assert.deepEqual([red.status, (await red.json()).alanlar], [400, ["izin"]]);
  assert.equal((await bulten.POST(istek({ ...kayit, website: "x" }))).status, 422);
  const imza = (await crm.canliImza()).imza;
  const [a, b] = await Promise.all([bulten.POST(istek(kayit)), bulten.POST(istek({ ...kayit, email: "BULTEN@ornek.com" }))]);
  assert.deepEqual([a.status, b.status], [201, 201]);
  assert.notEqual((await crm.canliImza()).imza, imza);
  const bul = async () => {
    const v = await hepsi();
    const k = v.contacts.filter((c) => c.Email === kayit.email);
    assert.equal(k.length, 1);
    return { v, k: k[0], izinler: v.consents.filter((c) => c.CustomerID === k[0].CustomerID) };
  };
  let s = await bul();
  assert.deepEqual([s.k.Phone, s.izinler.length, s.izinler[0].Channel, s.izinler[0].PermissionStatus], ["", 1, "e-posta", "izinli"]);
  // Kapasiteyi başka bir test bilerek düşürüyor; burada bakılan müşteri ve izin kuralları
  assert.deepEqual(kurallar.tutarlilikSorunlari(s.v).filter((x) => x.kural !== "kapasite"), []);
  // Telefonu olmayan kişi CRM'de düzenlenebilir
  const { PATCH } = await import("../api/crm/customers.js");
  const duzen = await PATCH(istek({ id: s.k.CustomerID, ad: "Bülten Kişisi", tip: "öğrenci", kanal: "site", durum: "aktif", email: kayit.email, telefon: "" }, { yontem: "PATCH", cerez: await gir() }));
  assert.equal(duzen.status, 200);
  await rezervasyonYap(istek(oda({ email: kayit.email, tarih: gunSonra(20) })));
  s = await bul();
  assert.equal(s.k.Phone, "0500 000 00 00");
});

test("sitedeki fiyatlar CRM kataloğuyla aynı", async () => {
  const { readFile } = await import("node:fs/promises");
  const { runInNewContext } = await import("node:vm");
  const w = {};
  runInNewContext(await readFile(new URL("../../website/js/fiyat.js", import.meta.url), "utf8"), { window: w });
  const { HIZMETLER } = await import("../../crm/src/data/katalog.ts");
  const tl = new Map(HIZMETLER.map((h) => [h.ServiceID, h.CurrentPrice / 100]));
  for (const f of [...Object.values(w.BASE_FIYAT.alan), ...w.BASE_FIYAT.menu]) assert.equal(f.tl, tl.get(f.hizmet), f.hizmet);
});

test("sitedeki kafe menüsü CRM kataloğuyla aynı: ad, fiyat, bölüm, kalori, süt ve alerjen", async () => {
  const { readFile } = await import("node:fs/promises");
  const site = JSON.parse(await readFile(new URL("../../website/tools/menu-veri.json", import.meta.url), "utf8"));
  const { HIZMETLER, MENU } = await import("../../crm/src/data/katalog.ts");
  const hizmet = new Map(HIZMETLER.map((h) => [h.ServiceID, h]));
  const crmMenusu = MENU.map((m) => ({ kod: m.ServiceID, ad: hizmet.get(m.ServiceID).ServiceName, bolum: m.Category, tl: hizmet.get(m.ServiceID).CurrentPrice / 100, kcal: m.Calories, sutlu: m.MilkChoice, alerjen: m.Allergens?.split(", ") ?? [] }));
  const sirala = (l) => [...l].sort((a, b) => (a.kod < b.kod ? -1 : 1));
  assert.deepEqual(sirala(site), sirala(crmMenusu));
});

test("giriş olmadan müşteri verisine ulaşılamaz", async () => {
  assert.equal((await veriUcu.GET(istek(null, { yontem: "GET" }))).status, 401);
  assert.equal((await veriUcu.GET(istek(null, { yontem: "GET", cerez: "base_oturum=9999999999.abcdef" }))).status, 401);
  const cerez = await gir();
  assert.equal((await veriUcu.GET(istek(null, { yontem: "GET", cerez: cerez.replace(/\.\d/, ".9") }))).status, 401);
  assert.equal((await odul.POST(istek({ musteri: "C0001", icecek: "SV10" }))).status, 401);
  assert.equal((await oturum.POST(istek({ email: "yonetici@ornek.com", parola: "yanlis" }))).status, 401);
});

test("her rol kendi hesabıyla girer; oturum rolü söyler", async () => {
  for (const [rol, eposta] of [["sahip", "yonetici"], ["vardiya", "vardiya"], ["pazarlama", "pazarlama"]]) {
    const cerez = eposta === "yonetici" ? await gir() : await rolGir(rol);
    assert.deepEqual(await (await oturum.GET(istek(null, { yontem: "GET", cerez }))).json(), { acik: true, rol, gelistirme: false });
  }
  // Bir rolün parolasıyla başka rolün e-postası açılmaz
  assert.equal((await oturum.POST(istek({ email: "pazarlama@ornek.com", parola: "vardiya-parolasi" }))).status, 401);
  // Rol adı çerezde değiştirilirse imza tutmaz; kaldırılan rol (barista) de geçmez
  const c = await rolGir("pazarlama");
  assert.equal((await veriUcu.GET(istek(null, { yontem: "GET", cerez: c.replace("pazarlama.", "sahip.") }))).status, 401);
  assert.equal((await veriUcu.GET(istek(null, { yontem: "GET", cerez: c.replace("pazarlama.", "barista.") }))).status, 401);
});

test("kampanya e-postası yalnız izinli gerçek müşteriye, bir kez gider; bağlantı onaylanınca listeden çıkarır", async () => {
  const kampanyaUcu = await import("../api/crm/campaigns.js");
  const posta = await import("../api/crm/mailings.js");
  const cik = await import("../api/unsubscribe.js");
  const cerez = await rolGir("pazarlama");
  const kisi = async (ad) => {
    assert.equal((await bulten.POST(istek({ ad: `${ad} Soyad`, email: `${ad.toLowerCase()}@posta.com`, tip: "topluluk", izin: true }))).status, 201);
    return (await sorgu("select customer_id as id from contacts where email = $1", [`${ad.toLowerCase()}@posta.com`]))[0].id;
  };
  const [ada, bora, cem, deniz] = [await kisi("Ada"), await kisi("Bora"), await kisi("Cem"), await kisi("Deniz")];
  await sorgu("update consents set permission_status = 'izinsiz' where customer_id = $1", [cem]);
  await sorgu("update customers set status = 'arşiv' where customer_id = $1", [deniz]);
  const sentetik = veri.consents.find((x) => x.Channel === "e-posta" && x.PermissionStatus === "izinli").CustomerID;
  const ac = async (ek = {}) => (await (await kampanyaUcu.POST(istek({ ad: "Yeni yıl", kanal: "e-posta", hedef: "topluluk", bas: gunSonra(0), bit: gunSonra(5), butce: 0, ...ek }, { cerez }))).json()).id;
  const id = await ac();
  const kisiler = [ada, bora, cem, deniz, sentetik];
  const yolla = (ek = {}, c = cerez) => posta.POST(istek({ id, konu: "Yeni yıl indirimi", metin: "Ocakta görüşelim.", kisiler, ...ek }, { cerez: c }));
  const satirlar = () => sorgu("select customer_id as k, mail_status as d from campaign_emails where campaign_id = $1 order by 1", [id]);

  assert.equal((await posta.POST(istek({ id }))).status, 401);
  assert.equal((await yolla({}, await rolGir("vardiya"))).status, 403);
  assert.equal((await yolla()).status, 409); // posta ayarı yok
  assert.deepEqual((await (await yolla({ konu: " ", metin: "", kisiler: [] })).json()).alanlar, ["konu", "metin", "kisiler"]);

  const eskiFetch = globalThis.fetch, giden = [];
  let bozuk = () => true;
  globalThis.fetch = async (_, s) => { const g = JSON.parse(s.body); giden.push(g); return new Response("{}", { status: bozuk(g.to[0]) ? 500 : 200 }); };
  Object.assign(process.env, { RESEND_API_KEY: "re_test", MAIL_FROM: "BASE <destek@base.test>", MAIL_TO: "kutu@ornek.com" });
  try {
    assert.equal((await yolla({ id: await ac({ kanal: "sms" }) })).status, 409);
    assert.equal((await yolla({ id: await ac({ bas: gunSonra(-9), bit: gunSonra(-1) }) })).status, 409);
    assert.equal((await yolla({ id: "YOK" })).status, 404);
    assert.equal(giden.length, 0);

    assert.equal((await yolla()).status, 502); // hiçbiri gitmedi
    assert.deepEqual((await satirlar()).map((x) => x.d), ["hata", "hata"]);
    bozuk = (kime) => kime === "bora@posta.com";
    assert.deepEqual(await (await yolla()).json(), { gonderilen: 1, hatali: 1, kalan: 0 });
    bozuk = () => false;
    giden.length = 0;
    // Aynı anda iki basış: Bora tek e-posta alır, Ada bir daha almaz
    const iki = await Promise.all([yolla(), yolla()]);
    assert.ok(iki.some((y) => y.status === 200));
    assert.deepEqual(giden.map((g) => g.to[0]), ["bora@posta.com"]);
    assert.equal((await yolla()).status, 409);
    assert.deepEqual(new Set((await satirlar()).map((x) => `${x.k} ${x.d}`)), new Set([`${ada} gönderildi`, `${bora} gönderildi`]));
    assert.equal((await kampanyaUcu.PATCH(istek({ id, ad: "Başka", kanal: "sms", hedef: "", bas: gunSonra(0), bit: gunSonra(5), butce: 0 }, { yontem: "PATCH", cerez }))).status, 409);

    const g = giden[0];
    const url = /Listeden çık: (\S+)/.exec(g.text)[1];
    assert.ok(g.text.startsWith("Merhaba Bora,\n\nOcakta görüşelim.\n\nBASE ekibi"));
    assert.deepEqual([g.subject, g.reply_to, g.headers["List-Unsubscribe"]], ["Yeni yıl indirimi", "kutu@ornek.com", `<${url}>`]);
    assert.match(url, /^http:\/\/localhost\/api\/unsubscribe\?kod=[\w-]{32}$/);
    const izin = async () => (await sorgu("select permission_status as d from consents where customer_id = $1", [bora]))[0].d;
    assert.equal((await cik.GET(new Request(url))).status, 200);
    assert.equal(await izin(), "izinli"); // bağlantıyı açmak yetmez
    assert.equal((await cik.POST(new Request(url.slice(0, -1) + (url.endsWith("A") ? "B" : "A"), { method: "POST" }))).status, 404);
    assert.equal((await cik.POST(new Request(url, { method: "POST" }))).status, 200);
    assert.equal(await izin(), "izinsiz");
    giden.length = 0;
    assert.equal((await yolla({ id: await ac() })).status, 200);
    assert.deepEqual(giden.map((x) => x.to[0]), ["ada@posta.com"]);
  } finally {
    globalThis.fetch = eskiFetch;
    Object.assign(process.env, { RESEND_API_KEY: "", MAIL_FROM: "", MAIL_TO: "" });
  }
  const v = await hepsi(cerez);
  assert.ok(v.campaignEmails.length === 3 && v.campaignEmails.every((e) => !("UnsubscribeHash" in e)));
  assert.equal((await hepsi(await rolGir("vardiya"))).campaignEmails.length, 0);
  // Supabase'deki üye listesi: izinli ve aktif gerçek kişiler; listeden çıkan, arşivdeki ve sentetik kişi yok
  const { semayiGuncelle } = await import("../../database/kur.js");
  await (await import("../lib/db.js")).db().then((b) => b.islem(semayiGuncelle));
  const uyeler = await sorgu("select e_posta, aldigi_kampanya as n from kampanya_uyeleri where e_posta like '%@posta.com'", []);
  assert.deepEqual(uyeler.map((x) => ({ ...x })), [{ e_posta: "ada@posta.com", n: 2 }]);
  await sorgu("delete from campaigns where campaign_id like 'KC%'", []);
});

test("rol yalnız yetkili olduğu veriyi alır, para alanları gizlenir", async () => {
  const sahip = await hepsi();
  const vardiya = await hepsi(await rolGir("vardiya"));
  const pazarlama = await hepsi(await rolGir("pazarlama"));
  assert.ok(sahip.campaigns.length > 0 && sahip.bookingItems.some((x) => x.UnitPriceAtSale > 0));
  assert.deepEqual([vardiya.campaigns.length, vardiya.memberships.length], [0, 0]);
  assert.ok(vardiya.messages.length > 0 && vardiya.bookingItems.length === sahip.bookingItems.length);
  assert.ok(vardiya.bookingItems.every((x) => x.UnitPriceAtSale === 0 && x.DiscountAmount === 0));
  assert.deepEqual([pazarlama.messages.length, pazarlama.tickets.length, pazarlama.contacts.length], [0, 0, 0]);
  assert.ok(pazarlama.campaigns.every((x, i) => x.Budget === sahip.campaigns[i].Budget));
});

test("rol yetkisi olmayan işlemi yapamaz", async () => {
  const pazarlama = await rolGir("pazarlama");
  const vardiya = await rolGir("vardiya");
  const rezUcu = await import("../api/crm/bookings.js");
  assert.equal((await rezUcu.PATCH(istek({ id: "B00001", durum: "iptal" }, { yontem: "PATCH", cerez: pazarlama }))).status, 403);
  assert.equal((await mesajUcu.PATCH(istek({ id: "SM00001", durum: "çözüldü" }, { yontem: "PATCH", cerez: pazarlama }))).status, 403);
  assert.equal((await odul.POST(istek({ musteri: "C0001", icecek: "SV10" }, { cerez: pazarlama }))).status, 403);
  // Vardiya yöneticisi içecek verebilir: yetki geçer, hak yoksa 409 ya da 400 döner, 403 dönmez
  assert.notEqual((await odul.POST(istek({ musteri: "C0001", icecek: "SV10" }, { cerez: vardiya }))).status, 403);
});

test("GIRIS_KAPALI yalnız geliştirmede girişi atlar, yayında yok sayılır", async () => {
  process.env.GIRIS_KAPALI = "1";
  try {
    assert.equal((await veriUcu.GET(istek(null, { yontem: "GET" }))).status, 200);
    // Geliştirmede rol başlıkla seçilir (sunum için); başlık yoksa işletme sahibi
    assert.deepEqual(await (await oturum.GET(istek(null, { yontem: "GET", rol: "vardiya" }))).json(), { acik: true, rol: "vardiya", gelistirme: true });
    assert.equal((await oturum.GET(istek(null, { yontem: "GET", rol: "barista" })).then((y) => y.json())).rol, "sahip");
    assert.equal((await oturum.GET(istek(null, { yontem: "GET" })).then((y) => y.json())).rol, "sahip");
    assert.equal((await odul.POST(istek({ musteri: "C0001", icecek: "SV10" }, { rol: "pazarlama" }))).status, 403);
    process.env.VERCEL = "1";
    assert.equal((await veriUcu.GET(istek(null, { yontem: "GET", rol: "sahip" }))).status, 401);
    assert.equal((await veriUcu.GET(istek(null, { yontem: "GET" }))).status, 401);
  } finally {
    delete process.env.GIRIS_KAPALI;
    delete process.env.VERCEL;
  }
});

test("durum yalnız izinli sırada ve doğru zamanda değişir", async () => {
  const { kod } = await (await rez.POST(istek(oda({ tarih: gunSonra(20), email: "durum@ornek.com" })))).json();
  const [{ booking_id: id, start_at }] = await sorgu("select booking_id, start_at from bookings join site_bookings using (booking_id) where code = $1", [kod]);
  const yap = (durum, simdi) => crm.durumDegistir(istek({ id, durum }), simdi);
  const bas = +new Date(start_at);
  await assert.rejects(yap("tamamlandı"), beklenenHata("gecis"));
  await yap("onaylandı");
  await assert.rejects(yap("check-in"), beklenenHata("erken"));
  await assert.rejects(yap("no-show"), beklenenHata("erken"));
  await yap("check-in", bas - 1000);
  await assert.rejects(yap("iptal", bas - 1000), beklenenHata("gecis"));
  await yap("tamamlandı", bas + 1000);
});

test("yıldız: gelinen her çalışma saati sayılır, gelinmeyen sayılmaz; 5 yıldız bir kez içecek verir", async () => {
  const email = "yildiz@ornek.com";
  const ekle = async (gun, ek) => {
    const { kod } = await (await rez.POST(istek(oda({ tarih: gunSonra(gun), email, ...ek })))).json();
    const [{ booking_id: id, start_at }] = await sorgu("select booking_id, start_at from bookings join site_bookings using (booking_id) where code = $1", [kod]);
    return { id, bas: +new Date(start_at) };
  };
  const gel = async ({ id, bas }) => { await crm.durumDegistir(istek({ id, durum: "onaylandı" })); await crm.durumDegistir(istek({ id, durum: "check-in" }), bas); };
  const a = await ekle(30, { saat: 2 });
  const b = await ekle(31, { alan: "kabin", dilim: "ozel", baslangic: 14, saat: 3, kisi: 1 });
  await ekle(32, { saat: 4 });
  const [{ customer_id: musteri }] = await sorgu("select customer_id from contacts where email = $1", [email]);
  const cerez = await gir();
  const ver = (icecek = "SV11") => odul.POST(istek({ musteri, icecek }, { cerez }));
  await gel(a);
  assert.equal((await ver()).status, 409);
  await gel(b);
  assert.equal((await ver("SV14")).status, 400);
  assert.deepEqual((await Promise.all([ver(), ver()])).map((x) => x.status).sort(), [200, 409]);
  assert.equal((await ver()).status, 409);
});

test("CRM kayıt listeleri CRM'deki tiplerle aynı", async () => {
  const k = await import("../lib/kayit.js");
  const t = await import("../../crm/src/domain/tipler.ts");
  const p = await import("../../crm/src/domain/pano.ts");
  for (const ad of ["MUSTERI_TIPLERI", "EDINIM_KANALLARI", "ETKILESIM_KANALLARI", "ETKILESIM_TURLERI", "ILETISIM_KANALLARI"]) assert.deepEqual(k[ad], [...t[ad]], ad);
  assert.deepEqual(k.RFM_SEGMENTLERI, [...p.RFM_SEGMENTLERI]);
});

test("CRM'den müşteri eklenir, düzenlenir, not yazılır ve yeniden okununca durur", async () => {
  const musteri = await import("../api/crm/customers.js");
  const notlar = await import("../api/crm/notes.js");
  const cerez = await rolGir("vardiya");
  const yeni = { ad: "Telefonla Gelen", tip: "freelancer", kanal: "tavsiye", email: "Tel@Ornek.com", telefon: "0500 111 22 33", kvkk: true };
  assert.equal((await musteri.POST(istek(yeni))).status, 401);
  const eksik = await musteri.POST(istek({ ...yeni, ad: " ", kvkk: false }, { cerez }));
  assert.deepEqual([eksik.status, (await eksik.json()).alanlar], [400, ["ad"]]);
  assert.deepEqual((await (await musteri.POST(istek({ ...yeni, kvkk: false }, { cerez }))).json()).alanlar, ["kvkk"]);
  const y = await musteri.POST(istek(yeni, { cerez }));
  const { id } = await y.json();
  assert.equal(y.status, 200);
  assert.equal((await musteri.POST(istek(yeni, { cerez }))).status, 409);
  const duzen = (g) => musteri.PATCH(istek({ id, ...yeni, durum: "aktif", ...g }, { yontem: "PATCH", cerez }));
  assert.equal((await duzen({ ad: "Yeni Ad", durum: "arşiv", email: "yeni@ornek.com" })).status, 200);
  assert.equal((await duzen({ email: "", telefon: "" })).status, 400);
  assert.equal((await musteri.PATCH(istek({ id: "C0001", ad: "Müşteri 0001", tip: "öğrenci", kanal: "site", durum: "aktif", email: "a@b.com", telefon: "05001112233", kvkk: true }, { yontem: "PATCH", cerez }))).status, 409);
  assert.equal((await notlar.POST(istek({ musteri: id, kanal: "telefon", tur: "not", not: "Sessiz masa\nistiyor" }, { cerez }))).status, 200);
  assert.equal((await notlar.POST(istek({ musteri: "YOK", kanal: "telefon", tur: "not", not: "Deneme" }, { cerez }))).status, 404);
  assert.equal((await notlar.POST(istek({ musteri: id, kanal: "telefon", tur: "not", not: " " }, { cerez }))).status, 400);
  const v = await hepsi();
  const c = v.customers.find((x) => x.CustomerID === id);
  assert.deepEqual([c.DisplayName, c.Status, c.IsSynthetic, v.contacts.find((x) => x.CustomerID === id).Email], ["Yeni Ad", "arşiv", false, "yeni@ornek.com"]);
  assert.equal(v.interactions.find((x) => x.CustomerID === id).Notes, "Sessiz masa\nistiyor");
});

test("kampanya bir segmente oluşturulur; yalnız sonuçsuz kampanya değişir; talep atanır ve çözülür", async () => {
  const kampanya = await import("../api/crm/campaigns.js");
  const talep = await import("../api/crm/tickets.js");
  const cerez = await rolGir("pazarlama");
  const k = { ad: "Geri dön", kanal: "e-posta", hedef: "Risk altında", bas: "2027-01-05", bit: "2027-01-20", butce: 150000 };
  assert.equal((await kampanya.POST(istek(k, { cerez: await rolGir("vardiya") }))).status, 403);
  assert.deepEqual((await (await kampanya.POST(istek({ ...k, bit: "2027-01-01" }, { cerez }))).json()).alanlar, ["bit"]);
  assert.deepEqual((await (await kampanya.POST(istek({ ...k, hedef: "uydurma", butce: -1 }, { cerez }))).json()).alanlar, ["hedef", "butce"]);
  const { id } = await (await kampanya.POST(istek(k, { cerez }))).json();
  assert.equal((await kampanya.PATCH(istek({ ...k, id, hedef: "" }, { yontem: "PATCH", cerez }))).status, 200);
  assert.equal((await kampanya.PATCH(istek({ ...k, id: "K1" }, { yontem: "PATCH", cerez }))).status, 409);
  const acik = veri.tickets.find((t) => ["açık", "işlemde"].includes(t.Status)).TicketID;
  const yaz = async (durum, c) => (await talep.PATCH(istek({ id: acik, durum, sorumlu: "Ece" }, { yontem: "PATCH", cerez: c ?? await gir() }))).status;
  assert.equal(await yaz("çözüldü", cerez), 403);
  assert.equal(await yaz("çözüldü"), 200);
  let v = await hepsi();
  let t = v.tickets.find((x) => x.TicketID === acik);
  assert.deepEqual([t.Status, t.AssignedTo, t.ResolvedAt !== null], ["çözüldü", "Ece", true]);
  assert.equal(await yaz("işlemde"), 200);
  v = await hepsi();
  t = v.tickets.find((x) => x.TicketID === acik);
  assert.equal(t.ResolvedAt, null);
  assert.deepEqual(v.campaigns.find((x) => x.CampaignID === id), { CampaignID: id, CampaignName: "Geri dön", Channel: "e-posta", TargetSegment: null, StartDate: "2027-01-05", EndDate: "2027-01-20", Budget: 150000 });
});

test("sentetik yenileme siteden gelenleri korur, sentetikleri baştan yükler", async () => {
  const { sentetikYenile } = await import("../../database/kur.js");
  const once = await hepsi();
  const site = (v) => v.bookings.filter((b) => !b.BookingID.startsWith("B0") && !/^B\d{5}$/.test(b.BookingID)).map((b) => b.BookingID).sort();
  await sentetikYenile(akisaBol(uret(1).veri, BOLUM_ANI).simdiki);
  const sonra = await hepsi();
  assert.deepEqual(site(sonra), site(once));
  assert.equal(sonra.messages.length, once.messages.length);
  assert.equal(sonra.siteBookings.length, once.siteBookings.length);
  const elle = (v) => [v.customers.filter((c) => c.CustomerID.startsWith("MC")).length, v.campaigns.filter((c) => c.CampaignID.startsWith("KC")).length, v.interactions.filter((x) => x.CustomerID.startsWith("MC")).length];
  assert.deepEqual([elle(once), elle(sonra)], [[1, 1, 1], [1, 1, 1]]);
  const yeni = akisaBol(uret(1).veri, BOLUM_ANI).simdiki;
  assert.equal(sonra.customers.filter((c) => c.IsSynthetic).length, yeni.customers.length);
  assert.deepEqual(sonra.spaces, yeni.spaces);
  assert.equal(sonra.bookings.length - site(sonra).length, yeni.bookings.length);
});

test("canlı özet giriş ister ve siteden yeni rezervasyon gelince değişir", async () => {
  const canli = await import("../api/crm/live.js");
  assert.equal((await canli.GET(istek(null, { yontem: "GET" }))).status, 401);
  const cerez = await gir();
  const oku = async () => (await (await canli.GET(istek(null, { yontem: "GET", cerez }))).json()).imza;
  const once = await oku();
  assert.equal(await oku(), once);
  assert.equal((await rez.POST(istek(oda({ tarih: gunSonra(40), email: "canli@ornek.com" })))).status, 201);
  assert.notEqual(await oku(), once);
});

test("Rezervasyonum: kod ve e-posta birlikte doğruysa kayıt gelir, kişisel bilgi dönmez", async () => {
  const { POST } = await import("../api/my-booking.js");
  const email = "rezum@ornek.com";
  const yeni = await (await rez.POST(istek(oda({ tarih: gunSonra(45), kisi: 2, email })))).json();
  assert.equal(yeni.alan, "oda2");
  const y = await POST(istek({ kod: yeni.kod.toLowerCase().replace("base-", " "), email: " REZUM@ornek.com" }));
  assert.equal(y.status, 200);
  const s = await y.json();
  assert.deepEqual([s.kod, s.alan, s.baslangic, s.bitis, s.kisi, s.durum, s.iptalEdilebilir], [yeni.kod, "oda2", yeni.baslangic, yeni.bitis, 2, "beklemede", true]);
  assert.deepEqual(s.yildiz, { toplam: 0, sayac: 0, gerek: 5, hak: 0 });
  assert.ok(!JSON.stringify(s).includes("@") && !JSON.stringify(s).includes("Deneme"));
  // Yanlış e-posta ile yanlış kod aynı yanıtı verir
  const a = await POST(istek({ kod: yeni.kod, email: "baska@ornek.com" }));
  const b = await POST(istek({ kod: "BASE-ZZZZZZ", email }));
  assert.deepEqual([a.status, b.status], [404, 404]);
  assert.deepEqual(await a.json(), await b.json());
  assert.deepEqual((await (await POST(istek({ kod: "x", email: "y" }))).json()).alanlar, ["kod", "email"]);
});
test("Rezervasyonum iptali yeri boşaltır, ikinci kez ve saati geçince olmaz", async () => {
  const { PATCH } = await import("../api/my-booking.js");
  const { rezervasyonumIptal } = await import("../lib/rezervasyonum.js");
  const tarih = gunSonra(46);
  const yap = (email) => rez.POST(istek(oda({ tarih, kisi: 12, email })));
  const { kod, baslangic } = await (await yap("ilk@ornek.com")).json();
  assert.equal((await yap("sonra@ornek.com")).status, 409);
  assert.equal((await PATCH(istek({ kod, email: "sonra@ornek.com" }))).status, 404);
  await assert.rejects(rezervasyonumIptal(istek({ kod, email: "ilk@ornek.com" }), Date.parse(baslangic)), beklenenHata("iptal-olmaz"));
  const y = await PATCH(istek({ kod, email: "ilk@ornek.com" }));
  assert.equal(y.status, 200);
  assert.deepEqual([(await y.json()).durum], ["iptal"]);
  assert.equal((await PATCH(istek({ kod, email: "ilk@ornek.com" }))).status, 409);
  assert.equal((await yap("sonra@ornek.com")).status, 201);
});
test("Rezervasyonum denemeleri sınırlıdır", async () => {
  const { POST } = await import("../api/my-booking.js");
  const dene = () => POST(istek({ kod: "BASE-ZZZZZZ", email: "x@ornek.com" }));
  for (let i = 0; i < 10; i++) assert.equal((await dene()).status, 404);
  assert.equal((await dene()).status, 429);
});

/** Gemini yerine geçer: sıradaki yanıtı verir, gönderilen isteği saklar. Ağa çıkılmaz. */
async function sahteGemini(yanitlar, is) {
  const gercek = globalThis.fetch;
  const giden = [];
  process.env.GEMINI_API_KEY = "test-anahtari";
  globalThis.fetch = async (adres, ayar) => {
    giden.push({ adres, basliklar: ayar.headers, govde: JSON.parse(ayar.body) });
    const y = yanitlar.shift();
    if (y instanceof Error) throw y;
    if (typeof y === "number") return Response.json({ error: { code: "rate_limit_exceeded", message: "x" } }, { status: y });
    return Response.json({ status: "completed", steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text: JSON.stringify(y) }] }] });
  };
  try { return await is(giden); } finally { globalThis.fetch = gercek; delete process.env.GEMINI_API_KEY; }
}
const asistanSor = async (metin, ek = {}) => {
  const { POST } = await import("../api/assistant.js");
  return POST(istek({ dil: "tr", mesajlar: [{ kim: "musteri", metin }], ...ek }));
};

test("asistan: bilgi dosyası, güncel fiyat ve takvim modele gider; kişisel bilgi ve anahtar gövdede yoktur", () =>
  sahteGemini([{ cevap: "7/24 açığız.", niyet: "bilgi" }], async (giden) => {
    const y = await asistanSor("Saat kaçta açıksınız? ben ayse@ornek.com, 0532 111 22 33, kodum BASE-AB2CDE, 2026-12-20 14.00 olur mu");
    assert.deepEqual(await y.json(), { cevap: "7/24 açığız.", secenekler: [], iletisim: false });
    const { govde: g, basliklar } = giden[0];
    assert.equal(basliklar["x-goog-api-key"], "test-anahtari");
    assert.equal(g.store, false);
    assert.ok(g.system_instruction.includes("PODS kabin: 60 TL / saat") && g.system_instruction.includes(`${gunSonra(1)} `) && g.system_instruction.includes("100 kişilik sessiz"));
    assert.ok(!g.system_instruction.includes("{{"));
    const giris = JSON.stringify(g);
    for (const gizli of ["ayse@", "0532", "111 22", "AB2CDE", "test-anahtari"]) assert.ok(!giris.includes(gizli), gizli);
    assert.ok(giris.includes("2026-12-20 14.00"));
  }));
test("asistan bilmediğini uydurmaz: sabit metin ve iletişim bağlantısı döner", () =>
  sahteGemini([{ cevap: "Otopark 50 araçlık.", niyet: "bilinmiyor" }], async () => {
    const s = await (await asistanSor("Otopark var mı?")).json();
    assert.ok(s.cevap.startsWith("Bunu bilmiyorum") && !s.cevap.includes("50"));
    assert.equal(s.iletisim, true);
  }));
test("asistan İletişim sayfasına yönlendirince bağlantı da döner", () =>
  sahteGemini([{ cevap: "Kalabalık gruplar İletişim sayfasından yazmalı.", niyet: "bilgi" }], async () => {
    assert.equal((await (await asistanSor("30 kişiyiz")).json()).iletisim, true);
  }));
test("asistan önerisi: yer, saat ve fiyat veritabanından gelir, uydurulan numara atılır, seçenek rezervasyona dönüşür", () =>
  sahteGemini(
    [{ cevap: "-", niyet: "oneri", kisi: 4, tarih: gunSonra(50), baslangic: 14, saat: 3, tercih: "ekip" }, { aciklama: "Ekibine uygun oda var.", secenekler: [{ no: 99, neden: "yok" }, { no: 1, neden: "Dört kişi rahat çalışır." }] }],
    async (giden) => {
      const s = await (await asistanSor("Yarın 4 kişi 3 saat toplantı")).json();
      assert.equal(giden.length, 2);
      assert.equal(s.secenekler.length, 1);
      const [o] = s.secenekler;
      assert.deepEqual([o.yer, o.alan, o.kisi, o.baslangic, o.saat, o.fiyat, o.neden], ["oda4", "oda", 4, 14, 3, 600, "Dört kişi rahat çalışır."]);
      const kayit = await rez.POST(istek({ alan: o.alan, tarih: o.tarih, kisi: o.kisi, baslangic: o.baslangic, saat: o.saat, tip: "ekip", ad: "Asistan Deneme", email: "asistan@ornek.com", telefon: "0500 000 00 00", kvkk: true }));
      assert.equal(kayit.status, 201);
      assert.equal((await kayit.json()).alan, "oda4");
    },
  ));
test("asistan önerisi: istenen saat doluysa yakın boş saatler; model cevap vermezse kartlar yine gelir", async () => {
  const tarih = gunSonra(51);
  assert.equal((await rez.POST(istek(oda({ tarih, kisi: 12, baslangic: 14, saat: 1, email: "dolu12@ornek.com" })))).status, 201);
  await sahteGemini([{ cevap: "-", niyet: "oneri", kisi: 12, tarih, baslangic: 14, saat: 1 }, 429], async () => {
    const s = await (await asistanSor("12 kişi saat 14")).json();
    assert.deepEqual(s.secenekler.map((x) => x.baslangic), [15, 13, 16]);
  });
});
test("asistan önerisi: eksik bilgi, kalabalık grup, geçmiş ve uzak gün", async () => {
  const dene = async (v) => sahteGemini([{ cevap: "-", niyet: "oneri", ...v }], async () => (await asistanSor("yer bul")).json());
  assert.ok((await dene({ kisi: 3 })).cevap.includes("hangi gün"));
  for (const niyet of ["oneri", "bilinmiyor", "bilgi"]) assert.ok((await dene({ kisi: 30, niyet })).cevap.includes("en çok 12 kişilik"));
  assert.ok((await dene({ kisi: 3, tarih: gunSonra(-2) })).cevap.includes("geçmiş"));
  assert.ok((await dene({ kisi: 3, tarih: gunSonra(90) })).cevap.includes("60 gün"));
});
test("asistan: Google'ın geçici 5xx hatasında bir kez yeniden dener, ikincide meşgul der", async () => {
  await sahteGemini([503, { cevap: "Açığız.", niyet: "bilgi" }], async (giden) => {
    assert.equal((await (await asistanSor("selam")).json()).cevap, "Açığız.");
    assert.equal(giden.length, 2);
  });
  await sahteGemini([503, 503, { cevap: "x", niyet: "bilgi" }], async (giden) => {
    assert.equal((await asistanSor("selam")).status, 503);
    assert.equal(giden.length, 2);
  });
});
test("asistan: anahtar yoksa kapalı, Gemini hata verirse meşgul; bozuk ve çok istek reddedilir", async () => {
  assert.equal((await (await asistanSor("selam")).json()).kod, "asistan-kapali");
  for (const y of [429, 401, new TypeError("ağ"), "düz metin"]) await sahteGemini([y], async () => { const c = await asistanSor("selam"); assert.deepEqual([c.status, (await c.json()).kod], [503, "asistan-mesgul"]); });
  assert.equal((await asistanSor("x", { mesajlar: [{ kim: "asistan", metin: "ben" }] })).status, 400);
  assert.equal((await asistanSor("x", { mesajlar: [{ kim: "sistem", metin: "ben" }] })).status, 400);
  await sorgu("delete from request_log", []);
  await sahteGemini(Array.from({ length: 20 }, () => ({ cevap: "a", niyet: "bilgi" })), async () => {
    for (let i = 0; i < 20; i++) assert.equal((await asistanSor("selam")).status, 200);
    assert.equal((await asistanSor("selam")).status, 429);
  });
});

const OZET = "Seçili dönem: 1 Kasım 2026 – 30 Kasım 2026. Gelir: 182.450 TL, önceki dönem 170.000 TL (↑ %7,3). En dolu saat 18.00 (%41,6). Yarın akşam 63 kişi, 4 personel.";
const yoneticiSor = async (ek = {}, rol = "sahip") => {
  const { POST } = await import("../api/crm/assistant.js");
  return POST(istek({ tur: "soru", ozet: OZET, mesajlar: [{ kim: "musteri", metin: "Gelir nasıl?" }], ...ek }, { cerez: rol === null ? undefined : rol === "sahip" ? await gir() : await rolGir(rol) }));
};
test("yönetici asistanı: giriş ister; özet ve rol modele gider, sayılar özetle karşılaştırılır", async () => {
  await sorgu("delete from request_log", []);
  assert.equal((await yoneticiSor({}, null)).status, 401);
  assert.equal((await yoneticiSor({ ozet: "kısa" })).status, 400);
  await sahteGemini(
    [
      { cevap: "Gelir 182.450 TL, %7,3 arttı. 3 öneri var.", niyet: "bilgi", ekran: "genel-bakis" },
      { cevap: "Gelir 190.000 TL oldu, akşam 18.00'de %42 dolu.", niyet: "bilgi", ekran: "kasa" },
      { cevap: "Ayşe 5 kez geldi.", niyet: "bilinmiyor" },
    ],
    async (giden) => {
      assert.deepEqual(await (await yoneticiSor()).json(), { cevap: "Gelir 182.450 TL, %7,3 arttı. 3 öneri var.", ekran: "genel-bakis", taslak: "", kaynaksiz: [] });
      assert.ok(giden[0].govde.system_instruction.includes("182.450 TL") && giden[0].govde.system_instruction.includes("işletme sahibi") && !giden[0].govde.system_instruction.includes("{{"));
      const s = await (await yoneticiSor({}, "vardiya")).json();
      assert.deepEqual([s.kaynaksiz, s.ekran], [["190.000"], null]);
      assert.ok(giden[1].govde.system_instruction.includes("vardiya yöneticisi"));
      assert.ok(!(await (await yoneticiSor()).json()).cevap.includes("Ayşe"));
    },
  );
});
test("yönetici asistanı raporu: en çok 3 öneri, bilinmeyen ekran atılır, kaynaksız sayı bildirilir", () =>
  sahteGemini([{ ozet: "Gelir 182.450 TL.", iyi: ["%7,3 artış"], dikkat: ["Bütçe 5.000 TL"], oneriler: Array.from({ length: 5 }, (_, i) => ({ is: `İş ${i}`, neden: "63 kişi", ekran: i ? "tahmin" : "yok" })) }], async () => {
    const s = await (await yoneticiSor({ tur: "rapor", mesajlar: undefined })).json();
    assert.deepEqual([s.oneriler.length, s.oneriler[0].ekran, s.oneriler[1].ekran, s.kaynaksiz], [3, null, "tahmin", ["5.000"]]);
  }));

test("yönetici asistanı başka dönem sorusunda dönemi ister, özet gelince bir daha istemez", () =>
  sahteGemini(
    [
      { cevap: "-", niyet: "donem", bas: "2026-11-29", bit: "2026-11-29" },
      { cevap: "Dün gelir 182.450 TL.", niyet: "bilgi" },
      { cevap: "-", niyet: "donem", bas: "dün" },
      { cevap: "-", niyet: "rol-kapali" },
      { cevap: "-", niyet: "bilinmiyor" },
    ],
    async (giden) => {
      const dun = { mesajlar: [{ kim: "musteri", metin: "Dün nasıldı?" }] };
      assert.deepEqual(await (await yoneticiSor(dun)).json(), { donem: { bas: "2026-11-29", bit: "2026-11-29" } });
      assert.equal((await (await yoneticiSor({ ...dun, donemBelli: true })).json()).cevap, "Dün gelir 182.450 TL.");
      const niyetler = giden.map((x) => x.govde.response_format.schema.properties.niyet.enum.includes("donem"));
      assert.deepEqual(niyetler, [true, false]);
      assert.equal((await (await yoneticiSor(dun)).json()).oneri, true);
      const r = await (await yoneticiSor({}, "vardiya")).json();
      assert.ok(r.cevap.includes("rolüne kapalı") && r.oneri);
      assert.ok(giden[3].govde.system_instruction.includes("Kapalı konular: gelir"));
      const k = await (await yoneticiSor({ mesajlar: [{ kim: "musteri", metin: "Dün ne kadar gelir oldu?" }] }, "vardiya")).json();
      assert.ok(k.cevap.includes("rolüne kapalı"));
    },
  ));

test("sentetik akış: gün ilerleyince kayıtlar kendiliğinden düşer, elle değiştirilen ve siteden gelen korunur", async () => {
  const { sentetikYenile } = await import("../../database/kur.js");
  const { akisiIsle } = await import("../lib/akis.js");
  await sentetikYenile(veri, akis);
  assert.equal(await akisiIsle(Date.parse(BOLUM_ANI)), 0);
  // Onaylı bir sentetik rezervasyonu elle iptal et; sıradaki "check-in" onu geri açmamalı
  const ilk = akis.find((o) => o.Tablo === "bookings" && o.Onceki === "onaylandı" && o.Satir.Status === "check-in" && veri.bookings.some((b) => b.BookingID === o.Kimlik && b.Status === "onaylandı"));
  await sorgu("update bookings set status = 'iptal', cancelled_at = $2 where booking_id = $1", [ilk.Kimlik, BOLUM_ANI]);
  // Siteden biri, ileride sentetik kaydın düşeceği 12 kişilik odayı aynı saatte tutmuş olsun
  const oda12 = akis.find((o) => o.Tablo === "bookings" && o.Onceki === null && o.Satir.SpaceID === "SP6" && o.Satir.Status !== "iptal");
  await sorgu("insert into customers values ('SX1', 'Deneme', 'ekip', 'site', $1, 'aktif', false)", [BOLUM_ANI]);
  await sorgu("insert into bookings (booking_id, customer_id, space_id, channel, created_at, start_at, end_at, units_reserved, status, refund_amount) values ('SBX1', 'SX1', 'SP6', 'site', $1, $2, $3, 1, 'onaylandı', 0)", [BOLUM_ANI, oda12.Satir.StartAt, oda12.Satir.EndAt]);

  // Kasada elle verilen içecekler: akıştaki örnek ikram kalan hakkı aşmamalı
  const ikramli = akis.find((o) => o.Tablo === "redemptions").Satir.CustomerID;
  await sorgu("insert into reward_redemptions select 'ELLE' || n, $1, 'SV10', $2 from generate_series(1, 500) n", [ikramli, BOLUM_ANI]);

  // hepsi() akışı gerçek saate göre de işler; an ondan geride kalırsa fazladan kayıt düşer
  const an = `${new Date(Math.max(Date.parse("2026-12-22T10:00:00+03:00"), Date.now() + 60_000) + 3 * 3_600_000).toISOString().slice(0, 19)}+03:00`;
  assert.ok((await akisiIsle(Date.parse(an))) > 1000);
  assert.equal(await akisiIsle(Date.parse(an)), 0);
  const v = await hepsi();
  const rezv = new Map(v.bookings.map((b) => [b.BookingID, b]));
  assert.equal(rezv.get(ilk.Kimlik).Status, "iptal");
  assert.equal(rezv.has(oda12.Kimlik), false);
  assert.equal(rezv.get("SBX1").Status, "onaylandı");
  // Adım adım ilerleyen veritabanı, doğrudan o anda bölünen veriyle aynı kayıtları taşır
  const beklenen = akisaBol(uret().veri, an).simdiki;
  const farkli = beklenen.bookings.filter((b) => { try { assert.deepEqual(rezv.get(b.BookingID), b); return false; } catch { return true; } }).map((b) => b.BookingID);
  // Önceki testlerde siteden tutulan yerler de sentetik kaydı engeller
  const gercekKisi = new Set(v.customers.filter((c) => !c.IsSynthetic).map((c) => c.CustomerID));
  const gercek = v.bookings.filter((b) => gercekKisi.has(b.CustomerID) && b.SpaceID !== null && b.SpaceID !== "SP2" && b.Status !== "iptal");
  const cakisan = beklenen.bookings.filter((b) => b.Status !== "iptal" && !rezv.has(b.BookingID) && gercek.some((g) => g.SpaceID === b.SpaceID && g.StartAt < b.EndAt && g.EndAt > b.StartAt)).map((b) => b.BookingID);
  assert.deepEqual(farkli.sort(), [...new Set([ilk.Kimlik, oda12.Kimlik, ...cakisan])].sort());
  for (const t of ["customers", "memberships", "interactions", "consents"]) {
    const gelen = new Map(v[t].map((r) => [Object.values(r)[0], r]));
    assert.deepEqual(beklenen[t].filter((r) => JSON.stringify(gelen.get(Object.values(r)[0])) !== JSON.stringify(r)).slice(0, 2), [], t);
  }
  const verilen = (l, id) => l.filter((x) => x.CustomerID === id).length;
  assert.equal(verilen(v.redemptions, ikramli), 500 + verilen(veri.redemptions, ikramli));
  const gelenIkram = new Set(v.redemptions.map((x) => x.RedemptionID));
  // Yeri siteden tutulduğu için düşen birkaç ziyaret dışında bütün örnek ikramlar yazılır
  const eksik = beklenen.redemptions.filter((x) => x.CustomerID !== ikramli && !gelenIkram.has(x.RedemptionID));
  assert.ok(beklenen.redemptions.length > veri.redemptions.length && eksik.length <= 5, `${eksik.length} ikram eksik`);
  assert.deepEqual(kurallar.kapasiteSorunlari(v), []);
  assert.ok(v.bookings.some((b) => b.StartAt.startsWith("2026-12-22")));
});

test("demo yalnız sentetik kayıtları görür; gerçek kişiye ait hiçbir iz gitmez", async () => {
  // Siteden rezervasyon, mesaj ve bülten; elle müşteri, kampanya ve sentetik kayda elle yazılmış serbest metin
  const iz = "Gizli Kisi";
  assert.equal((await rez.POST(istek(oda({ ad: iz, email: "gizli.kisi@ornek.com", telefon: "0500 777 66 55", tarih: gunSonra(9) })))).status, 201);
  assert.equal((await iletisim.POST(istek({ ad: iz, email: "gizli.kisi@ornek.com", konu: "Gizli Kisi konusu", mesaj: "Gizli Kisi mesajı buradadır.", kvkk: true }))).status, 201);
  const sahip = await gir();
  const yolla = async (dosya, govde, yontem = "POST") => (await import(`../api/crm/${dosya}.js`))[yontem](istek(govde, { yontem, cerez: sahip }));
  assert.equal((await yolla("customers", { ad: iz, tip: "ekip", kanal: "site" })).status, 200);
  assert.equal((await yolla("campaigns", { ad: iz, kanal: "e-posta", hedef: "", bas: gunSonra(1), bit: gunSonra(5), butce: 0 })).status, 200);
  assert.equal((await yolla("notes", { musteri: "C0001", kanal: "telefon", tur: "not", not: `${iz} aradı` })).status, 200);
  const [c2] = await sorgu("select display_name as ad, customer_type as tip, acquisition_channel as kanal, status as durum from customers where customer_id = 'C0002'", []);
  const [t] = await sorgu("select ticket_id as id, status, assigned_to, resolved_at from tickets order by ticket_id limit 1", []);
  await sorgu("update customers set display_name = $1 where customer_id = 'C0002'", [iz]);
  await sorgu("update tickets set assigned_to = $1 where ticket_id = $2", [iz, t.id]);
  try {
    const tam = await hepsi(sahip);
    const v = await hepsi(await rolGir("demo"));
    // Metin çok uzun: hata çıktısını doldurmasın diye yalnız bulunan parçalar karşılaştırılır
    const izler = (x) => JSON.stringify(x).match(/gizli.kisi|[^"]*@[^"]*|0500 \d{3}/gi) ?? [];
    assert.ok(izler(tam).length > 5);
    assert.deepEqual(izler(v), []);
    for (const ad of ["contacts", "siteBookings", "messages", "replies", "campaignEmails"]) assert.deepEqual(v[ad], [], ad);
    assert.ok(v.customers.length > 100 && v.customers.every((c) => c.IsSynthetic));
    const kisi = new Set(v.customers.map((c) => c.CustomerID)), rezervasyon = new Set(v.bookings.map((b) => b.BookingID)), kalem = new Set(v.bookingItems.map((k) => k.BookingItemID));
    for (const ad of ["bookings", "memberships", "interactions", "tickets", "campaignEvents", "consents", "redemptions"]) assert.ok(v[ad].length > 0 && v[ad].every((x) => kisi.has(x.CustomerID)), ad);
    assert.ok(v.bookingItems.length > 0 && v.bookingItems.every((x) => rezervasyon.has(x.BookingID)));
    assert.ok(v.itemMilks.every((x) => kalem.has(x.BookingItemID)));
    // Sentetik verinin tamamı görünür: süzgeç fazla kayıt elemez
    assert.equal(v.customers.length, tam.customers.filter((c) => c.IsSynthetic).length);
    assert.equal(v.campaigns.length, tam.campaigns.filter((k) => !k.CampaignID.startsWith("KC")).length);
    assert.equal(v.tickets.length, tam.tickets.length);
  } finally {
    await sorgu("update customers set display_name = $1 where customer_id = 'C0002'", [c2.ad]);
    await sorgu("update tickets set assigned_to = $1 where ticket_id = $2", [t.assigned_to, t.id]);
  }
});

test("demo hiçbir kaydı değiştiremez ve e-posta gönderemez: bütün yazma uçları 403", async () => {
  const { readdirSync } = await import("node:fs");
  const cerez = await rolGir("demo");
  let denenen = 0;
  for (const dosya of readdirSync(new URL("../api/crm/", import.meta.url))) {
    const uc = await import(`../api/crm/${dosya}`);
    for (const yontem of Object.keys(uc).filter((y) => y !== "GET")) {
      if (dosya === "assistant.js") continue; // Yalnız soru yanıtlar, kayıt değiştirmez
      const y = await uc[yontem](istek({}, { yontem, cerez }));
      assert.equal(y.status, 403, `${yontem} ${dosya}`);
      denenen++;
    }
  }
  assert.ok(denenen >= 11, String(denenen));
  const { GET } = await import("../api/crm/live.js");
  assert.deepEqual(await (await GET(istek(null, { yontem: "GET", cerez }))).json(), { imza: "demo" });
});
