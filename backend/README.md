# BASE sunucusu

Sitenin formlarını ve CRM'i aynı veritabanına bağlar.

## Bilgisayarda çalıştırma

Node.js 22.18 ya da üstü gerekir. Önce `crm` klasöründe `npm install` ve `npm run build`, sonra bu klasörde:

1. `npm install`
2. `npm run kur`: `.env` dosyasını yazar. CRM giriş bilgisi bu dosyanın içindedir.
3. `npm run tohum`: yerel veritabanını (`.veri/`) kurar ve sentetik kayıtları yükler.
4. `npm run dev`: site http://localhost:5504, CRM http://localhost:5504/admin/

Testler: `npm test` (bellekte ayrı bir veritabanı kullanır, gerçek veriye dokunmaz). Veritabanı denetimi: `npm run dogrula`. Sentetik kayıtları baştan yüklemek (siteden gelenler korunur): `npm run yenile`. Kurulum anından sonraki sentetik olaylar `sentetik_akis` tablosunda bekler ve CRM açıldıkça vakti gelenler işlenir; tarih elle güncellenmez. `.env` içinde `DATABASE_URL` doluysa 3. ve 4. adım yerel dosya yerine Supabase'i kullanır. Yerel veriyi sıfırlamak için sunucuyu durdur, `.veri` klasörünü sil, 3. adımı tekrarla.

## Adresler

| Adres | İş | Giriş |
|---|---|---|
| `POST /api/reservations` | Siteden rezervasyon | Gerekmez |
| `POST /api/contact` | Siteden mesaj | Gerekmez |
| `POST /api/newsletter` | Bülten izni; kişi CRM'e "e-posta izni var" olarak düşer | Gerekmez |
| `/api/session` | Giriş, çıkış | – |
| `GET /api/crm/data` | CRM'in bütün kayıtları | Gerekir |
| `PATCH /api/crm/bookings` | Rezervasyon durumu | Gerekir |
| `PATCH /api/crm/messages` | Mesaj durumu ve sorumlusu | Gerekir |
| `POST /api/crm/messages` | Müşteriye e-postayla cevap | Sahip, vardiya |
| `POST /api/crm/rewards` | İçecek hakkı kullanma | Gerekir |
| `POST`, `PATCH /api/crm/customers` | Müşteri ekleme ve düzenleme | Sahip, vardiya |
| `POST /api/crm/notes` | Müşteriye not | Sahip, vardiya |
| `POST`, `PATCH /api/crm/campaigns` | Kampanya oluşturma ve düzenleme | Sahip, pazarlama |
| `PATCH /api/crm/tickets` | Destek talebinin durumu ve sorumlusu | Sahip, vardiya |

## Yayına hazırlık: hesaplar

Hesapları ve parolaları yalnız hesap sahibi açar. Anahtarlar sohbete ya da GitHub'a yazılmaz; yalnız `.env` dosyasına ve Vercel ayarlarına girilir.

1. **Supabase** (veritabanı): supabase.com'da ücretsiz hesap aç, yeni proje kur, Avrupa bölgesi seç (ör. Frankfurt). Veritabanı parolasını sakla. Projede "Connect" altında "Transaction pooler" adresini kopyala; `.env` içindeki `DATABASE_URL` satırına, parolayı yerine koyarak yapıştır.
2. `npm run tohum`: tabloları Supabase'de kurar, sentetik kayıtları yükler.
3. **Resend** (mesaj e-postası): resend.com'da ücretsiz hesap aç, API anahtarı oluştur. `RESEND_API_KEY`, `MAIL_FROM` ve `MAIL_TO` satırlarını doldur. Alan adı doğrulanmadan Resend yalnız hesabın kendi adresine e-posta gönderir.
   Müşteriye CRM'den cevap göndermek için `npm run posta`: Gmail adresini ve 16 harfli uygulama parolasını sorar, girişi dener, `.env`'ye ve Vercel'e yazar. Var olan veritabanına cevap tablosunu `npm run sema` ekler.
4. **Vercel** (yayın): vercel.com'da GitHub hesabıyla üye ol. Proje GitHub'a yüklendikten sonra bağlanır; `.env` satırları Vercel'de "Environment Variables" bölümüne girilir. Yayın için yeni parola üret: `npm run parola`.

Geçici geliştirme ayarları (yalnız bilgisayarda; Vercel'de yok sayılır): `GIRIS_KAPALI=1` CRM girişini atlar, `YEREL_DB=1` `.env`'de Supabase adresi olsa da yerel veritabanını (`.veri/`) kullanır. Ağ Supabase'in 6543 portunu engellediğinde işe yarar. Yayından önce ikisi de kapalı olmalı.
