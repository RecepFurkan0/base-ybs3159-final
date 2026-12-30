// CRM'den elle yapılan kayıtlar: müşteri, not, kampanya ve destek talebi.
// Kimlikler site_no sırasından gelir: MC müşteri, IC not, KC kampanya. "KC" öneki `npm run yenile` sırasında korunur.
import { db } from "./db.js";
import { biri, eposta, gun, metin, tamsayi, telefon, uzunMetin, zorunlu } from "./dogrulama.js";
import { govde, IstekHatasi } from "./istek.js";

// CRM'deki src/domain/tipler.ts ve src/domain/pano.ts ile aynı olmalı; testler karşılaştırır
export const MUSTERI_TIPLERI = ["öğrenci", "freelancer", "topluluk", "ekip"];
export const EDINIM_KANALLARI = ["instagram", "kampüs", "tavsiye", "site", "topluluk", "kapıdan"];
export const ETKILESIM_KANALLARI = ["yüz yüze", "telefon", "e-posta", "instagram"];
export const ETKILESIM_TURLERI = ["soru", "geri bildirim", "bilgilendirme", "not"];
export const ILETISIM_KANALLARI = ["e-posta", "sms", "instagram"];
export const RFM_SEGMENTLERI = [
  "Şampiyonlar", "Sadık müşteriler", "Potansiyel sadıklar", "Yeni müşteriler", "Umut vadeden",
  "İlgi bekliyor", "Uyumak üzere", "Uykuda", "Risk altında", "Kaybetmemeliyiz",
];

const yeniNo = async (sorgu, onek) => (await sorgu("select $1 || lpad(nextval('site_no')::text, 5, '0') as no", [onek]))[0].no;
const dolu = (x) => typeof x === "string" && x.trim() !== "";

/** E-posta ve telefon birlikte istenir; hiçbiri yoksa null. Yeni iletişim kaydı KVKK bilgilendirmesi ister.
    Bültenden gelen kişinin telefonu yoktur: `telefonsuz` ise boş kalabilir. */
function iletisimOku(g, varOlan, telefonsuz = false) {
  if (!varOlan && !dolu(g.email) && !dolu(g.telefon)) return null;
  return zorunlu({ email: eposta(g.email), telefon: telefonsuz && !dolu(g.telefon) ? "" : telefon(g.telefon), kvkk: varOlan || g.kvkk === true ? true : null });
}

async function iletisimYaz(sorgu, id, f) {
  const [baska] = await sorgu("select 1 as var from contacts where email = $1 and customer_id <> $2", [f.email, id]);
  if (baska) throw new IstekHatasi(409, "email-var", "Bu e-posta başka bir müşteride kayıtlı.");
  await sorgu("insert into contacts values ($1, $2, $3, now()) on conflict (customer_id) do update set email = excluded.email, phone = excluded.phone", [id, f.email, f.telefon]);
}

const musteriAlanlari = (g) => ({ ad: metin(g.ad, 80), tip: biri(g.tip, MUSTERI_TIPLERI), kanal: biri(g.kanal, EDINIM_KANALLARI) });

export async function musteriEkle(istek) {
  const g = await govde(istek);
  const f = zorunlu(musteriAlanlari(g));
  const i = iletisimOku(g, false);
  const { islem } = await db();
  return islem(async (sorgu) => {
    const id = await yeniNo(sorgu, "MC");
    await sorgu("insert into customers values ($1, $2, $3, $4, now(), 'aktif', false)", [id, f.ad, f.tip, f.kanal]);
    if (i) await iletisimYaz(sorgu, id, i);
    return { id };
  });
}

export async function musteriDuzenle(istek) {
  const g = await govde(istek);
  const f = zorunlu({ id: metin(g.id, 20), ...musteriAlanlari(g), durum: biri(g.durum, ["aktif", "arşiv"]) });
  const { islem } = await db();
  return islem(async (sorgu) => {
    const [m] = await sorgu("select is_synthetic, (select phone from contacts where customer_id = $1) as telefon from customers where customer_id = $1 for update", [f.id]);
    if (!m) throw new IstekHatasi(404, "yok", "Müşteri bulunamadı.");
    if (m.is_synthetic && (dolu(g.email) || dolu(g.telefon))) throw new IstekHatasi(409, "sentetik", "Sentetik müşteriye iletişim bilgisi yazılamaz.");
    const i = m.is_synthetic ? null : iletisimOku(g, m.telefon !== null, m.telefon === "");
    await sorgu("update customers set display_name = $2, customer_type = $3, acquisition_channel = $4, status = $5 where customer_id = $1", [f.id, f.ad, f.tip, f.kanal, f.durum]);
    if (i) await iletisimYaz(sorgu, f.id, i);
    return { id: f.id };
  });
}

