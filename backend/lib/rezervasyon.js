import { randomInt } from "node:crypto";
import { db } from "./db.js";
import { biri, eposta, gun, metin, tamsayi, telefon, zorunlu } from "./dogrulama.js";
import { denemeSiniri, govde, IstekHatasi } from "./istek.js";

export const ALANLAR = ["kabin", "oda", "masa"];
export const TIPLER = ["öğrenci", "freelancer", "topluluk", "ekip"];
export const DILIMLER = { gece: 0, sabah: 6, "ogleden-sonra": 12, aksam: 18 };
/** FOCUS masasında dilim yerine "ozel": başlangıç saati ve süre (oda gibi) seçilir */
export const OZEL = "ozel";
const EN_UZAK_GUN = 60;
const SAAT = 3_600_000;

const an = (ms) => `${new Date(ms + 3 * SAAT).toISOString().slice(0, 19)}+03:00`;

/** Alan başına en çok kişi: PODS kabini tek kişilik, MEET odalarının en büyüğü 12 kişilik */
export const EN_COK_KISI = { kabin: 1, masa: 8, oda: 12 };
/** MEET odaları küçükten büyüğe: kişi sayısına yeten ilk oda verilir */
const ODALAR = [[2, "SP5", "SV02"], [4, "SP3", "SV06"], [8, "SP4", "SV07"], [12, "SP6", "SV08"]];

/**
 * Formdaki seçimi alan, hizmet, süre ve birime çevirir. Alanlar ara projedeki konseptten gelir:
 * FOCUS masası dilimle (6 saat) ya da özel saatle, PODS kabini ve MEET odası saatle satılır.
 */
function hizmetSec({ alan, kisi, saat, dilim }) {
  if (alan === "kabin") return { space: "SP1", service: "SV01", sure: saat, birim: 1, miktar: saat };
  if (alan === "masa") return { space: "SP2", service: "SV04", sure: dilim === OZEL ? saat : 6, birim: kisi, miktar: kisi };
  const [, space, service] = ODALAR.find(([enCok]) => kisi <= enCok);
  return { space, service, sure: saat, birim: 1, miktar: saat };
}

/** Verilen aralıkta aynı anda tutulan en çok birim. */
export function enCokDolu(kayitlar, bas) {
  return Math.max(0, ...[bas, ...kayitlar.map((k) => k.bas).filter((b) => b > bas)].map((t) => kayitlar.filter((k) => k.bas <= t && t < k.bit).reduce((n, k) => n + k.birim, 0)));
}

const saatler = (g) => ({ baslangic: tamsayi(g.baslangic, 0, 23), saat: tamsayi(g.saat, 1, 8) });

/** Plan üstünde gösterilen alanlar: kroki bölgesi -> alan kaydı */
export const KROKI_ALANLARI = { kabin: "SP1", masa: "SP2", oda2: "SP5", oda4: "SP3", oda8: "SP4", oda12: "SP6" };

/**
 * Seçilen zaman aralığında her alanda kaç birim boş. Kişisel bilgi dönmez, yalnız sayılar.
 * Sorgu: tarih + dilim, ya da tarih + baslangic + saat.
 */
export async function musaitlik(url) {
  const s = new URL(url).searchParams;
  const dilim = s.get("dilim");
  const sayi = (ad) => (s.has(ad) && /^\d+$/.test(s.get(ad)) ? Number(s.get(ad)) : null);
  const saatli = !dilim || dilim === OZEL;
  const f = zorunlu({
    tarih: gun(s.get("tarih")),
    ...(saatli ? { baslangic: tamsayi(sayi("baslangic"), 0, 23), saat: tamsayi(sayi("saat"), 1, 8) } : { dilim: biri(dilim, Object.keys(DILIMLER)) }),
  });
  const bas = Date.parse(`${f.tarih}T${String(saatli ? f.baslangic : DILIMLER[f.dilim]).padStart(2, "0")}:00:00+03:00`);
  const bit = bas + (saatli ? f.saat : 6) * SAAT;
  const { sorgu } = await db();
  const alanlar = await sorgu("select space_id, sellable_units from spaces where active and space_id = any($1)", [Object.values(KROKI_ALANLARI)]);
  const kayitlar = await sorgu(
    "select space_id, start_at, end_at, units_reserved from bookings where space_id = any($1) and status <> 'iptal' and start_at < $3 and end_at > $2",
    [Object.values(KROKI_ALANLARI), an(bas), an(bit)],
  );
  const sonuc = {};
  for (const [ad, id] of Object.entries(KROKI_ALANLARI)) {
    const yer = alanlar.find((a) => a.space_id === id);
    if (!yer) continue;
    const dolu = enCokDolu(
      kayitlar.filter((k) => k.space_id === id).map((k) => ({ bas: +new Date(k.start_at), bit: +new Date(k.end_at), birim: k.units_reserved })),
      bas,
    );
    sonuc[ad] = { toplam: yer.sellable_units, bos: Math.max(0, yer.sellable_units - dolu) };
  }
  return { baslangic: an(bas), bitis: an(bit), alanlar: sonuc };
}

