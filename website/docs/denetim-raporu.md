# BASE web sitesi: I10 kalite ve erişilebilirlik denetimi

Tarih: 2026-12-01. Kapsam: 12 sayfa (TR kök + `en/`). Sunucu: `py -3 -m http.server 5502`.
Araçlar: `tools/kontrol.py` (statik), grep (iddia taraması), Claude yerleşik tarayıcısı (320 px iframe taraması, gerçek Tab/Enter/Escape/ok tuşları, ağ ve konsol kayıtları).

Tasarım değiştirilmedi. Bulunan tek hata en küçük düzeltmeyle giderildi.

| # | Madde | Beklenen | Gözlenen | Yöntem | Sonuç |
|---|---|---|---|---|---|
| 1 | Bağlantılar, tek `aria-current` | Kırık yerel yol yok; her sayfada kendini gösteren tek `aria-current` | 12 sayfada temiz | `kontrol.py` | Geçti |
| 2 | Header/footer tutarlılığı | 12 sayfada aynı yapı, dil bağlantısı eş sayfaya | Tek kaynak `tools/ortak.py`; denetim temiz | `kontrol.py` (`header_denetle`) | Geçti |
| 3 | Mobil menü klavye/ARIA | Enter açar, `aria-expanded` değişir, Escape kapatıp odağı düğmeye verir | `true` → Escape → `false`, odak `menu-dugme`; açıkken 320 px'te taşma yok | Tarayıcı, 320 px, gerçek tuşlar | Geçti |
| 4 | Hero `<picture>` seçimi | <768 px mobil, ≥768 px masaüstü görseli | 320: `hero-mobile.svg`, 1280: `hero-desktop.svg` | iframe genişlikleri, `currentSrc` | Geçti |
| 5 | Video | Bu sürümde video yok (Furkan'ın kararı) | Yok | — | Kapsam dışı |
| 6 | Filtre ve alan dialog'u | Filtre `aria-pressed`; dialog Enter ile açılır, Escape kapatır, odak tetikleyiciye döner | Açıldı, görsel ve alt dolu, odak kapat düğmesinde; Escape sonrası odak "Konsepti incele: Proje odası" | Tarayıcı, gerçek tuşlar | Geçti (düzeltme sonrası, aşağıda) |
| 7 | Galeri klavye | Enter açar, ok tuşları döngüsel, Escape odağı açan öğeye verir | 9/9 → sağ ok → 1/9; Escape sonrası odak öğe 9 | Tarayıcı, gerçek tuşlar | Geçti |
| 8 | Form hiçbir şey göndermez/saklamaz | Ağ isteği, URL değişimi, depolama yok | Boş gönderimde yalnız hata özeti; URL aynı, localStorage/sessionStorage 0, POST yok; JS'te ağ/depolama API'si yok | Tarayıcı ağ kaydı + `kontrol.py` (`form_denetle`) | Geçti |
| 9 | 320 px'te yatay taşma yok | `scrollWidth ≤ innerWidth`, taşan öğe yok | 12 sayfada taşma yok | 320 px iframe taraması | Geçti |
| 10 | Odak görünürlüğü | Her odaklanabilir öğede görünür odak | 22 Tab adımı: hepsi `:focus-visible`, 2,4 px düz outline; açık zeminde espresso, footer'da kırık beyaz | Tarayıcı, gerçek Tab | Geçti |
| 11 | Alt metinler | Her `img`'de alt, width, height; hero dışı görsellerde `loading="lazy"` | İçerik görselleri temiz; dialog görsellerinde `src` eksikti | 320 px taraması | **Bulgu → düzeltildi** |
| 12 | title / h1 / lang | Her sayfada title, tek h1, doğru lang | 12 sayfada temiz | `kontrol.py` + tarama | Geçti |
| 13 | Konsol hataları | Hata yok | Hata kaydı yok | Tarayıcı konsolu | Geçti |
| 14 | Kontrast (WCAG AA) | Normal metin 4,5:1, büyük metin 3:1 | Görünür metinlerde eşik altı yok | Etkin zemin üzerinden hesaplayan tarama, 12 sayfa | Geçti |
| 15 | Konsept ve "henüz işletme değil" notları | Görsellerde konsept notu; footer'da "BASE henüz açık bir işletme değildir." | Hero figcaption, alanlar/galeri notları, alan dialog'u, footer notu 12 sayfada | grep + tarama | Geçti |
| 16 | Uydurma fiyat, saat, adres, kapasite, rezervasyon yok | Yalnız olumsuzlama ve yer tutucu | Bulunanlar: "Kapasite, fiyat… belirlenmedi", "rezervasyon… oluşturmaz", "[bilgi eklenecek]" | grep (TR/EN anahtar kelimeler, saat biçimi, ₺/TL) | Geçti |

## Bulgu ve düzeltme

- **Gözlenen:** `alanlar.html`, `galeri.html`, `en/spaces.html`, `en/gallery.html` içindeki dialog görselinde (`alan-dialog__gorsel`, `galeri-dialog__gorsel`) `src` yoktu. Görsel açılışta JS ile dolduğu için kullanıcı görmüyordu, ama `img` için `src` HTML standardında zorunlu; doğrulayıcı hata verir.
- **Düzeltme:** Dört dosyada başlangıç `src`'si olarak `assets/images/yer-tutucu/konsept-4x3.svg` eklendi (EN'de `../` ile).
- **Yeniden test:** `kontrol.py` PASS; alan dialog'u açıldığında görsel karttan kopyalandı, alt dolu; galeri döngüsü ve odak dönüşü değişmedi.