export async function notEkle(istek) {
  const g = await govde(istek);
  const f = zorunlu({ musteri: metin(g.musteri, 20), kanal: biri(g.kanal, ETKILESIM_KANALLARI), tur: biri(g.tur, ETKILESIM_TURLERI), not: uzunMetin(g.not, 2, 500) });
  const { islem } = await db();
  return islem(async (sorgu) => {
    const [m] = await sorgu("select 1 as var from customers where customer_id = $1", [f.musteri]);
    if (!m) throw new IstekHatasi(404, "yok", "Müşteri bulunamadı.");
    const id = await yeniNo(sorgu, "IC");
    await sorgu("insert into interactions values ($1, $2, now(), $3, $4, $5)", [id, f.musteri, f.kanal, f.tur, f.not]);
    return { id };
  });
}

function kampanyaOku(g) {
  const f = zorunlu({
    ad: metin(g.ad, 80), kanal: biri(g.kanal, ILETISIM_KANALLARI),
    hedef: g.hedef === "" ? "" : biri(g.hedef, [...MUSTERI_TIPLERI, ...RFM_SEGMENTLERI]),
    bas: gun(g.bas), bit: gun(g.bit), butce: tamsayi(g.butce, 0, 100_000_000),
  });
  if (f.bit < f.bas) throw new IstekHatasi(400, "gecersiz", "Bitiş tarihi başlangıçtan önce olamaz.", ["bit"]);
  return [f.ad, f.kanal, f.hedef || null, f.bas, f.bit, f.butce];
}

export async function kampanyaEkle(istek) {
  const f = kampanyaOku(await govde(istek));
  const { islem } = await db();
  return islem(async (sorgu) => {
    const id = await yeniNo(sorgu, "KC");
    await sorgu("insert into campaigns values ($1, $2, $3, $4, $5, $6, $7)", [id, ...f]);
    return { id };
  });
}

/** Yalnız henüz olayı olmayan ve e-postası gönderilmemiş kampanya değişir: sonuçları olan kampanyanın bütçesi ve hedefi geçmiş kayıttır. */
export async function kampanyaDuzenle(istek) {
  const g = await govde(istek);
  const { id } = zorunlu({ id: metin(g.id, 20) });
  const f = kampanyaOku(g);
  const { sorgu } = await db();
  const [k] = await sorgu(
    `update campaigns c set campaign_name = $2, channel = $3, target_segment = $4, start_date = $5, end_date = $6, budget = $7
     where campaign_id = $1 and not exists (select 1 from campaign_events e where e.campaign_id = c.campaign_id)
       and not exists (select 1 from campaign_emails e where e.campaign_id = c.campaign_id and e.mail_status <> 'hata') returning campaign_id`, [id, ...f]);
  if (!k) throw new IstekHatasi(409, "sonuclu", "Kampanya bulunamadı ya da e-postası gönderildiği veya sonuçları geldiği için artık değiştirilemez.");
  return { id };
}

export async function talepGuncelle(istek) {
  const g = await govde(istek);
  const f = zorunlu({ id: metin(g.id, 20), durum: biri(g.durum, ["açık", "işlemde", "çözüldü"]) });
  const { sorgu } = await db();
  const [t] = await sorgu(
    "update tickets set status = $2, assigned_to = $3, resolved_at = case when $2 = 'çözüldü' then coalesce(resolved_at, now()) end where ticket_id = $1 returning ticket_id",
    [f.id, f.durum, metin(g.sorumlu, 80)]);
  if (!t) throw new IstekHatasi(404, "yok", "Talep bulunamadı.");
  return { id: f.id, durum: f.durum };
}
