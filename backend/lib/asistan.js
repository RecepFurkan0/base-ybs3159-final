import { readFileSync } from "node:fs";
import { db } from "./db.js";
import { biri, gun, tamsayi } from "./dogrulama.js";
import { denemeSiniri, govde, IstekHatasi } from "./istek.js";
import { musaitlik } from "./rezervasyon.js";

/* BASE Asistan (Furkan, 2026-12-19). İki ayrı yapay zeka görevi var:
   1) sohbet: soruyu BASE bilgisinden yanıtlar, niyeti ve ihtiyacı (kişi, gün, saat) çıkarır.
   2) öneri: sunucunun boş bulduğu yerlerden en uygun olanları seçip nedenini yazar.
   Boş yer, saat ve fiyat her zaman veritabanından gelir; model bunları uyduramaz. Asistan kayıt yapmaz:
   müşteri kartı onaylayınca tarayıcı /api/reservations adresine yazar, ad ve iletişim bilgisi modele gitmez. */

export const oku = (yol) => readFileSync(new URL(`../../ai-app/${yol}`, import.meta.url), "utf8");
export const BILGI = oku("knowledge/base-bilgi.md");
const SOHBET = oku("prompts/sistem-1-sohbet.md");
const ONERI = oku("prompts/sistem-2-oneri.md");

const SAAT = 3_600_000;
const GUN = 24 * SAAT;
const EN_COK_MESAJ = 12;
const EN_COK_HARF = 500;
const VARSAYILAN_SURE = 2;

const M = {
  tr: {
    dil: "Türkçe",
    bilinmiyor: "Bunu bilmiyorum, yanlış bir şey söylemek istemem. Bize yazarsan ekip cevaplar.",
    konuDisi: "Ben yalnız BASE hakkında yardımcı olabiliyorum. Alanları sorabilir ya da sana yer bulmamı isteyebilirsin.",
    eksik: "Sana yer bulmam için kaç kişi olduğunuzu ve hangi gün geleceğinizi yazar mısın?",
    kalabalik: "Siteden en çok 12 kişilik oda ayrılabiliyor. Daha kalabalık gruplar için bize yaz.",
    gecmis: "O gün geçmiş. Hangi gün gelmek istersin?",
    uzak: "En çok 60 gün sonrası için yer ayırtabilirsin. Daha yakın bir gün seçer misin?",
    dolu: "O saatlerde uygun boş yer bulamadım. Başka bir gün ya da saat yazarsan yeniden bakarım.",
    oneriler: "Şu an boş olan yerler:",
  },
  en: {
    dil: "İngilizce (English)",
    bilinmiyor: "I do not know that, and I do not want to tell you something wrong. Write to us and the team will answer.",
    konuDisi: "I can only help with BASE. Ask me about the spaces, or let me find you a spot.",
    eksik: "To find you a spot, tell me how many people you are and which day you are coming.",
    kalabalik: "The largest room you can book online is for 12 people. For a bigger group, write to us.",
    gecmis: "That day has passed. Which day would you like to come?",
    uzak: "You can book up to 60 days ahead. Could you pick a closer day?",
    dolu: "I could not find a suitable free spot around that time. Tell me another day or time and I will look again.",
    oneriler: "These spots are free right now:",
  },
};

const SOHBET_SEMASI = {
  type: "object",
  properties: {
    cevap: { type: "string" },
    niyet: { type: "string", enum: ["bilgi", "oneri", "bilinmiyor", "konu-disi"] },
    kisi: { type: "integer" },
    tarih: { type: "string" },
    baslangic: { type: "integer" },
    saat: { type: "integer" },
    tercih: { type: "string", enum: ["sessiz", "gorusme", "ekip"] },
  },
  required: ["cevap", "niyet"],
};
const ONERI_SEMASI = {
  type: "object",
  properties: {
    aciklama: { type: "string" },
    secenekler: { type: "array", items: { type: "object", properties: { no: { type: "integer" }, neden: { type: "string" } }, required: ["no", "neden"] } },
  },
  required: ["aciklama", "secenekler"],
};

