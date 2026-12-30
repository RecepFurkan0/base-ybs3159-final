import { BILGI, doldur, kisiselBilgiyiSil, mesajlariOku, metinAl, modeleSor, oku } from "./asistan.js";
import { gun } from "./dogrulama.js";
import { denemeSiniri, govde, IstekHatasi } from "./istek.js";
import { girisGerekli } from "./oturum.js";

/* Yönetici asistanı (Furkan, 2026-12-19). CRM'e giriş yapmış çalışanın sorusunu yanıtlar ya da dönem raporu yazar.
   Sayıları CRM hesaplar ve isimsiz bir özet olarak gönderir (crm/src/domain/asistanOzeti.ts).
   Model yalnız bu özeti ve BASE bilgi dosyasını görür, hiçbir kaydı değiştiremez. Cevaptaki her sayı özetle karşılaştırılır. */

const SORU = oku("prompts/sistem-3-yonetici.md");
const RAPOR = oku("prompts/sistem-4-rapor.md");
const ROL_ADI = { sahip: "işletme sahibi", vardiya: "vardiya yöneticisi", pazarlama: "pazarlama sorumlusu", demo: "işletme sahibi" };
const EN_COK_OZET = 13_000;

const EKRAN = { type: "string", enum: ["genel-bakis", "musteriler", "rezervasyonlar", "kat-plani", "kafe", "tahmin", "pazarlama", "destek", "analitik"] };
const CUMLELER = { type: "array", items: { type: "string" } };
const soruSemasi = (niyetler) => ({
  type: "object",
  properties: { cevap: { type: "string" }, niyet: { type: "string", enum: niyetler }, bas: { type: "string" }, bit: { type: "string" }, ekran: EKRAN, taslak: { type: "string" } },
  required: ["cevap", "niyet"],
});
const NIYETLER = ["bilgi", "bilinmiyor", "kisi", "rol-kapali", "konu-disi"];
/** Rolün CRM'de göremediği konular: asistan "bilmiyorum" yerine bunu söyler */
const KAPALI = { sahip: "yok", demo: "yok", vardiya: "gelir, kampanyalar, müşteri grupları", pazarlama: "destek kayıtları, personel ve doluluk tahmini, onay bekleyen rezervasyonlar" };
/** Model kapalı konuya "bilinmiyor" derse düzeltilir: "CRM bunu kaydetmiyor" yanlış olurdu */
const KAPALI_DESEN = { vardiya: /gelir|ciro|kazan[cç]|kampanya|segment|müşteri grub/iu, pazarlama: /destek|şikayet|personel|vardiya|tahmin|onay bekle/iu };
const DONEM_BELLI = "CRM ÖZETİ, sorulan dönem için hazırlandı: \"Seçili dönem\" sorulan dönemdir. Cevabı o dönemin sayılarıyla ver ve dönemi çalışanın söylediği adla söyle. \"Nasıl geçti\" gibi genel sorulara 3–4 cümleyle cevap ver: 1) gelen müşteri, gelir (özette varsa) ve doluluk, önceki döneme göre değişimiyle; 2) alan geliri özette varsa en çok gelir getiren alan; 3) dönem tek günse \"Son 14 gün\" listesindeki bir hafta önceki aynı gün. Dönem tek günse önceki dönem bir önceki gündür.";
const DONEM_SOR = "Soru seçili dönemden başka bir gün, hafta, ay ya da tarih aralığı hakkındaysa (dün, geçen hafta, mart ayı, 15 Ekim gibi) niyet `donem` olur; `bas` ve `bit` alanlarına tarihi YYYY-AA-GG yaz. Tarihi Dönem sözlüğünden al. CRM o dönemi hesaplayıp soruyu sana yeniden sorar. Önümüzdeki günlerin tahmini, \"hangi gün en iyi\" gibi günleri karşılaştıran sorular ve dönem geçmeyen sorular için `donem` kullanma.";
const RAPOR_SEMASI = {
  type: "object",
  properties: {
    ozet: { type: "string" },
    iyi: CUMLELER,
    dikkat: CUMLELER,
    oneriler: { type: "array", items: { type: "object", properties: { is: { type: "string" }, neden: { type: "string" }, ekran: EKRAN }, required: ["is", "neden", "ekran"] } },
  },
  required: ["ozet", "iyi", "dikkat", "oneriler"],
};

const BILINMIYOR = "CRM bunu kaydetmiyor; kira, maaş ve fatura gibi giderler burada tutulmaz. Uydurmak yerine cevaplayabildiklerimi göstereyim:";
const KISI = "Tek bir müşterinin bilgisi gizlilik için yapay zekaya gönderilmez. Onu Müşteriler ekranında adıyla bulabilirsin. Bana toplamları sorabilirsin:";
const rolKapali = (rol) => `Bu bilgi ${ROL_ADI[rol]} rolüne kapalı, işletme sahibi görebilir. Senin rolünde şunlara cevap verebilirim:`;
const KONU_DISI = "Ben yalnız BASE'in işletmesi hakkında yardımcı olabiliyorum. Gelir, doluluk, müşteri, kampanya ya da personel sorabilirsin.";

