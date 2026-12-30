import { randomUUID } from "node:crypto";
import { gzipSync } from "node:zlib";
import { db } from "./db.js";
import { biri, metin, uzunMetin, zorunlu } from "./dogrulama.js";
import { cevabiYolla, yollanabilir } from "./eposta.js";
import { denemeSiniri, govde, IstekHatasi } from "./istek.js";
import { DEMO_METNI, DEMO_SUZGECI, PARA_SUTUNLARI, ROLLER } from "./roller.js";

const SAAT = 3_600_000;
// CRM'deki src/domain/kurallar.ts ile aynı olmalı; testler ikisini karşılaştırır
export const DURUM_GECISLERI = {
  beklemede: ["onaylandı", "iptal"],
  "onaylandı": ["check-in", "iptal", "no-show"],
  "check-in": ["tamamlandı"],
  "tamamlandı": [],
  iptal: [],
  "no-show": [],
};
// CRM'deki src/domain/yildiz.ts ile aynı olmalı; testler ikisini karşılaştırır
export const YILDIZ_HAKKI = 5;
/** Yıldız veren çalışma alanları: PODS kabinleri, FOCUS masaları, MEET odaları; kafe (REFRESH) vermez */
export const CALISMA_ALANLARI = ["SP1", "SP2", "SP3", "SP4", "SP5", "SP6"];
export const ICECEKLER = ["SV10", "SV11", "SV12", "SV13"];

// ---- Okuma: bütün tablolar, sütun adları CRM'deki alan adlarına çevrilir ----
const TABLOLAR = {
  customers: "customers", spaces: "spaces", services: "services", menuItems: "menu_items", bookings: "bookings", bookingItems: "booking_items", itemMilks: "item_milks", memberships: "memberships",
  interactions: "interactions", tickets: "tickets", campaigns: "campaigns", campaignEvents: "campaign_events", campaignEmails: "campaign_emails", consents: "consents",
  contacts: "contacts", siteBookings: "site_bookings", messages: "messages", replies: "message_replies", redemptions: "reward_redemptions",
};
/** customer_id -> CustomerID */
const alanAdi = (s) => s.split("_").map((p) => (p === "id" ? "ID" : p[0].toUpperCase() + p.slice(1))).join("");

/** Rolün görebildiği tablolar; diğerleri boş liste gelir. Parası gizli rolde para sütunları 0 olur. */
export async function crmVerisi(rol = "sahip") {
  const yetki = ROLLER[rol];
  const demo = rol === "demo";
  const { sorgu } = await db();
  const sutunlar = await sorgu(
    "select table_name, column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = any($1) order by ordinal_position",
    [Object.values(TABLOLAR)],
  );
  const parcalar = [];
  for (const [ad, tablo] of Object.entries(TABLOLAR)) {
    if (!yetki.tablolar.includes(ad)) {
      parcalar.push(`"${ad}":[]`);
      continue;
    }
    const s = sutunlar.filter((x) => x.table_name === tablo && x.column_name !== "unsubscribe_hash");
    const alanlar = s.map(({ column_name: c, data_type: t }) => {
      const deger = demo && Object.hasOwn(DEMO_METNI, c) ? DEMO_METNI[c] : !yetki.para && PARA_SUTUNLARI.includes(c) ? "0" : t === "date" ? `to_char(${c}, 'YYYY-MM-DD')` : t.startsWith("timestamp") ? `to_char(${c} at time zone 'Europe/Istanbul', 'YYYY-MM-DD"T"HH24:MI:SS"+03:00"')` : c;
      return `'${alanAdi(c)}', ${deger}`;
    });
    const [{ j }] = await sorgu(`select coalesce(json_agg(json_build_object(${alanlar.join(", ")}) order by ${s[0].column_name}), '[]')::text as j from ${tablo}${demo ? ` where ${DEMO_SUZGECI[ad]}` : ""}`, []);
    parcalar.push(`"${ad}":${j}`);
  }
  // Yayın ortamı yanıtı 4,5 MB ile sınırlar; sıkıştırınca yaklaşık onda birine iner
  return new Response(gzipSync(`{${parcalar.join(",")}}`), {
    headers: { "content-type": "application/json; charset=utf-8", "content-encoding": "gzip", "cache-control": "no-store" },
  });
}

// ---- Yazma ----
export async function durumDegistir(istek, simdi = Date.now()) {
  const g = await govde(istek);
  const { id, durum } = zorunlu({ id: metin(g.id, 20), durum: biri(g.durum, Object.keys(DURUM_GECISLERI)) });
  const { islem } = await db();
  return islem(async (sorgu) => {
    const [b] = await sorgu("select status, start_at from bookings where booking_id = $1 for update", [id]);
    if (!b) throw new IstekHatasi(404, "yok", "Rezervasyon bulunamadı.");
    if (!DURUM_GECISLERI[b.status].includes(durum)) throw new IstekHatasi(409, "gecis", `"${b.status}" durumundaki rezervasyon "${durum}" yapılamaz.`);
    const bas = +new Date(b.start_at);
    if (durum === "check-in" && simdi < bas - SAAT) throw new IstekHatasi(409, "erken", "Check-in, başlangıçtan en çok 1 saat önce yapılabilir.");
    if ((durum === "no-show" || durum === "tamamlandı") && simdi < bas) throw new IstekHatasi(409, "erken", "Rezervasyonun saati henüz gelmedi.");
    if (durum === "iptal" && simdi > bas) throw new IstekHatasi(409, "gec", "Saati geçen rezervasyon iptal edilemez; gelinmediyse no-show seç.");
    await sorgu("update bookings set status = $2, cancelled_at = case when $2 = 'iptal' then $3::timestamptz end where booking_id = $1", [id, durum, new Date(simdi).toISOString()]);
    return { id, durum };
  });
}