/** Müşteri yazsa bile e-posta, telefon, kimlik numarası ve rezervasyon kodu modele gitmez */
export const kisiselBilgiyiSil = (s) =>
  s
    .replace(/[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}/g, "[e-posta]")
    .replace(/(?:\+?90|0)?[\s(-]*5\d{2}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}(?!\d)/g, " [telefon]")
    .replace(/\+\d[\d\s()-]{8,}\d|\b\d{11}\b/g, "[numara]")
    .replace(/\bBASE-[A-Z2-9]{6}\b/gi, "[kod]");

/** Gemini Interactions API. `store: false`: yazışma Google'da sonradan okunmak üzere saklanmaz. */
export async function modeleSor(sistem, mesajlar, sema, { dusunme, yenidenDene = true } = {}) {
  const anahtar = process.env.GEMINI_API_KEY;
  if (!anahtar) throw new IstekHatasi(503, "asistan-kapali", "Asistan şu an kapalı.");
  let y;
  try {
    y = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": anahtar },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        system_instruction: sistem,
        input: mesajlar.map((m) => ({ type: m.kim === "asistan" ? "model_output" : "user_input", content: [{ type: "text", text: m.metin }] })),
        response_format: { type: "text", mime_type: "application/json", schema: sema },
        generation_config: { max_output_tokens: 2000, ...(dusunme && { thinking_level: dusunme }) },
        store: false,
      }),
    });
  } catch (e) {
    console.error("asistan: bağlantı", e.name);
    throw new IstekHatasi(503, "asistan-mesgul", "Asistan şu an cevap veremiyor.");
  }
  // Google'ın geçici hatası (5xx): bir kez, kısa beklemeyle yeniden denenir. 429 denenmez, kotayı boşa harcar.
  if (y.status >= 500 && yenidenDene) {
    await new Promise((r) => setTimeout(r, 800));
    return modeleSor(sistem, mesajlar, sema, { dusunme, yenidenDene: false });
  }
  if (!y.ok) {
    // Yalnız hata kodu yazılır; istek metni ve anahtar günlüğe düşmez
    console.error("asistan: Gemini", y.status, (await y.json().catch(() => null))?.error?.code ?? "");
    throw new IstekHatasi(503, "asistan-mesgul", "Asistan şu an cevap veremiyor.");
  }
  try {
    const s = await y.json();
    const metin = s.steps.filter((a) => a.type === "model_output").flatMap((a) => a.content).filter((c) => c.type === "text").map((c) => c.text).join("");
    const v = JSON.parse(metin);
    if (s.status !== "completed" || v === null || typeof v !== "object") throw new Error(s.status);
    return v;
  } catch (e) {
    console.error("asistan: yanıt okunamadı", e.name);
    throw new IstekHatasi(503, "asistan-mesgul", "Asistan şu an cevap veremiyor.");
  }
}

const gunYaz = (ms) => new Date(ms + 3 * SAAT).toISOString().slice(0, 10);
function takvim(simdi) {
  const ad = (ms) => new Intl.DateTimeFormat("tr-TR", { weekday: "long", timeZone: "Europe/Istanbul" }).format(ms);
  const satirlar = Array.from({ length: 15 }, (_, i) => `${gunYaz(simdi + i * GUN)} ${ad(simdi + i * GUN)}${i === 0 ? " (bugün)" : i === 1 ? " (yarın)" : ""}`);
  return `Şu an saat ${new Date(simdi + 3 * SAAT).toISOString().slice(11, 16)}.\n${satirlar.join("\n")}`;
}

export const doldur = (sablon, degerler) => sablon.replace(/\{\{(\w+)\}\}/g, (_, ad) => degerler[ad]);
export const metinAl = (x, enCok) => (typeof x === "string" ? x.trim().slice(0, enCok) : "");