## Test edilmeyenler

- **JS kapalı durum:** yalnız yapısal doğrulandı (kartlar HTML'de, filtre ve kart düğmeleri `hidden`, gönder düğmesi `disabled`). Tarayıcıda JS kapatılarak denenmedi.
- **`prefers-reduced-motion`:** token'da süre 0'a iniyor; emülasyonla denenmedi.
- **Gerçek görseller:** henüz yok; tüm görseller SVG yer tutucu. Görseller gelince alt metinler ve dosya boyutu yeniden denetlenmeli.
- **Ekran okuyucu:** NVDA/VoiceOver ile dinlenmedi; ARIA öznitelikleri yapısal olarak denetlendi.
- **Google Fonts erişimi:** dış ağ bağlantısı denetimin kapsamı dışında.

## Not

Yer tutucu SVG üzerindeki yazı iki dilli ("Konsept görsel eklenecek" / "Concept visual to be added"); EN sayfalarda da Türkçe satır görünüyor. Görseller gelince kalkacağı için değiştirilmedi.

---

# v2 denetimi: koyu tema, kaydırmalı sahneler, rezervasyon

Tarih: 2026-12-01. Kapsam: 14 sayfa (7 TR + 7 EN; rezervasyon eklendi). Plan: `docs/uygulama-plani-v2.md`, Görev 8.
Araçlar: `tools/kontrol.py` (statik), grep, Claude yerleşik tarayıcısı (iframe taraması 320 ve 1280 px, gerçek Tab/Enter/Escape/ok tuşları, ağ, depolama ve konsol kaydı). Hareket azaltma ve JS kapalı durum, sayfa betikleri değiştirilerek (`matchMedia` taklidi, `<script>` çıkarma) tarayıcıda denendi.

v1 tablosundaki 4. madde (hero `<picture>`), 8. madde (eski form) ve 15. madde (konsept notları) v2'de geçersizdir: hero yerine dron sahnesi, form yerine rezervasyon geldi; Furkan'ın B kararıyla konsept/prototip etiketleri kaldırıldı.

| # | Madde | Beklenen | Gözlenen | Yöntem | Sonuç |
|---|---|---|---|---|---|
| 1 | Bağlantılar, `aria-current`, header/footer | Kırık yol yok, 14 sayfada aynı yapı, menü 7 öğe | Temiz | `kontrol.py` | Geçti |
| 2 | title / tek h1 / lang | Her sayfada | 28 taramada (14 × 2 genişlik) tek h1 | `kontrol.py` + iframe | Geçti |
| 3 | 320 ve 1280 px'te yatay taşma | `scrollWidth ≤ innerWidth` | 28 taramada taşma yok | iframe taraması | Geçti |
| 4 | Görseller | Her `img`'de alt, src, width/height; kırık görsel yok | Sorun yok | iframe taraması | Geçti |
| 5 | Kontrast (WCAG AA) | Normal 4,5:1, büyük 3:1 | Görünür metinlerde eşik altı yok; en düşük: şerit bağlantısı "Alanı gör" hover'da karamel/yüzey 4,51:1. Görsel üstü metinler (dron, kapanış) ≥0,8 koyu örtü altında | Etkin zemini hesaplayan tarama | Geçti |
| 6 | Mobil menü | Enter açar, Escape kapatır, odak düğmeye döner | `true` → Escape → `false`, odak `menu-dugme`, 320 px'te taşma yok | Gerçek tuşlar | Geçti |
| 7 | Alan dialog'u | Enter açar, odak kapat düğmesinde, Escape sonrası odak tetikleyicide | Geçti; metin şimdiki zaman | Gerçek tuşlar | Geçti |
| 8 | Galeri | Ok tuşu döngüsel, Escape odağı açan öğeye verir | 9/9 → sağ ok → 1/9; odak öğe 9 | Gerçek tuşlar | Geçti |
| 9 | Rezervasyon hiçbir şey göndermez/saklamaz | POST, URL değişimi, depolama, çerez yok | Onay + `BASE-7NKB` kodu, odak onay başlığında; ağda yalnız GET, localStorage/sessionStorage 0, çerez boş; JS'te yasak API yok | Ağ kaydı + `kontrol.py` | Geçti |
| 10 | Tarih alanı yerel saatle | `min` = yerel bugün | `min` 2026-12-01 = yerel bugün | Tarayıcı | Geçti |
| 11 | Dron sahnesi | 3 kare sırayla, yazılar sığar, "Sahneyi geç" Tab ile görünür ve `#kahve`'ye atlar | 1280×800, 390×844, 320×568'de geçti | Görev 5 tarayıcı testi | Geçti |
| 12 | Kahve sahnesi | Dönüş → kapak → kesit → katmanlar + notlar | Üç boyutta geçti; 3D kapalıyken düz ama okunur | Görev 6 tarayıcı testi | Geçti |
| 13 | Hareket azaltma | Sahneler animasyonsuz, son hâl okunur | Dron: alt alta tam ekran paneller; kahve: dolu kesit + 3 not; buhar durur | `matchMedia` taklidi | Geçti (Görev 6'da bulunan hata düzeltildikten sonra) |
| 14 | JS kapalı | Dron kareleri, dolu kesit ve notlar, menü bağlantıları görünür; gönder düğmesi `disabled` | Kareler 3 × 568 px alt alta, notlar görünür, taşma yok | `<script>` çıkarılarak | Geçti |
| 15 | Kaydırma performansı | rAF içinde önce okuma, sonra yazma; döngüde layout'a dokunan yazma yok | `sahne.js` tüm sahneleri ölçüp sonra yazıyor; sahneler yalnız CSS değişkeni yazıyor (transform/opacity) | Kod incelemesi | Geçti |
| 16 | Dil: konsept/prototip/"henüz" yok | Sayfa metni, veri dosyası ve görsel içi metinde yok | SVG yer tutucularda "Konsept görsel eklenecek" vardı | `kontrol.py` (yeni SVG taraması) | **Bulgu → düzeltildi** |
| 17 | Uydurma fiyat, saat, kapasite, istatistik yok | Yalnız form seçenekleri ve yer tutucu | Bulunan yalnız rezervasyon kişi sayısı seçenekleri ("2–4 kişi") ve "[bilgi eklenecek]" | grep (₺/TL, saat biçimi, kapasite, %, öğrenci/üye) | Geçti |
| 18 | Görsel ağırlığı | Ana sayfa makul | Dron kareleri 6 dosya 596 KB (cihaz başına 3 dosya ≈ 300 KB yüklenir), logo PNG 111 KB (her sayfada) | `du` | Geçti, not aşağıda |
| 19 | Konsol | Site kaynaklı hata yok | Site kaynaklı hata yok (görünen tek kayıt denetim sırasındaki `document.write` testinden) | Konsol | Geçti |

## v2 bulgu ve düzeltme

- **Gözlenen:** `assets/images/yer-tutucu/konsept-4x3.svg` (Hakkımızda, Alanlar, Galeri yer tutucusu) ve kullanılmayan `hero-desktop.svg`, `hero-mobile.svg` içinde görünür metin "Konsept görsel eklenecek / Concept visual to be added" duruyordu. B kararıyla (gerçek kafe, konsept etiketi yok) çelişiyordu. `kontrol.py` yalnız HTML'i taradığı için yakalamamıştı.
- **Düzeltme:** Test önce yazıldı (`dil_denetle` artık `assets/images/**/*.svg` içeriğini de tarıyor; 3 dosyada FAIL). Metin "Görsel eklenecek / Image to be added" yapıldı, yorum satırı da güncellendi.
- **Yeniden test:** `kontrol.py` PASS (14 sayfa).
- **Önceki görevlerde bulunup düzeltilenler (kayıt için):** yapışkan header sahnenin altını örtüyordu (`--ust-h`, Görev 5); `sahne.js` hareket azaltmada da değişken yazıyordu (Görev 6); kapak dar ekranda yana taşıyordu (Görev 6); şerit bağlantısı kart başlığına iniyordu, karta taşındı (`#alan-gNN`, Görev 7).

## Öneriler (düzeltilmedi, karar Furkan'ın)

- `hero-desktop.svg` ve `hero-mobile.svg` artık hiçbir sayfada kullanılmıyor; silinebilir.
- Logo PNG 111 KB ve her sayfada yükleniyor; WebP'ye çevrilirse belirgin küçülür. Logo dosyası kullanıcının kaynağı olduğu için dokunulmadı.

## Test edilmeyenler

- **Gerçek cihaz ve Safari:** iOS Safari'de `preserve-3d` ve `svh` davranışı gerçek cihazda denenmedi; Chromium'da 3D kapatılarak düz görünüm denendi.
- **Gerçek işletim sistemi hareket azaltma ayarı:** `matchMedia` taklidiyle denendi, OS ayarıyla değil.
- **Ekran okuyucu:** NVDA/VoiceOver ile dinlenmedi. Canlı sahnede görünmeyen yazılar erişilebilirlik ağacında kalıyor (bilerek); sesli okumadaki deneyim doğrulanmadı.
- **Kaydırma akıcılığı ölçümü:** Performance paneli kullanılmadı; yalnız kod incelemesi.
- **Gerçek alan görselleri:** hâlâ SVG yer tutucu.
- **Google Fonts erişimi:** dış ağ kapsam dışı.