export async function mesajGuncelle(istek) {
  const g = await govde(istek);
  const { id, durum } = zorunlu({ id: metin(g.id, 20), durum: biri(g.durum, ["açık", "işlemde", "çözüldü"]) });
  const { sorgu } = await db();
  const [m] = await sorgu(
    `update messages set status = $2, assigned_to = $3, resolved_at = case when $2 = 'çözüldü' then coalesce(resolved_at, now()) end where message_id = $1 returning message_id`,
    [id, durum, metin(g.sorumlu, 80)],
  );
  if (!m) throw new IstekHatasi(404, "yok", "Mesaj bulunamadı.");
  return { id, durum };
}

/** Mesaja e-postayla cevap: önce kaydedilir, sonra gönderilir. Mesajın durumu yalnız e-posta gerçekten gidince değişir. */
export async function mesajCevapla(istek, rol) {
  const g = await govde(istek);
  const f = zorunlu({ id: metin(g.id, 20), metin: uzunMetin(g.metin, 2, 4000) });
  const { sorgu } = await db();
  const [m] = await sorgu("select email, subject, body from messages where message_id = $1", [f.id]);
  if (!m) throw new IstekHatasi(404, "yok", "Mesaj bulunamadı.");
  if (!yollanabilir(m.email)) throw new IstekHatasi(409, "posta-kapali", "Cevap gönderilmedi: müşteriye e-posta gönderecek hesap henüz ayarlanmadı.");
  await denemeSiniri(istek, "cevap", 20, 10);
  const [{ no }] = await sorgu("insert into message_replies (reply_id, message_id, body, sent_by, created_at) values ('YC' || lpad(nextval('site_no')::text, 5, '0'), $1, $2, $3, now()) returning reply_id as no", [f.id, f.metin, rol]);
  const posta = await cevabiYolla({ email: m.email, konu: m.subject, mesaj: m.body, no: f.id, metin: f.metin });
  await sorgu("update message_replies set mail_status = $2 where reply_id = $1", [no, posta === "gönderildi" ? posta : "hata"]);
  if (posta !== "gönderildi") throw new IstekHatasi(502, "posta", "E-posta gönderilemedi, müşteriye ulaşmadı. Yazdığın cevap duruyor; biraz sonra yeniden dene.");
  await sorgu(
    `update messages set assigned_to = coalesce($3, assigned_to),
      status = case when $2 then 'çözüldü' when status = 'açık' then 'işlemde' else status end,
      resolved_at = case when $2 then coalesce(resolved_at, now()) else resolved_at end where message_id = $1`,
    [f.id, g.coz === true, metin(g.sorumlu, 80)],
  );
  return { no };
}

/** Gelinen (check-in ya da tamamlandı) her tam çalışma saati 1 yıldız; etkinlik ve kafe sayılmaz */
export const YILDIZ_SQL = `select coalesce(sum(floor(extract(epoch from (end_at - start_at)) / 3600)), 0)::int as yildiz from bookings
  where customer_id = $1 and status in ('check-in', 'tamamlandı') and space_id = any($2) and end_at is not null`;

export async function icecekVer(istek) {
  const g = await govde(istek);
  const { musteri, icecek } = zorunlu({ musteri: metin(g.musteri, 20), icecek: biri(g.icecek, ICECEKLER) });
  const { islem } = await db();
  return islem(async (sorgu) => {
    // Müşteri satırı kilitlenir: düğmeye iki kez basılırsa aynı hak iki kez kullanılamaz
    const [m] = await sorgu("select 1 as var from customers where customer_id = $1 for update", [musteri]);
    if (!m) throw new IstekHatasi(404, "yok", "Müşteri bulunamadı.");
    const [{ yildiz }] = await sorgu(YILDIZ_SQL, [musteri, CALISMA_ALANLARI]);
    const [{ n }] = await sorgu("select count(*)::int as n from reward_redemptions where customer_id = $1", [musteri]);
    if (Math.floor(yildiz / YILDIZ_HAKKI) - n < 1) throw new IstekHatasi(409, "hak-yok", "Bu müşterinin kullanılabilir içecek hakkı yok.");
    await sorgu("insert into reward_redemptions values ($1, $2, $3, now())", [randomUUID(), musteri, icecek]);
    return { musteri, kalan: Math.floor(yildiz / YILDIZ_HAKKI) - n - 1 };
  });
}

/** CRM'in birkaç saniyede bir sorduğu kısa özet: siteden gelen rezervasyon ve mesajlar değişti mi? */
export async function canliImza() {
  const { sorgu } = await db();
  const [r] = await sorgu(
    `select md5(coalesce((select string_agg(b.booking_id || ':' || b.status, ',' order by b.booking_id) from bookings b join site_bookings s using (booking_id)), '')
      || '|' || coalesce((select string_agg(message_id || ':' || status, ',' order by message_id) from messages), '')
      || '|' || coalesce((select string_agg(c.consent_id || ':' || c.permission_status, ',' order by c.consent_id) from consents c join contacts using (customer_id)), '')) as imza`,
    [],
  );
  return { imza: r.imza };
}