/** Yer -> sitenin rezervasyon alanları ve fiyatı belirleyen hizmet */
const YERLER = {
  masa: { alan: "masa", hizmet: "SV04", enCok: 8 },
  kabin: { alan: "kabin", hizmet: "SV01", enCok: 1 },
  oda2: { alan: "oda", hizmet: "SV02", enCok: 2 },
  oda4: { alan: "oda", hizmet: "SV06", enCok: 4 },
  oda8: { alan: "oda", hizmet: "SV07", enCok: 8 },
  oda12: { alan: "oda", hizmet: "SV08", enCok: 12 },
};
function uygunYerler(kisi, tercih) {
  const oda = ["oda2", "oda4", "oda8", "oda12"].find((o) => kisi <= YERLER[o].enCok);
  if (kisi === 1) return tercih === "sessiz" ? ["masa", "kabin"] : tercih === "gorusme" ? ["kabin", oda] : ["masa", "kabin", oda];
  return tercih === "sessiz" && kisi <= 8 ? ["masa", oda] : [oda];
}

/** İstenen saate en yakın boş yerler; her yer için en çok 3 saat */
async function bosYerler({ kisi, tarih, baslangic, saat, tercih }, fiyatlar, simdi) {
  const saatler = (baslangic === null ? [10, 14, 19] : [0, 1, -1, 2, -2].map((f) => baslangic + f)).filter((s) => s >= 0 && s <= 23 && Date.parse(`${tarih}T${String(s).padStart(2, "0")}:00:00+03:00`) > simdi);
  const durumlar = [];
  for (const s of saatler) durumlar.push({ s, ...(await musaitlik(`http://yerel/?tarih=${tarih}&baslangic=${s}&saat=${saat}`)) });
  // İstenen saat boşsa yalnız o saat gösterilir; doluysa yakın saatler
  return uygunYerler(kisi, tercih).flatMap((yer) => {
    const bos = durumlar.filter((d) => (d.alanlar[yer]?.bos ?? 0) >= (yer === "masa" ? kisi : 1));
    const secilen = baslangic !== null && bos[0]?.s === baslangic ? bos.slice(0, 1) : bos.slice(0, 3);
    const { alan, hizmet } = YERLER[yer];
    return secilen.map((d) => ({
      yer, alan, kisi, tarih, baslangic: d.s, saat,
      ...(alan === "masa" && { dilim: "ozel" }),
      bas: d.baslangic, bit: d.bitis,
      fiyat: (fiyatlar.get(hizmet) * (alan === "masa" ? kisi : saat)) / 100,
    }));
  });
}

async function oner(ihtiyac, fiyatlar, m, simdi, sonMesaj) {
  const adaylar = await bosYerler(ihtiyac, fiyatlar, simdi);
  if (adaylar.length === 0) return { cevap: m.dolu, secenekler: [] };
  const AD = { masa: "FOCUS masası (sessiz)", kabin: "PODS kabini (kapalı, tek kişilik)", oda2: "2 kişilik MEET odası", oda4: "4 kişilik MEET odası", oda8: "8 kişilik MEET odası (ekranlı)", oda12: "12 kişilik MEET odası (ekranlı)" };
  const liste = adaylar.map((a, i) => `${i + 1}. ${AD[a.yer]}, ${a.tarih}, ${a.baslangic}.00, ${a.saat} saat, toplam ${a.fiyat} TL`).join("\n");
  const istenen = `${ihtiyac.kisi} kişi, ${ihtiyac.tarih}, başlangıç ${ihtiyac.baslangic === null ? "belirtilmedi" : `${ihtiyac.baslangic}.00`}, ${ihtiyac.saat} saat, tercih: ${ihtiyac.tercih ?? "belirtilmedi"}`;
  let v = null;
  try {
    v = await modeleSor(doldur(ONERI, { DIL: m.dil }), [{ kim: "musteri", metin: `ARANAN: ${istenen}\nMÜŞTERİNİN MESAJI: ${sonMesaj}\n\nBOŞ YERLER:\n${liste}` }], ONERI_SEMASI);
  } catch (e) {
    if (!(e instanceof IstekHatasi)) throw e;
  }
  const gorulen = new Set();
  const secenekler = (Array.isArray(v?.secenekler) ? v.secenekler : [])
    .filter((s) => adaylar[s?.no - 1] && !gorulen.has(s.no) && gorulen.add(s.no))
    .slice(0, 3)
    .map((s) => ({ ...adaylar[s.no - 1], neden: metinAl(s.neden, 200) }));
  // Model cevap veremezse boş yerler nedensiz gösterilir
  if (secenekler.length === 0) return { cevap: m.oneriler, secenekler: adaylar.slice(0, 3).map((a) => ({ ...a, neden: "" })) };
  return { cevap: metinAl(v.aciklama, 400) || m.oneriler, secenekler };
}