/** Metindeki sayılar: "1.234,5" → 1234.5, "18.00" → 18 */
function sayilar(metin) {
  return (metin.match(/\d+(?:[.,]\d+)*/g) ?? []).map((yazi) => ({ yazi, deger: Number(yazi.replace(/\.(?=\d{3}(?!\d))/g, "").replace(",", ".")) }));
}
/** Cevapta geçip kaynakta bulunmayan sayılar. 10'a kadar tam sayılar ("3 öneri") ve tam sayıya yuvarlama sayılmaz. */
export function kaynaksizSayilar(cevap, kaynak) {
  const var_ = new Set(sayilar(kaynak).flatMap((s) => [s.deger, Math.round(s.deger)]));
  return [...new Set(sayilar(cevap).filter((s) => !(Number.isInteger(s.deger) && s.deger <= 10) && !var_.has(s.deger)).map((s) => s.yazi))];
}

const ekranAl = (x) => (EKRAN.enum.includes(x) ? x : null);
const cumleler = (l) => (Array.isArray(l) ? l.map((x) => metinAl(x, 400)).filter(Boolean).slice(0, 3) : []);

export async function yoneticiAsistani(istek) {
  const rol = girisGerekli(istek, Object.keys(ROL_ADI));
  const g = await govde(istek);
  if (typeof g.ozet !== "string" || g.ozet.length < 50 || g.ozet.length > EN_COK_OZET) throw new IstekHatasi(400, "gecersiz", "CRM özeti okunamadı.", ["ozet"]);
  const rapor = g.tur === "rapor";
  const mesajlar = rapor ? [{ kim: "musteri", metin: "Seçili dönemin raporunu yaz." }] : mesajlariOku(g);
  // Demo parolası herkese açıktır: ücretsiz Gemini kotasını tüketmesin diye sınırı düşüktür
  await (rol === "demo" ? denemeSiniri(istek, "demo-asistan", 10, 10) : denemeSiniri(istek, "yonetici", 30, 10));

  const degerler = { ROL: ROL_ADI[rol], OZET: kisiselBilgiyiSil(g.ozet), BILGI, KAPALI: KAPALI[rol], DONEM: g.donemBelli === true ? DONEM_BELLI : DONEM_SOR };
  // Rakamları birlikte yorumlaması gerektiği için müşteri asistanından biraz daha uzun düşünür
  const v = await modeleSor(doldur(rapor ? RAPOR : SORU, degerler), mesajlar, rapor ? RAPOR_SEMASI : soruSemasi(g.donemBelli === true ? NIYETLER : [...NIYETLER, "donem"]), { dusunme: "low" });

  if (rapor) {
    const r = {
      ozet: metinAl(v.ozet, 600),
      iyi: cumleler(v.iyi),
      dikkat: cumleler(v.dikkat),
      oneriler: (Array.isArray(v.oneriler) ? v.oneriler : []).map((x) => ({ is: metinAl(x?.is, 300), neden: metinAl(x?.neden, 400), ekran: ekranAl(x?.ekran) })).filter((x) => x.is).slice(0, 3),
    };
    if (!r.ozet) throw new IstekHatasi(503, "asistan-mesgul", "Asistan şu an cevap veremiyor. Biraz sonra yeniden dene.");
    const metin = [r.ozet, ...r.iyi, ...r.dikkat, ...r.oneriler.flatMap((x) => [x.is, x.neden])].join("\n");
    return { ...r, kaynaksiz: kaynaksizSayilar(metin, g.ozet) };
  }
  if (v.niyet === "donem" && g.donemBelli !== true) {
    const bas = gun(v.bas), bit = gun(v.bit) ?? bas;
    if (bas && bit) return { donem: bas <= bit ? { bas, bit } : { bas: bit, bit: bas } };
  }
  // `oneri`: ekranda sorulabilecek örnek sorular da gösterilir
  if (v.niyet === "rol-kapali" || (v.niyet === "bilinmiyor" && KAPALI_DESEN[rol]?.test(mesajlar.at(-1).metin))) return { cevap: rolKapali(rol), ekran: null, taslak: "", kaynaksiz: [], oneri: true };
  if (v.niyet === "bilinmiyor" || v.niyet === "donem") return { cevap: BILINMIYOR, ekran: null, taslak: "", kaynaksiz: [], oneri: true };
  if (v.niyet === "kisi") return { cevap: KISI, ekran: null, taslak: "", kaynaksiz: [], oneri: true };
  if (v.niyet === "konu-disi") return { cevap: KONU_DISI, ekran: null, taslak: "", kaynaksiz: [], oneri: true };
  const cevap = metinAl(v.cevap, 1000) || BILINMIYOR;
  const taslak = metinAl(v.taslak, 1000);
  const kaynak = `${g.ozet}\n${BILGI}\n${mesajlar.filter((m) => m.kim === "musteri").map((m) => m.metin).join("\n")}`;
  return { cevap, ekran: ekranAl(v.ekran), taslak, kaynaksiz: kaynaksizSayilar(`${cevap}\n${taslak}`, kaynak) };
}
