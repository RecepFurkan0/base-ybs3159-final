<p align="center"><img src="website/assets/images/base-logo.png" alt="BASE" width="320"></p>

# BASE

BASE, Bandırma'da öğrenciler ve uzaktan çalışanlar için 7/24 açık bir çalışma kafesidir: sessiz masalar, tek kişilik kabinler, ekip odaları ve kahve barı aynı çatı altında.

YBS3159 Üretici Yapay Zeka final projesi. Ziyaretçi siteden yer ayırtır, kayıt aynı veritabanından CRM'e düşer, yapay zekâ asistanı iki tarafa da yardım eder.

## Bağlantılar

| | Adres |
|---|---|
| Canlı site | https://base-coworking-five.vercel.app |
| CRM | https://base-coworking-five.vercel.app/admin/ |
| Tanıtım videosu (2–3 dk) | [docs/video/base-tanitim.mp4](docs/video/base-tanitim.mp4) (2 dk; 22 Aralık 2026 ekranları. Örnek veri sonradan küçültüldü, bu yüzden sayılar canlıdakinden büyüktür) |
| İstem kitapçığı | [docs/istem-kitapcigi.md](docs/istem-kitapcigi.md) · [PDF](docs/istem-kitapcigi.pdf) |
| Mimari ve ER diyagramı | [docs/mimari.md](docs/mimari.md) |
| KPI tanımları | [docs/kpi-tanimlari.md](docs/kpi-tanimlari.md) |

## Ekran görüntüleri

| Ana sayfa, masaüstü | Ana sayfa, mobil | Kafe menüsü, mobil |
|---|---|---|
| ![Ana sayfa, masaüstü](docs/screenshots/ana-sayfa-masaustu.jpg) | <img src="docs/screenshots/ana-sayfa-mobil.jpg" alt="Ana sayfa, mobil" width="220"> | <img src="docs/screenshots/kafe-menusu-mobil.jpg" alt="Kafe menüsü, mobil" width="220"> |

| CRM: Genel Bakış | CRM: Analitik |
|---|---|
| ![CRM Genel Bakış](docs/screenshots/crm-genel-bakis.jpg) | ![CRM Analitik](docs/screenshots/crm-analitik.jpg) |

| CRM: Kat Planı | CRM: Kafe Satışları |
|---|---|
| ![CRM Kat Planı](docs/screenshots/crm-kat-plani.jpg) | ![CRM Kafe Satışları](docs/screenshots/crm-kafe-satislari.jpg) |

**BASE Asistan (Windows uygulaması)**

<img src="docs/screenshots/asistan-uygulamasi.png" alt="BASE Asistan masaüstü uygulaması" width="300"> <img src="ai-app/simge/simge.png" alt="BASE Asistan uygulama simgesi" width="96">

## Teknolojiler ve nedenleri

| Teknoloji | Neden |
|---|---|
| HTML, CSS, sade JavaScript | Site içerik ağırlıklı; çerçeve olmadan hızlı açılıyor. |
| React, TypeScript, Vite | CRM'de çok sayıda ekran aynı veriyi paylaşıyor; bileşenler ve tip denetimi hatayı azaltıyor. |
| three.js | Kat Planı'ndaki 3D kafe doluluğu bir bakışta gösteriyor. |
| Node.js | Site, CRM ve veri üreticisi aynı dili kullanıyor. |
| PostgreSQL (Supabase) | İlişkisel veri, satır güvenliği ve ücretsiz plan. |
| Vercel | Site, CRM ve sunucu tek adresten yayınlanıyor. |
| Resend, Nodemailer | "Bize yaz" mesajını e-posta kutusuna iletiyor; CRM'de yazılan cevabı ve kampanya e-postasını müşteriye gönderiyor. |
| Google Gemini | Asistan için ücretsiz katmanı var; anahtar yalnız sunucuda duruyor. |
| Electron | Asistan kendi simgesiyle Windows uygulaması olarak açılıyor. |

## Bilgisayarda çalıştırma

Node.js 22.18 ya da üstü gerekir. Hesap ya da anahtar gerekmez; veritabanı yerelde kurulur.

1. Depoyu indir ve klasörü aç.
2. CRM'i hazırla:
   ```
   cd crm
   npm install
   npm run build
   ```
3. Sunucuyu kur. Üçüncü komut CRM giriş bilgisini `backend/.env` dosyasına yazar, dördüncüsü veritabanını sentetik kayıtlarla doldurur:
   ```
   cd ../backend
   npm install
   npm run kur
   npm run tohum
   ```
4. Başlat: `npm run dev`
5. Site http://localhost:5504, CRM http://localhost:5504/admin/ adresinde.

İsteğe bağlı: `backend/.env` içine `GEMINI_API_KEY` yazılırsa asistan, `RESEND_API_KEY` yazılırsa e-posta da çalışır. Bütün ayarlar [.env.example](.env.example) dosyasında. Masaüstü uygulaması için `ai-app` klasöründe `npm install`, `npx install-electron`, `npm run ac`.

Testler: `crm` ve `backend` klasörlerinde `npm test`.

## CRM demo hesabı

Yalnız sentetik kayıtları gösterir. Bütün ekranlar açıktır; kayıt değiştiremez, e-posta gönderemez. Siteden gelen gerçek kayıtlar kişisel bilgi içerdiği için bu hesapta görünmez; form–CRM akışı yerel kurulumda denenebilir.

| Rol | E-posta | Parola |
|---|---|---|
| Demo (salt okunur) | `demo@base.test` | `88DQTyG2c4_VgU3j` |

## Ekip

| Üye | Rol | Görevler |
|---|---|---|
| Recep Furkan Mutlu | Proje yöneticisi, CRM ve entegrasyon | Kapsam ve kararlar, CRM ekranları, site–CRM–veritabanı bağlantısı, canlıya alma |
| Ahmet Kerim Naroğlu | Web sitesi ve tasarım | Sayfa tasarımı, rezervasyon akışı, kat planı, kafe menüsü, görseller |
| Berk Rıza Özcan | Veri ve analiz | Veri modeli ve ER diyagramı, sentetik veri, grafikler, RFM, tahmin |
| Mehmet Başan | Yapay zeka, test ve belgeler | Asistanın bilgi dosyaları, istem kitapçığı, test senaryoları, tanıtım videosu |

## Klasörler

| Klasör | İçerik |
|---|---|
| `website/` | Türkçe ve İngilizce site |
| `backend/` | Sunucu uçları, doğrulama, asistan, testler |
| `database/` | SQL şeması, sentetik veri yükleme |
| `crm/` | Yönetim paneli ve sentetik veri üreticisi (sabit seed) |
| `ai-app/` | Asistanın bilgi dosyası, sistem istemleri ve Windows uygulaması |
| `docs/` | İstem kitapçığı ve istemlerin tam kayıtları (`istem-arsivi/`), mimari, KPI tanımları, ekran görüntüleri |

Sitedeki adres, telefon ve fiyatlar proje için uydurulmuştur; e-posta ve Instagram hesabı proje için açılmıştır. "Müşteri 0001" gibi adlandırılan kayıtlar sentetiktir; siteden gelenler CRM'de "Siteden" etiketi taşır. Mekân görselleri yapay zekâ ile üretilmiştir.
