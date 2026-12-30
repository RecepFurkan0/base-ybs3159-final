# BASE v2 modern yeniden tasarım: uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** BASE sitesini koyu, sinematik, 7/24 açık bir coworking kafe sitesine dönüştürmek: kaydırmalı dron ve kahve sahneleri, ayrı rezervasyon sayfası.

**Architecture:** Vanilla MPA (TR kökte, EN `en/` altında) korunur. Ortak parçalar yine `tools/ortak.py` ve `tools/alanlar.py` ile üretilir. Kaydırma sahneleri `position: sticky` + tek bir ortak ilerleme yardımcısı (`js/sahne.js`) ile çalışır; her sahne CSS'e `--p` (0–1) değişkeni verir.

**Tech Stack:** HTML, CSS (custom properties), vanilla JS (defer), Python stdlib (`tools/*.py`), ffmpeg (kare çıkarma, libwebp).

**Spec:** `docs/tasarim-karari-v2.md`

## Global Constraints

- Kod `Masaüstü\website` içinde; vault'a kod yazılmaz.
- Kütüphane yok (three.js, GSAP vb. yok). Baseline Widely available; `animation-timeline` kullanılmaz.
- Mobil öncelikli; 320 ve 360 px'te yatay kaydırma yok. WCAG AA kontrast; klavye; görünür odak; `prefers-reduced-motion`.
- Form ağ isteği, depolama, çerez kullanmaz (`fetch(`, `XMLHttpRequest`, `localStorage`, `sessionStorage`, `indexedDB`, `sendBeacon`, `document.cookie` yasak).
- Fiyat, adres, telefon, kapasite uydurulmaz; yer tutucu kalır. İstatistik yok.
- BASE açık bir kafe gibi anlatılır; 7/24 açık. "Planlanan konsept", "henüz işletme değil", "prototip" ifadeleri kalkar.
- Logo `assets/images/base-logo.png` değiştirilmez.
- Fontlar: Bricolage Grotesque (başlık), DM Sans (gövde).
- Rezervasyon dilimleri: sabah, öğleden sonra, akşam, gece (EN: morning, afternoon, evening, night).
- Her görevden sonra dur, Furkan'a 3-4 cümle özet ver, onay bekle; açık tasarım kararında 2-3 seçenek + öneri.

## Review Focus

1. **Hareket azaltma açık:** dron ve kahve sahneleri animasyonsuz, tüm kareler ve katman notları okunur sırada görünür. → Görev 5 ve 6 tarayıcı adımı.
2. **JS kapalı:** dron sahnesinin ilk karesi ve metni, kahvenin dolu kesiti ve notları, rezervasyon formunun alanları görünür; gönder düğmesi `disabled`. → Görev 2, 5, 6.
3. **Klavye ile uzun sahneler:** Tab ile sahne içinde sıkışma yok; her sahnenin başında "Sahneyi geç" bağlantısı bir sonraki bölüme atlar. → Görev 5.
4. **Mobil tarayıcı adres çubuğu:** sticky sahne yüksekliği `100svh`; 320×568 ve 390×844'te sahne kırpılmaz, taşma yok. → Görev 5, 6, 8.
5. **Tarih alanı:** en erken tarih yerel saatle bugün (UTC değil); geçmiş tarih hata verir. → Görev 2.

---

### Görev 1: Koyu tema ve tipografi

**Files:**
- Modify: `css/tokens.css` (renk rolleri, `--font-baslik`)
- Modify: `css/style.css` (açık zemine bağlı kurallar, footer plaka)
- Modify: 12 sayfanın `<head>` font bağlantısı
- Modify/Test: `tools/kontrol.py` (`PALET`, `tema_denetle()`)

**Interfaces:**
- Produces: token adları değişmez (`--zemin`, `--zemin-bant`, `--metin`, `--metin-ikincil`, `--vurgu`, `--odak`, `--font-baslik`); yalnız değerleri koyu temaya döner. Yeni: `--zemin-yuzey` (kart/yüzey tonu).

