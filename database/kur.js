import { readFile } from "node:fs/promises";
import { db } from "../backend/lib/db.js";
import { SIRA, yukle } from "../backend/lib/tablolar.js";

/** Vakti gelmemiş sentetik kayıtların sırası (lib/akis.js işler) */
const akisYaz = (q, akis) => q("insert into sentetik_akis (sira, zaman, tablo, kimlik, onceki, satir) select \"Sira\", \"Zaman\", \"Tablo\", \"Kimlik\", \"Onceki\", \"Satir\" from json_to_recordset($1::json) as x(\"Sira\" int, \"Zaman\" timestamptz, \"Tablo\" text, \"Kimlik\" text, \"Onceki\" text, \"Satir\" jsonb)", [JSON.stringify(akis)]);

/** Tabloları kurar ve sentetik kayıtları yükler. Dolu veritabanına dokunmaz; "kuruldu" ya da "dolu" döner. */
export async function veritabaniKur(veri, akis = []) {
  const { sorgu, islem, calistir } = await db();
  const [{ var: v }] = await sorgu("select to_regclass('public.customers') is not null as var", []);
  if (!v) await calistir(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
  return islem(async (q) => {
    if ((await q("select 1 as x from customers limit 1", [])).length > 0) return "dolu";
    await yukle(q, veri, SIRA);
    await akisYaz(q, akis);
    return "kuruldu";
  });
}

/**
 * Daha önce kurulmuş veritabanını bugünkü şemaya getirir. Etkinlik alanı kaldırıldı (2026-12-17):
 * edinim kanalı "etkinlik" yerine "topluluk", siteden en çok 12 kişilik MEET odası tutulabilir.
 * Kısıtlar PostgreSQL'in verdiği varsayılan adlarla yeniden yazılır; zaten günceldeyse sonuç değişmez.
 */
const AKIS_TABLOSU = "create table if not exists sentetik_akis (sira int primary key, zaman timestamptz not null, tablo text not null, kimlik text not null, onceki text, satir jsonb not null)";
const CEVAP_TABLOSU = `create table if not exists message_replies (
  reply_id text primary key,
  message_id text not null references messages on delete cascade,
  body text not null,
  sent_by text not null,
  mail_status text not null default 'bekliyor' check (mail_status in ('bekliyor', 'gönderildi', 'hata')),
  created_at timestamptz not null
)`;
const KAMPANYA_POSTASI_TABLOSU = `create table if not exists campaign_emails (
  email_id text primary key,
  campaign_id text not null references campaigns on delete cascade,
  customer_id text not null references customers on delete cascade,
  subject text not null,
  body text not null,
  sent_by text not null,
  mail_status text not null default 'bekliyor' check (mail_status in ('bekliyor', 'gönderildi', 'hata')),
  created_at timestamptz not null,
  unsubscribe_hash text not null unique,
  unique (campaign_id, customer_id)
)`;
// Supabase'de kampanya üyeleri: e-posta izni olan gerçek kişiler. Listeden çıkan kendiliğinden düşer. Tarayıcı anahtarıyla (anon) okunamaz
const UYE_GORUNUMU = `create or replace view kampanya_uyeleri with (security_invoker = true) as
  select c.display_name as ad, t.email as e_posta, c.customer_type as musteri_tipi, i.updated_at as izin_tarihi,
    (select count(*)::int from campaign_emails e where e.customer_id = c.customer_id and e.mail_status = 'gönderildi') as aldigi_kampanya,
    (select max(e.created_at) from campaign_emails e where e.customer_id = c.customer_id and e.mail_status = 'gönderildi') as son_gonderim
  from consents i join customers c using (customer_id) join contacts t using (customer_id)
  where i.channel = 'e-posta' and i.permission_status = 'izinli' and c.status = 'aktif' and not c.is_synthetic
  order by i.updated_at desc`;
const UYE_GORUNUMU_KAPALI = `do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on kampanya_uyeleri from anon, authenticated; end if;
end $$`;
const MENU_TABLOSU = `create table if not exists menu_items (
  service_id text primary key references services on delete cascade,
  category text not null check (category in ('Klasik kahveler', 'Soğuk içecekler', 'Atıştırmalıklar', 'Tuzlular', 'Tatlılar', 'Ekstralar')),
  calories int not null check (calories >= 0),
  milk_choice boolean not null,
  allergens text
)`;
const SUT_TABLOSU = `create table if not exists item_milks (
  booking_item_id text primary key references booking_items on delete cascade,
  milk text not null check (milk in ('Tam yağlı süt', 'Yağsız süt', 'Laktozsuz süt', 'Protein süt', 'Yulaf sütü', 'Badem sütü', 'Hindistan cevizi sütü'))
)`;
export async function semayiGuncelle(q) {
  await q("update customers set acquisition_channel = 'topluluk' where acquisition_channel = 'etkinlik'", []);
  await q("alter table customers drop constraint if exists customers_acquisition_channel_check", []);
  await q("alter table customers add constraint customers_acquisition_channel_check check (acquisition_channel in ('instagram', 'kampüs', 'tavsiye', 'site', 'topluluk', 'kapıdan'))", []);
  await q("alter table site_bookings drop constraint if exists site_bookings_party_size_check", []);
  await q("alter table site_bookings add constraint site_bookings_party_size_check check (party_size between 1 and 12)", []);
  await q(AKIS_TABLOSU, []);
  await q("create index if not exists sentetik_akis_zaman on sentetik_akis (zaman)", []);
  await q("alter table sentetik_akis enable row level security", []);
  await q(CEVAP_TABLOSU, []);
  await q("create index if not exists message_replies_message on message_replies (message_id)", []);
  await q("alter table message_replies enable row level security", []);
  await q(KAMPANYA_POSTASI_TABLOSU, []);
  await q("alter table campaign_emails enable row level security", []);
  await q(UYE_GORUNUMU, []);
  await q(UYE_GORUNUMU_KAPALI, []);
  await q(MENU_TABLOSU, []);
  await q("alter table menu_items enable row level security", []);
  await q(SUT_TABLOSU, []);
  await q("alter table item_milks enable row level security", []);
  await q("create index if not exists booking_items_service on booking_items (service_id)", []);
}

/**
 * Yalnız sentetik kayıtları siler ve yenilerini yükler; siteden gelen müşteri, rezervasyon ve mesajlar kalır.
 * Alan ve hizmet kataloğu güncellenir; katalogdan çıkan ve hiçbir kayıtta kullanılmayan alan ve hizmet silinir.
 * Tek işlemdir: bir adım başarısız olursa hiçbir şey değişmez.
 */
export async function sentetikYenile(veri, akis = []) {
  const { islem } = await db();
  return islem(async (q) => {
    const sentetik = "select customer_id from customers where is_synthetic";
    const silinen = {};
    const sil = async (ad, sql) => { silinen[ad] = (await q(`with s as (${sql} returning 1) select count(*)::int as n from s`, []))[0].n; };
    await sil("içecek hakkı", `delete from reward_redemptions where customer_id in (${sentetik})`);
    await sil("kampanya olayı", `delete from campaign_events where customer_id in (${sentetik})`);
    await sil("kampanya", "delete from campaigns c where c.campaign_id not like 'KC%' and not exists (select 1 from campaign_events e where e.campaign_id = c.campaign_id)");
    await sil("destek talebi", `delete from tickets where customer_id in (${sentetik})`);
    await sil("etkileşim", `delete from interactions where customer_id in (${sentetik})`);
    await sil("izin", `delete from consents where customer_id in (${sentetik})`);
    await sil("hizmet kalemi", `delete from booking_items where booking_id in (select booking_id from bookings where customer_id in (${sentetik}))`);
    await sil("rezervasyon", `delete from bookings where customer_id in (${sentetik})`);
    await sil("üyelik", `delete from memberships where customer_id in (${sentetik})`);
    await sil("müşteri", "delete from customers where is_synthetic");
    await semayiGuncelle(q);
    await sil("bekleyen olay", "delete from sentetik_akis");
    await yukle(q, veri, ["spaces", "services", "menuItems"], true);
    // Katalogdan çıkan hizmet ve alan (ör. eski etkinlik alanı kiralaması SV09) kullanılmıyorsa silinir.
    // Kimlikler kullanıcıdan değil sabit katalogdan gelir (SV01, SP1 biçiminde), sorguya doğrudan yazılabilir.
    const liste = (kimlikler) => `array[${kimlikler.map((k) => `'${k.replace(/[^A-Z0-9]/g, "")}'`).join(",")}]`;
    await sil("eski hizmet", `delete from services s where not (s.service_id = any(${liste(veri.services.map((s) => s.ServiceID))}))
      and not exists (select 1 from booking_items k where k.service_id = s.service_id)
      and not exists (select 1 from memberships m where m.service_id = s.service_id)
      and not exists (select 1 from reward_redemptions r where r.service_id = s.service_id)`);
    await sil("eski alan", `delete from spaces a where not (a.space_id = any(${liste(veri.spaces.map((s) => s.SpaceID))}))
      and not exists (select 1 from bookings b where b.space_id = a.space_id)
      and not exists (select 1 from services s where s.space_id = a.space_id)`);
    await yukle(q, veri, SIRA.filter((t) => !["spaces", "services", "menuItems"].includes(t)));
    await akisYaz(q, akis);
    return silinen;
  });
}