export function mesajlariOku(g) {
  const gelen = Array.isArray(g.mesajlar) ? g.mesajlar.slice(-EN_COK_MESAJ) : [];
  const mesajlar = gelen.map((x) => ({ kim: biri(x?.kim, ["musteri", "asistan"]), metin: kisiselBilgiyiSil(metinAl(x?.metin, EN_COK_HARF)) }));
  while (mesajlar[0]?.kim === "asistan") mesajlar.shift();
  if (mesajlar.length === 0 || mesajlar.some((x) => !x.kim || !x.metin) || mesajlar.at(-1).kim !== "musteri") throw new IstekHatasi(400, "gecersiz", "Mesaj okunamadı.", ["mesaj"]);
  return mesajlar;
}

export async function asistan(istek, simdi = Date.now()) {
  const g = await govde(istek);
  const m = M[g.dil === "en" ? "en" : "tr"];
  const mesajlar = mesajlariOku(g);
  await denemeSiniri(istek, "asistan", 20, 10);

  const { sorgu } = await db();
  // SV03 tanışma ziyareti siteden ayrılmaz, asistan söz vermez
  const hizmetler = await sorgu("select service_id, service_name, unit, current_price from services where active and service_id <> 'SV03' order by service_id", []);
  const fiyatlar = new Map(hizmetler.map((h) => [h.service_id, h.current_price]));
  const v = await modeleSor(
    doldur(SOHBET, {
      DIL: m.dil,
      TAKVIM: takvim(simdi),
      FIYATLAR: hizmetler.map((h) => `- ${h.service_name}: ${h.current_price / 100} TL / ${h.unit}${h.service_id === "SV05" ? " (siteden ayrılmaz)" : ""}`).join("\n"),
      BILGI,
    }),
    mesajlar,
    SOHBET_SEMASI,
  );

  const yanit = (cevap, ek = {}) => ({ cevap, secenekler: [], iletisim: false, ...ek });
  // Model niyeti şaşırsa da kalabalık gruba hep aynı cevap gider
  if (v.niyet !== "konu-disi" && tamsayi(v.kisi, 13, 1000)) return yanit(m.kalabalik, { iletisim: true });
  if (v.niyet === "bilinmiyor") return yanit(m.bilinmiyor, { iletisim: true });
  if (v.niyet === "konu-disi") return yanit(m.konuDisi);
  if (v.niyet === "oneri") {
    const tarih = gun(v.tarih);
    const kisi = tamsayi(v.kisi, 1, 12);
    if (!tarih || !kisi) return yanit(m.eksik);
    if (tarih < gunYaz(simdi)) return yanit(m.gecmis);
    if (tarih > gunYaz(simdi + 59 * GUN)) return yanit(m.uzak);
    const ihtiyac = { kisi, tarih, baslangic: tamsayi(v.baslangic, 0, 23), saat: tamsayi(v.saat, 1, 8) ?? VARSAYILAN_SURE, tercih: biri(v.tercih, ["sessiz", "gorusme", "ekip"]) };
    return yanit("", await oner(ihtiyac, fiyatlar, m, simdi, mesajlar.at(-1).metin));
  }
  const cevap = metinAl(v.cevap, 800);
  // Cevap İletişim sayfasına yönlendiriyorsa ekranda bağlantısı da çıkar
  return yanit(cevap || m.bilinmiyor, { iletisim: !cevap || /[İi]letişim|contact/i.test(cevap) });
}
