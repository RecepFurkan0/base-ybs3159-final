-- BASE ortak veritabanı (PostgreSQL). Site ve CRM aynı tabloları kullanır.
-- Adlar docs/veri-modeli.md ile aynıdır, yalnız yazımı farklıdır: CustomerID -> customer_id.
-- Para kuruş (tamsayı), an timestamptz, gün date. Boş bir veritabanında bir kez çalıştırılır.

create table customers (
  customer_id text primary key,
  display_name text not null,
  customer_type text not null check (customer_type in ('öğrenci', 'freelancer', 'topluluk', 'ekip')),
  acquisition_channel text not null check (acquisition_channel in ('instagram', 'kampüs', 'tavsiye', 'site', 'topluluk', 'kapıdan')),
  created_at timestamptz not null,
  status text not null check (status in ('aktif', 'arşiv')),
  is_synthetic boolean not null
);

create table spaces (
  space_id text primary key,
  space_name text not null,
  space_type text not null,
  sellable_units int not null check (sellable_units > 0),
  max_people int not null check (max_people > 0),
  active boolean not null
);

create table services (
  service_id text primary key,
  service_name text not null,
  service_type text not null,
  space_id text references spaces,
  unit text not null,
  current_price int not null check (current_price >= 0),
  active boolean not null
);

-- Kafe menüsü: adı ve fiyatı services tablosundadır; kalori yaklaşıktır
create table menu_items (
  service_id text primary key references services on delete cascade,
  category text not null check (category in ('Klasik kahveler', 'Soğuk içecekler', 'Atıştırmalıklar', 'Tuzlular', 'Tatlılar', 'Ekstralar')),
  calories int not null check (calories >= 0),
  milk_choice boolean not null,
  allergens text
);

create table memberships (
  membership_id text primary key,
  customer_id text not null references customers,
  service_id text not null references services,
  start_at date not null,
  end_at date not null check (end_at >= start_at),
  paid_at timestamptz not null,
  price_paid int not null check (price_paid >= 0),
  status text not null check (status in ('aktif', 'sona erdi', 'iptal')),
  renewed_from_id text references memberships,
  cancelled_at timestamptz,
  refund_amount int not null check (refund_amount between 0 and price_paid),
  refunded_at timestamptz
);

create table bookings (
  booking_id text primary key,
  customer_id text not null references customers,
  space_id text references spaces,
  membership_id text references memberships,
  channel text not null check (channel in ('site', 'telefon', 'kapıdan')),
  created_at timestamptz not null,
  start_at timestamptz not null,
  end_at timestamptz check (end_at > start_at),
  units_reserved int not null check (units_reserved >= 0),
  status text not null check (status in ('beklemede', 'onaylandı', 'check-in', 'tamamlandı', 'iptal', 'no-show')),
  cancelled_at timestamptz check ((cancelled_at is not null) = (status = 'iptal')),
  refund_amount int not null check (refund_amount >= 0),
  refunded_at timestamptz
);
create index bookings_space_time on bookings (space_id, start_at, end_at);
create index bookings_customer on bookings (customer_id);

create table booking_items (
  booking_item_id text primary key,
  booking_id text not null references bookings,
  service_id text not null references services,
  quantity int not null check (quantity > 0),
  unit_price_at_sale int not null check (unit_price_at_sale >= 0),
  discount_amount int not null check (discount_amount between 0 and quantity * unit_price_at_sale)
);
create index booking_items_booking on booking_items (booking_id);
create index booking_items_service on booking_items (service_id);

-- Sütlü içecek kaleminde seçilen süt
create table item_milks (
  booking_item_id text primary key references booking_items on delete cascade,
  milk text not null check (milk in ('Tam yağlı süt', 'Yağsız süt', 'Laktozsuz süt', 'Protein süt', 'Yulaf sütü', 'Badem sütü', 'Hindistan cevizi sütü'))
);

create table interactions (
  interaction_id text primary key,
  customer_id text not null references customers,
  interaction_date timestamptz not null,
  channel text not null,
  interaction_type text not null,
  notes text not null
);

create table tickets (
  ticket_id text primary key,
  customer_id text not null references customers,
  booking_id text references bookings,
  category text not null,
  priority text not null,
  status text not null,
  assigned_to text,
  created_at timestamptz not null,
  resolved_at timestamptz
);

create table campaigns (
  campaign_id text primary key,
  campaign_name text not null,
  channel text not null,
  target_segment text,
  start_date date not null,
  end_date date not null,
  budget int not null
);

create table campaign_events (
  event_id text primary key,
  campaign_id text not null references campaigns,
  customer_id text not null references customers,
  event_type text not null,
  event_date timestamptz not null,
  booking_id text references bookings
);