- [ ] **Adım 1: Testi yaz.** `tema_denetle()`: her sayfanın `<head>`'inde `family=Bricolage+Grotesque` ve `family=DM+Sans` geçer; `DM+Serif+Display` geçmez. `PALET`'e `gece: #1A1210`, `yuzey: #2A1D17` eklenir. Kontrast testi: `oran(krem, gece) >= 4.5`, `oran(metin-ikincil, gece) >= 4.5`, `oran(krem, yuzey) >= 4.5`.
- [ ] **Adım 2:** `py -3 tools/kontrol.py` → font hatası ile FAIL.
- [ ] **Adım 3:** Uygula. `--zemin: #1A1210`, `--zemin-bant`/`--zemin-yuzey: #2A1D17`, `--metin: #EAD8BF`, `--metin-ikincil` ≥4,5:1 olacak krem tonu (ölç, tabloya yaz), `--odak: #EAD8BF`. Font bağlantısı: `family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=DM+Sans:...`. Logo koyu zeminde okunmuyorsa header'da da v1 footer'ındaki krem plaka kullanılır (tarayıcıda bak, karar ver).
- [ ] **Adım 4:** `py -3 tools/kontrol.py` → PASS; `--kontrast` tablosu `docs/design-system.md`'ye işlenir.
- [ ] **Adım 5:** Tarayıcı: 12 sayfa 320 px tarama (taşma, kontrast taraması v1'deki betikle). Furkan'a ekran görüntüsü.

### Görev 2: Rezervasyon sayfası ve menü

**Files:**
- Create: `rezervasyon.html`, `en/reservation.html`, `js/rezervasyon.js`
- Modify: `tools/kontrol.py` (`PAGES` 7. çift; `header_denetle` 7 menü bağlantısı, CTA rezervasyona; `rezervasyon_denetle()`), `tools/ortak.py` (`MENU`, `METIN['cta']`, CTA hedefi `PAGES[6]`), `css/style.css`

**Interfaces:**
- Produces: `PAGES[6] == ("rezervasyon.html", "en/reservation.html")`. Form `id="rezervasyon"`, alan adları `alan`, `tarih`, `dilim`, `kisi`, `ad`, `iletisim`. Onay bölümü `id="rez-onay"` (`hidden`), kod alanı `id="rez-kod"`. Durum bölgesi `id="rez-ozet"` `aria-live="polite"`.
- Menü sırası: Ana Sayfa, Hakkımızda, Alanlar, Topluluk ve Ekipler, Galeri, Rezervasyon, İletişim. CTA metni: "Rezervasyon Yap" / "Book a Table".

- [ ] **Adım 1: Testi yaz.** `rezervasyon_denetle()`: iki sayfada form var, `action`/`method="post"` yok, submit `disabled`, `aria-live="polite"` var, altı `name` var, `dilim` için dört radyo değeri `sabah`, `ogleden-sonra`, `aksam`, `gece`; `js/rezervasyon.js` yasak API içermez. `header_denetle`: 7 `site-menu__link`, CTA `href` rezervasyon sayfası. Footer: 7 `site-alt__link`.
- [ ] **Adım 2:** `py -3 tools/kontrol.py` → FAIL (sayfa yok).
- [ ] **Adım 3:** Sayfaları yaz, `py -3 tools/ortak.py` çalıştır. `js/rezervasyon.js`: submit'i etkinleştir; her submit'te `preventDefault`; doğrulama (alan, tarih ≥ yerel bugün, dilim, ad, iletişim e-posta ya da ≥10 haneli telefon); hatada v1 deseni (özet, `aria-invalid`, ilk hataya odak). Başarıda form `hidden`, `#rez-onay` görünür, özet satırları ve `BASE-` + 4 karakter kod (`crypto.getRandomValues`, karakter kümesi `ABCDEFGHJKMNPQRSTUVWXYZ23456789`), odak onay başlığına. "Yeni rezervasyon" düğmesi formu sıfırlayıp geri getirir. `tarih` alanının `min`'i JS ile yerel tarihten (`getFullYear/Month/Date`) yazılır.
- [ ] **Adım 4:** `py -3 tools/kontrol.py` → PASS.
- [ ] **Adım 5:** Tarayıcı (320 px ve masaüstü): boş gönderim → hata özeti; dün tarihi → tarih hatası; geçerli gönderim → onay + kod; ağ kaydında POST yok, `localStorage.length === 0`, URL değişmez; Escape/Tab akışı.

### Görev 3: İletişim sadeleşir, dil şimdiki zamana döner

**Files:**
- Modify: `iletisim.html`, `en/contact.html` (form kaldırılır), `js/validation.js` (silinir), `hakkimizda.html`, `en/about.html`, `topluluk.html`, `en/community.html`, `galeri.html`, `en/gallery.html`, `alanlar.html`, `en/spaces.html`
- Modify: `tools/alanlar.py` (kart etiketi ve dialog notu), `js/alanlar-data.js` (metinler şimdiki zaman), `tools/ortak.py` (`F_METIN`: `iletisim_not` → "7/24 açık", telif satırı), `tools/kontrol.py` (`form_denetle` kaldırılır, `alanlar_denetle`/`galeri_denetle` etiket kontrolü yerine yasak ifade kontrolü)

**Interfaces:**
- Consumes: Görev 2'deki `rezervasyon_denetle()` form denetiminin yerini alır.
- Produces: `dil_denetle()`: 14 sayfada `planlan`, `konsept`, `henüz`, `prototip`, `planned`, `concept`, `not an operating`, `prototype` geçmez (büyük/küçük harf duyarsız, yalnız görünür metin; HTML yorumları hariç).

- [ ] **Adım 1: Testi yaz.** `dil_denetle()` yukarıdaki gibi; `alanlar_denetle()` 9 kart ve 3×3 kategoriyi denetlemeye devam eder ama etiket aramaz; `galeri_denetle()` not aramaz.
- [ ] **Adım 2:** `py -3 tools/kontrol.py` → yasak ifade hatalarıyla FAIL.
- [ ] **Adım 3:** Metinleri yeniden yaz (TR ve EN), `py -3 tools/alanlar.py` ve `py -3 tools/ortak.py` çalıştır. İletişim: 7/24 açık bilgisi, adres/e-posta/telefon yer tutucu, sosyal medya yer tutucu, rezervasyona bağlantı. Topluluk'taki "Pilotu birlikte tasarlayalım" çağrısı "Ekibinle gel" gibi rezervasyona bağlanan bir çağrıya döner.
- [ ] **Adım 4:** `py -3 tools/kontrol.py` → PASS.
- [ ] **Adım 5:** Tarayıcı: Alanlar filtre/dialog ve Galeri dialog'u hâlâ çalışır (v1 testleri).

### Görev 4: Dron kareleri

**Files:**
- Create: `assets/images/dron/masa-genis.webp`, `masa-dar.webp`, `ic-genis.webp`, `ic-dar.webp`, `dis-genis.webp`, `dis-dar.webp`
- Create: `tools/kareler.py` (ffmpeg ile kare çıkarma; zaman damgaları ve kırpım burada sabit)

**Interfaces:**
- Produces: `genis` 1600×900 (16:9), `dar` 800×1200 (2:3, mobil). Her biri ≤ 250 KB WebP.

- [ ] **Adım 1:** Filmden 1 sn aralıkla küçük kare tablosu çıkar; altyazısız (ya da altyazısı alt %15 kırpımıyla atılabilen) masa, iç mekân, dış cephe karelerini seç; zaman damgalarını `tools/kareler.py`'ye yaz.
- [ ] **Adım 2:** `py -3 tools/kareler.py` → altı dosya; boyut ve ölçü kontrolünü betik yazdırır.
- [ ] **Adım 3:** Kareleri aç ve bak: altyazı kalıntısı yok, mobil kırpımda konu (laptop, tabela) görünür. Furkan'a üç kareyi göster.

### Görev 5: Dron sahnesi (ana sayfa)

**Files:**
- Create: `js/sahne.js`, `js/dron.js`
- Modify: `index.html`, `en/index.html` (hero yerine sahne), `css/style.css`, `tools/kontrol.py` (`sahne_denetle()`)

**Interfaces:**
- Produces: `js/sahne.js` → `window.BASE_SAHNE.izle(el, cb)`: `el` sticky sahnenin dış kabı; kaydırmada `cb(p)` çağırır, `p` 0–1; ayrıca `el.style.setProperty('--p', p)`. `prefers-reduced-motion: reduce` ise hiç çağırmaz ve `el` üzerine `data-sabit` koyar.
- Sahne HTML: `<section class="sahne sahne--dron" data-kareler='[...]'>` içinde üç `<figure class="sahne__kare">` (her biri `<picture>`, `genis`/`dar` kaynak, alt metin) ve her karenin metni. İlk kare `fetchpriority="high"`, diğerleri `loading="lazy"`. Sahneden önce `<a class="sahne__gec" href="#kahve">Sahneyi geç</a>`.
- Aşama 2 kancası: `data-kareler` bir dizi URL listesi taşırsa `dron.js` `<canvas>`'a kare çizer; yoksa üç `figure` arasında ölçek + geçiş yapar.

- [ ] **Adım 1: Testi yaz.** `sahne_denetle()`: iki ana sayfada `sahne--dron` bölümü, 3 `sahne__kare`, her `img`'de alt/width/height, `sahne__gec` bağlantısı ve hedef kimliği var, h1 sahne içinde.
- [ ] **Adım 2:** `py -3 tools/kontrol.py` → FAIL.
- [ ] **Furkan'ın eki (2026-12-01):** Görseller ekranı tamamen kaplar (`object-fit: cover`, oran korunur, `100svh`). Kaydırdıkça masadan uzaklaşıp dışarı çıkan kısa bir kafe tanıtım filmi gibi akar. Yazılar görüntüyle eşzamanlı, uygun anda belirip kaybolur (masa: davet sözü; iç mekân: alanlar; dış cephe: 7/24 ve rezervasyon çağrısı). Yazı okunurluğu için görüntünün yazı tarafında koyu degrade, metin kontrastı ≥4,5:1 ölçülür.
- [ ] **Adım 3:** Uygula. Sahne kabı yüksekliği `300svh`, iç `position: sticky; top: 0; height: 100svh; overflow: clip`. Kare geçişi: her kare için yerel ilerleme `q`; `transform: scale(1.35 - 0.35*q)`, sonraki kareye `opacity` geçişi. Metinler aşamaya göre `opacity`. JS yokken ve `data-sabit` varken kareler alt alta, normal akışta.
- [ ] **Adım 4:** `py -3 tools/kontrol.py` → PASS.
- [ ] **Adım 5:** Tarayıcı: 320×568, 390×844, 1280×800'de kaydır; üç aşama sırayla, taşma yok, konsol temiz. Hareket azaltma (CSS'te `@media` dalı + JS dalı) emülasyonla ya da `matchMedia` taklidiyle doğrulanır. "Sahneyi geç" Tab ile ilk odak sonrası erişilir ve kahve bölümüne atlar.