const KOD_HARFLERI = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const kodUret = () => `BASE-${Array.from({ length: 6 }, () => KOD_HARFLERI[randomInt(KOD_HARFLERI.length)]).join("")}`;

export async function rezervasyonYap(istek, simdi = Date.now()) {
  const g = await govde(istek);
  // Gizli alanı yalnız otomatik doldurucular doldurur; onlara hata ayrıntısı verilmez
  if (g.website) throw new IstekHatasi(422, "reddedildi", "İstek kabul edilmedi.");

  const alan = biri(g.alan, ALANLAR);
  const f = zorunlu({
    alan,
    tarih: gun(g.tarih),
    kisi: tamsayi(g.kisi, 1, EN_COK_KISI[alan] ?? 8),
    ...(alan !== "masa" ? saatler(g) : { dilim: biri(g.dilim, [...Object.keys(DILIMLER), OZEL]), ...(g.dilim === OZEL ? saatler(g) : {}) }),
    tip: biri(g.tip, TIPLER),
    ad: metin(g.ad, 80),
    email: eposta(g.email),
    telefon: telefon(g.telefon),
    kvkk: g.kvkk === true ? true : null,
  });
  const h = hizmetSec(f);
  const saatli = alan !== "masa" || f.dilim === OZEL;
  const bas = Date.parse(`${f.tarih}T${String(saatli ? f.baslangic : DILIMLER[f.dilim]).padStart(2, "0")}:00:00+03:00`);
  const bit = bas + h.sure * SAAT;
  if (bas <= simdi) throw new IstekHatasi(400, "gecersiz", "Seçtiğin saat geçmiş. Daha ileri bir zaman seç.", [an(bas).slice(0, 10) < an(simdi).slice(0, 10) ? "tarih" : saatli ? "baslangic" : "dilim"]);
  if (bas > simdi + EN_UZAK_GUN * 24 * SAAT) throw new IstekHatasi(400, "gecersiz", `En çok ${EN_UZAK_GUN} gün sonrası için yer ayırtabilirsin.`, ["tarih"]);

  await denemeSiniri(istek, "rezervasyon", 8, 10);
  const { islem } = await db();
  return islem(async (sorgu) => {
    // Alan satırı kilitlenir: aynı anda gelen iki istek son yeri birlikte alamaz
    const [yer] = await sorgu("select sellable_units from spaces where space_id = $1 and active for update", [h.space]);
    const [hizmet] = await sorgu("select service_name, current_price from services where service_id = $1 and active", [h.service]);
    if (!yer || !hizmet) throw new IstekHatasi(409, "kapali", "Bu alan şu an rezervasyona kapalı.");
    const cakisan = await sorgu(
      "select start_at, end_at, units_reserved from bookings where space_id = $1 and status <> 'iptal' and start_at < $3 and end_at > $2",
      [h.space, an(bas), an(bit)],
    );
    const dolu = enCokDolu(cakisan.map((c) => ({ bas: +new Date(c.start_at), bit: +new Date(c.end_at), birim: c.units_reserved })), bas);
    if (dolu + h.birim > yer.sellable_units) throw new IstekHatasi(409, "dolu", "Bu saatte yer kalmadı. Başka bir saat ya da gün seç.");

    let [musteri] = await sorgu("select customer_id from contacts where email = $1", [f.email]);
    if (!musteri) {
      [musteri] = await sorgu(
        "insert into customers values ('S' || lpad(nextval('site_no')::text, 5, '0'), $1, $2, 'site', $3, 'aktif', false) returning customer_id",
        [f.ad, f.tip, an(simdi)],
      );
      await sorgu("insert into contacts values ($1, $2, $3, $4)", [musteri.customer_id, f.email, f.telefon, an(simdi)]);
    } else {
      // Bültenden gelen kişinin telefonu boştur; dolu telefon değişmez
      await sorgu("update contacts set phone = $2 where customer_id = $1 and phone = ''", [musteri.customer_id, f.telefon]);
    }
    const [{ no }] = await sorgu("select 'SB' || lpad(nextval('site_no')::text, 5, '0') as no", []);
    await sorgu(
      "insert into bookings (booking_id, customer_id, space_id, channel, created_at, start_at, end_at, units_reserved, status, refund_amount) values ($1, $2, $3, 'site', $4, $5, $6, $7, 'beklemede', 0)",
      [no, musteri.customer_id, h.space, an(simdi), an(bas), an(bit), h.birim],
    );
    await sorgu("insert into booking_items values ($1, $2, $3, $4, $5, 0)", [`${no}-1`, no, h.service, h.miktar, hizmet.current_price]);
    const kod = kodUret();
    await sorgu("insert into site_bookings values ($1, $2, $3)", [no, kod, f.kisi]);
    return { kod, alan: Object.keys(KROKI_ALANLARI).find((a) => KROKI_ALANLARI[a] === h.space), hizmet: hizmet.service_name, baslangic: an(bas), bitis: an(bit), kisi: f.kisi, yildiz: Math.floor((bit - bas) / SAAT) };
  });
}