create table consents (
  consent_id text primary key,
  customer_id text not null references customers,
  channel text not null,
  permission_status text not null,
  updated_at timestamptz not null
);

-- ---- Siteden gelen kayıtlar ----

-- İletişim bilgisi ayrı tabloda: yalnız siteden gelen kişilerde bulunur, sentetik müşteride yoktur
create table contacts (
  customer_id text primary key references customers on delete cascade,
  email text not null unique check (email = lower(email)),
  phone text not null,
  privacy_notice_at timestamptz not null
);

create table site_bookings (
  booking_id text primary key references bookings on delete cascade,
  code text not null unique,
  party_size int not null check (party_size between 1 and 12)
);

create table messages (
  message_id text primary key,
  customer_id text references customers on delete set null,
  full_name text not null,
  email text not null,
  subject text not null,
  body text not null,
  status text not null default 'açık' check (status in ('açık', 'işlemde', 'çözüldü')),
  assigned_to text,
  mail_status text not null default 'bekliyor' check (mail_status in ('bekliyor', 'gönderildi', 'hata', 'kapalı')),
  privacy_notice_at timestamptz not null,
  created_at timestamptz not null,
  resolved_at timestamptz check ((resolved_at is not null) = (status = 'çözüldü'))
);

-- CRM'den müşteriye e-postayla gönderilen cevaplar
create table message_replies (
  reply_id text primary key,
  message_id text not null references messages on delete cascade,
  body text not null,
  sent_by text not null,
  mail_status text not null default 'bekliyor' check (mail_status in ('bekliyor', 'gönderildi', 'hata')),
  created_at timestamptz not null
);
create index message_replies_message on message_replies (message_id);

-- CRM'den gönderilen kampanya e-postaları: kişi başına bir satır. Çıkış bağlantısının kodu değil özeti tutulur
create table campaign_emails (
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
);

-- Yalnız kullanılan içecek hakları yazılır; yıldız sayısı rezervasyonlardan hesaplanır
create table reward_redemptions (
  redemption_id text primary key,
  customer_id text not null references customers on delete cascade,
  service_id text not null references services,
  redeemed_at timestamptz not null
);
create index reward_redemptions_customer on reward_redemptions (customer_id);

-- Form ve giriş denemesi sınırı. IP adresi değil, gizli anahtarla karıştırılmış özeti tutulur
create table request_log (
  id bigint generated always as identity primary key,
  key text not null,
  at timestamptz not null default now()
);
create index request_log_key on request_log (key, at);

-- Vakti gelmemiş sentetik kayıtlar: her satır, bir kaydın o andan sonraki hali (lib/akis.js işler)
create table sentetik_akis (
  sira int primary key,
  zaman timestamptz not null,
  tablo text not null,
  kimlik text not null,
  onceki text,
  satir jsonb not null
);
create index sentetik_akis_zaman on sentetik_akis (zaman);

create sequence site_no;

-- Supabase bu tabloları tarayıcıya açık bir adresten de sunar. Satır güvenliği açık ve
-- izin kuralı yok: o adresten hiçbir kayıt okunamaz, yalnız sunucu bağlantısı erişir.
alter table customers enable row level security;
alter table spaces enable row level security;
alter table services enable row level security;
alter table memberships enable row level security;
alter table bookings enable row level security;
alter table booking_items enable row level security;
alter table menu_items enable row level security;
alter table item_milks enable row level security;
alter table interactions enable row level security;
alter table tickets enable row level security;
alter table campaigns enable row level security;
alter table campaign_events enable row level security;
alter table consents enable row level security;
alter table contacts enable row level security;
alter table site_bookings enable row level security;
alter table messages enable row level security;
alter table message_replies enable row level security;
alter table campaign_emails enable row level security;
alter table reward_redemptions enable row level security;
alter table request_log enable row level security;
alter table sentetik_akis enable row level security;

-- Supabase'de kampanya üyeleri: e-posta izni olan gerçek kişiler. Listeden çıkan kendiliğinden düşer. Tarayıcı anahtarıyla (anon) okunamaz
create view kampanya_uyeleri with (security_invoker = true) as
  select c.display_name as ad, t.email as e_posta, c.customer_type as musteri_tipi, i.updated_at as izin_tarihi,
    (select count(*)::int from campaign_emails e where e.customer_id = c.customer_id and e.mail_status = 'gönderildi') as aldigi_kampanya,
    (select max(e.created_at) from campaign_emails e where e.customer_id = c.customer_id and e.mail_status = 'gönderildi') as son_gonderim
  from consents i join customers c using (customer_id) join contacts t using (customer_id)
  where i.channel = 'e-posta' and i.permission_status = 'izinli' and c.status = 'aktif' and not c.is_synthetic
  order by i.updated_at desc;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on kampanya_uyeleri from anon, authenticated; end if;
end $$;
