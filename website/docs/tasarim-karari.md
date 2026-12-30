# BASE web sitesi — tasarım kararı

Tarih: 2026-12-01 · Durum: onay bekliyor

## Amaç ve gerekçe

Hafta 9 case study için BASE'in altı sayfalı, iki dilli tanıtım sitesi. BASE, Bandırma'da öğrenciler, topluluklar, freelancerlar ve proje ekipleri için sessiz çalışma, ekip çalışması ve mola alanlarını bir araya getirmesi **planlanan** bir çalışma-kafe girişimidir. Site konsepti anlatır, alanları tanıtır ve ilgilenen kişiye ön talep formu prototipi sunar. Ders 10'da öğretim elemanına sunulacak.

## Hedefler

- Ziyaretçi ilk ekranda BASE'in ne olduğunu, ne planladığını ve ne yapabileceğini anlar.
- Türkçe ve İngilizce eşdeğer içerik.
- Mobil öncelikli; 360 px'te yatay kaydırma yok.
- Anlamsal HTML, WCAG AA kontrast (normal metin ≥ 4,5:1), klavye erişimi, görünür odak, `prefers-reduced-motion`.
- Yalnız vanilla HTML/CSS/JS; Baseline Widely available özellikler.

## Hedef dışı

- Gerçek rezervasyon, ödeme, form gönderimi, veri kaydı.
- Menü, fiyat, kapasite, saat, adres, telefon, açılış tarihi.
- Framework (React, Vue, Next.js), SPA, harici kütüphane.

## Başarısızlık sayılır (çalışsa bile)

- BASE açık bir işletme gibi görünürse.
- AI görselleri gerçek mekân fotoğrafı gibi sunulursa.
- Sayfa "yapay zeka şablonu" gibi görünürse (jenerik hero + üç ikon kartı + mor gradyan).
- Logo yeniden çizilir, esnetilir ya da rengi değişirse.

## Kısıtlar

- Kaynak istemler: `istemler.md` (I01–I10, ORTAK KISITLAR geçerli).
- Logo: `assets/images/base-logo.png` (926×219, orijinal, değiştirilmez).
- Renkler: espresso `#493125`, karamel `#B7784A`, krem `#EAD8BF`, terracotta `#BD7058`, açık yüzey için kırık beyaz. Karamel/terracotta küçük metinde yalnız ölçülen kontrast ≥ 4,5:1 ise.
- Font yönü: başlık DM Serif Display veya Playfair Display, gövde DM Sans; Türkçe karakter desteği doğrulanır.
- Görsel yön: Warm Creative Workspace Editorial.
- Yeni skill/paket kurulmaz. Yüklü olanlar kullanılır: `frontend-design`, `ui-ux-pro-max`.

## Yaklaşımlar

| Yol | Ne | Artı | Eksi |
|---|---|---|---|
| **A · Ayrı sayfalar (seçildi)** | TR kökte, EN `en/` altında; 12 HTML | JS'siz çalışır, doğru `lang`, `hreflang`, MPA kısıtına uyar | Header/footer 12 dosyada elle eşitlenir |
| B · JS ile metin değişimi | 6 HTML + sözlük | Az dosya | JS yoksa EN yok; SEO ve `lang` zayıf |
| C · İki dil aynı sayfada | 6 HTML | Basit | Sayfalar iki kat uzun, mobilde okunmaz |

Seçen: Furkan (2026-12-01). Gerekçe: erişilebilirlik ve standart çıtasına en uygun yol.

## Kararlaştırılanlar

- **Dil:** Türkçe + İngilizce, yol A.
- **Site haritası:**

| Türkçe | İngilizce |
|---|---|
| `index.html` — Ana Sayfa | `en/index.html` — Home |
| `hakkimizda.html` — Hakkımızda | `en/about.html` — About |
| `alanlar.html` — Alanlar | `en/spaces.html` — Spaces |
| `topluluk.html` — Topluluk ve Ekipler | `en/community.html` — Community & Teams |
| `galeri.html` — Galeri | `en/gallery.html` — Gallery |
| `iletisim.html` — İletişim ve Ön Talep | `en/contact.html` — Contact & Interest |

- **Dil bağlantısı:** Her sayfanın header'ında karşı dildeki eş sayfaya giden bağlantı (`hreflang`, `lang` öznitelikli). Her `<head>` içinde iki yönlü `<link rel="alternate" hreflang>`.
- **Paylaşılan dosyalar:** Tek `css/tokens.css`, `css/style.css`; JS dosyaları dil metnini HTML'den ya da `document.documentElement.lang`'a göre seçer.
- **CTA:** Birincil "Alanları Keşfet / Explore the Spaces" → alanlar; ikincil "Ön Talep Bırak / Leave a Note of Interest" → iletişim.
- **Form:** Hiçbir yere göndermez, kaydetmez; gönderimde "Bu bir ders projesi prototipidir; bilgileriniz gönderilmedi ve kaydedilmedi." (EN karşılığı).
- **Görseller:** Gelene kadar "konsept görsel" etiketli yer tutucu. Eksik içerik `[bilgi eklenecek]` / `[to be added]`.

## Çalışma yöntemi

Her seferinde tek adım; adım sonunda 3-4 cümlelik özet, kullanılan araçlar ve onay beklenir. Açık tasarım kararında 2-3 seçenek + öneri + "Sen karar ver".

Adım sırası (`istemler.md` ile aynı): I01 tasarım sistemi ve 12 sayfa iskeleti → I02 header → I03 mobil menü → I04 hero → I05 hakkımızda → I06 alanlar → I07 galeri → I08 form → I09 footer → I10 denetim. Topluluk sayfası içeriği istemlerde ayrı adım değil; I06 ile I07 arasında ayrı adım olarak eklenir.

## Adımlarda Furkan'a sorulacak açık kararlar

- Başlık fontu: DM Serif Display mi Playfair Display mi (I01).
- Ana zemin: krem mi kırık beyaz mı (I01).
- Hero yerleşimi ve metin seçeneği (I04).
- Topluluk sayfasının içerik bölümleri (topluluk adımı).
- Hero videosu kullanılacak mı (V01, isteğe bağlı).

## Claude'un verdiği kararlar (itiraz edilebilir)

- İngilizce dosya adları İngilizce (`about.html` vb.); Türkçe adların kopyası değil.
- Fontlar Google Fonts `<link>` ile yüklenir (kütüphane değil, kurulum yok); `display=swap`, sistem yedek fontu tanımlı.
- İngilizce metinler Türkçe metinden çevrilir; yeni iddia eklenmez.

## Yapıcıya bırakılanlar

Token adları, CSS mimarisi, kırılım noktası değerleri (980 px menü eşiği sabit), dosya içi kod düzeni.