### Görev 6: Kahve sahnesi

**Files:**
- Create: `js/kahve.js`
- Modify: `index.html`, `en/index.html`, `css/style.css`, `tools/kontrol.py` (`sahne_denetle()` genişler)

**Interfaces:**
- Consumes: `BASE_SAHNE.izle(el, cb)` (Görev 5).
- Produces: `<section class="sahne sahne--kahve" id="kahve">`; bardak işaretlemesi prototipten (`.bardak`, `.bardak__kapak`, `.bardak__buhar`, `.bardak__logo`), kesit `.bardak__kesit` içinde üç `.katman` (`--espresso`, `--sut`, `--kopuk`); notlar `<ol class="kahve__notlar">` içinde üç `<li>` (HTML'de, JS'siz okunur).

- [ ] **Adım 1: Testi yaz.** `sahne_denetle()`: iki sayfada `sahne--kahve`, `id="kahve"`, üç `katman`, üç not maddesi, bardak logosu `img` alt metinli.
- [ ] **Adım 2:** `py -3 tools/kontrol.py` → FAIL.
- [ ] **Adım 3:** Uygula. `--p` aralıkları: 0–0,25 dönüş (`rotateY`), 0,25–0,45 kapak açılır + buhar, 0,45–0,6 bardak gövdesi saydamlaşır (kesit), 0,6–1 katmanlar sırayla dolar (`scaleY`, alttan) ve eşleşen not belirir. Buhar animasyonu hareket azaltmada kapalı. Fiyat yok; not metinleri genel tat tarifleri.
- [ ] **Adım 4:** `py -3 tools/kontrol.py` → PASS.
- [ ] **Adım 5:** Tarayıcı: üç genişlikte aşamalar; hareket azaltma ve JS yokken dolu kesit + liste; Safari'ye özgü `preserve-3d` sorunu için bardak 3D yerine 2D'ye düşerse de okunur (Chromium'da `transform-style` kapatılarak bakılır).

### Görev 7: Alanlar şeridi ve kapanış

**Files:**
- Modify: `index.html`, `en/index.html`, `css/style.css`, `tools/kontrol.py`

**Interfaces:**
- Produces: `<section class="serit" aria-labelledby="serit-baslik">` üç kategori bağlantısı (`alanlar.html#...` filtre için `?k=FOCUS` yerine kart kimliklerine bağlantı); kapanış bölümü dış cephe karesi (`dis-genis/dar`) + "Masanı ayırt" düğmesi → `rezervasyon.html`.

- [ ] **Adım 1: Testi yaz.** İki ana sayfada `serit` 3 bağlantı, kapanışta rezervasyon sayfasına giden `dugme--ana`.
- [ ] **Adım 2:** FAIL. **Adım 3:** Uygula. **Adım 4:** PASS.
- [ ] **Adım 5:** Tarayıcı: 320 px taşma yok, bağlantılar doğru karta iner.

### Görev 8: v2 kalite denetimi

**Files:**
- Modify: `docs/denetim-raporu.md` (v2 bölümü)

- [ ] **Adım 1:** v1'in 16 maddesini 14 sayfada tekrar çalıştır (`kontrol.py`, 320 px iframe taraması, gerçek Tab/Enter/Escape, ağ ve konsol kaydı, kontrast).
- [ ] **Adım 2:** Ek maddeler: Review Focus'taki beş durum; sahnelerde kaydırma akıcılığı (Performance paneli olmadan, `requestAnimationFrame` içinde layout okuması olmadığını kodda kontrol); toplam görsel ağırlığı.
- [ ] **Adım 3:** Bulguları en küçük düzeltmeyle gider, yeniden test et, raporu yaz. Test edilmeyenleri açıkça listele.
