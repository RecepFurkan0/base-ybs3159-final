# BASE web sitesi — uygulama planı

> **Uygulama:** Claude bu oturumda görevleri kendisi uygular (native). Her görev bitince durur, 3-4 cümle özet + kullanılan araçlar yazar ve Furkan'ın onayını bekler. Açık tasarım kararında 2-3 seçenek + öneri + "Sen karar ver" sunar.

**Hedef:** BASE için 12 sayfalık (6 TR + 6 EN), erişilebilir, kütüphanesiz tanıtım sitesi.

**Mimari:** Bağımsız HTML sayfaları (MPA). TR kökte, EN `en/` altında. Tek `css/tokens.css` + `css/style.css`; sayfa davranışları ayrı küçük JS dosyalarında. Metin HTML'de durur; JS yalnız davranış ekler.

**Teknoloji:** HTML, CSS (custom properties, grid, `clamp()`, `:focus-visible`), vanilla JS, yerel `<dialog>`, `<picture>`. Google Fonts `<link>`. Doğrulama: `tools/kontrol.py` (yalnız Python standart kütüphanesi) + uygulama içi tarayıcı.

**Spec:** `docs/tasarim-karari.md` · Kaynak istemler: `istemler.md`

## Genel kısıtlar

- `istemler.md` → ORTAK KISITLAR her görevde geçerli.
- Renkler: espresso `#493125`, karamel `#B7784A`, krem `#EAD8BF`, terracotta `#BD7058`, kırık beyaz yüzey.
- Normal metin kontrastı ≥ 4,5:1; büyük metin ve UI ≥ 3:1.
- 360 px'te yatay kaydırma yok; mobil menü eşiği 980 px.
- Logo `assets/images/base-logo.png` değiştirilmez (926×219 oranı korunur).
- Uydurma işletme bilgisi yok; eksikler `[bilgi eklenecek]` / `[to be added]`.
- Form veriyi göndermez ve kaydetmez (`fetch`, `localStorage`, `sessionStorage`, `action` yok).
- Yeni skill/paket kurulmaz.

## Dosya yapısı

| Dosya | Görev |
|---|---|
| `index.html`, `hakkimizda.html`, `alanlar.html`, `topluluk.html`, `galeri.html`, `iletisim.html` | TR sayfalar |
| `en/index.html`, `en/about.html`, `en/spaces.html`, `en/community.html`, `en/gallery.html`, `en/contact.html` | EN sayfalar |
| `css/tokens.css` | Renk, font, boşluk, radius, gölge, kırılım değişkenleri |
| `css/style.css` | Bileşen ve yerleşim stilleri |
| `js/main.js` | Mobil menü |
| `js/alanlar-data.js` | 9 konsept kartı verisi (TR+EN alanları) |
| `js/alanlar.js` | Kart render, filtre, ayrıntı dialog'u |
| `js/galeri.js` | Galeri dialog'u, önceki/sonraki, ok tuşları |
| `js/validation.js` | Form doğrulama, demo mesajı |
| `tools/kontrol.py` | Statik denetim betiği |
| `docs/brand-brief.md`, `docs/design-system.md`, `docs/design-dna.json` | Marka ve sistem belgeleri |

## Sayfa eşleşmesi (tüm görevlerde)

`PAGES = [("index.html","en/index.html"), ("hakkimizda.html","en/about.html"), ("alanlar.html","en/spaces.html"), ("topluluk.html","en/community.html"), ("galeri.html","en/gallery.html"), ("iletisim.html","en/contact.html")]`

## Gözden geçirmede dikkat

1. **Dil düğmesi eş sayfaya gitmeli:** `en/about.html` üzerindeki "Türkçe" bağlantısı `../hakkimizda.html`'e gider, ana sayfaya değil. → Görev 2 kontrolü.
2. **`en/` altındaki göreli yollar:** CSS, JS, logo ve görseller `../` ile çözülmeli; aksi hâlde EN sayfalar stilsiz açılır. → Görev 1 kontrolü (her `href`/`src` hedefi diskte var).
3. **Uzun Türkçe/İngilizce kelimeler 360 px'te taşmamalı** ("Ekiplerimizle", "Community & Teams" butonda). → Her görevde tarayıcıda 360 px genişlik kontrolü.
4. **JS kapalıyken** alanlar sayfası boş kalmamalı: `<noscript>` notu ya da kartlar HTML'de. → Görev 6.
5. **Formda Enter ile gönderim** de demo mesajı vermeli, sayfa yenilenmemeli. → Görev 8.

---

### Görev 1: Tasarım sistemi + 12 sayfa iskeleti (I01)

**Önce sorulacak:** başlık fontu (DM Serif Display / Playfair Display), ana zemin (krem / kırık beyaz).

**Dosyalar:** `tools/kontrol.py`, `css/tokens.css`, `css/style.css`, `js/main.js` (boş iskelet), 12 HTML, `docs/brand-brief.md`, `docs/design-system.md`, `docs/design-dna.json`.

- [ ] `tools/kontrol.py` yaz. Her HTML için kontrol eder: `<html lang>` TR sayfada `tr`, EN'de `en`; tek `<h1>`; tek `<main>`; boş olmayan `<title>` ve `meta description`; her yerel `href`/`src` hedefi diskte var; iki yönlü `hreflang` alternatifleri; `href="#"` yok. Çıkış kodu hata varsa 1.
- [ ] Çalıştır: `py -3 tools/kontrol.py` → dosyalar yok diye FAIL.
- [ ] Token, temel stil ve 12 iskelet sayfayı yaz; her sayfada boş header/footer yer tutucusu ve `[bilgi eklenecek]` içerikli tek h1.
- [ ] Kontrast tablosunu `docs/design-system.md`'ye yaz (her metin/zemin çifti için oran, WCAG göreli parlaklık formülüyle `kontrol.py --kontrast` alt komutunda hesaplanır).
- [ ] `py -3 tools/kontrol.py` → PASS. Tarayıcıda `index.html` ve `en/index.html` stilli açılıyor.

### Görev 2: Header, navigasyon, dil bağlantısı (I02)

**Tüketir:** Görev 1 token ve sayfaları.

- [ ] `kontrol.py`'ye ekle: her sayfada tam bir `aria-current="page"` ve o bağlantının hedefi sayfanın kendisi; dil bağlantısı `PAGES` eşine gidiyor ve `hreflang`/`lang` taşıyor; CTA hedefi `iletisim.html` / `contact.html`.
- [ ] FAIL gör → header'ı 12 sayfaya uygula → PASS.

### Görev 3: Mobil menü (I03)

**Üretir:** `js/main.js` → menü düğmesi `#menu-dugme`, panel `#ana-menu`.

- [ ] Tarayıcı senaryoları (979 px ve 981 px): düğme görünürlüğü; `aria-expanded` = panel görünürlüğü; Escape kapatır ve odak düğmeye döner; dış tıklama kapatır; 981 px'e büyüyünce durum sıfırlanır; reduced-motion'da geçiş yok.
- [ ] Uygula → senaryoları tarayıcıda çalıştır.

### Görev 4: Hero (I04)

**Önce sorulacak:** 3 hero metin seçeneği (TR+EN), yerleşim, video kullanılsın mı (V01; kullanılırsa sessiz, durdur düğmeli, reduced-motion ve Save-Data'da statik görsel).

- [ ] `<picture>`: `(min-width: 768px)` → `hero-desktop.webp` 16:9, aksi `hero-mobile.webp` 4:5; görsel yoksa konsept yer tutucu blok; "Konsept görsel / Concept visual" etiketi görünür.
- [ ] 360 px ve 1280 px'te metin okunur, taşma yok; CTA hedefleri `kontrol.py` PASS.

### Görev 5: Hakkımızda (I05)

- [ ] Etiket, h2, iki paragraf, CTA'lar; ekip deneyimi ile pazar verisi ayrı ifade edilir. Kaynak: `kaynaklar/BASE_Arastirma_ve_Strateji_Raporu.docx` (yalnız raporda yazanlar, kaynaklı).
- [ ] `kontrol.py` PASS; görsel konsept notu görünür.

### Görev 6: Alanlar kartları (I06)

**Üretir:** `js/alanlar-data.js` → `window.BASE_ALANLAR = [{id, kategori: "FOCUS"|"MEET"|"TOPLULUK", ad:{tr,en}, kisa:{tr,en}, aciklama:{tr,en}, gorsel, alt:{tr,en}}]` (9 öğe, kategori başına 3).

- [ ] Tarayıcı senaryoları: Tümü=9, FOCUS=3, MEET=3, TOPLULUK=3; `aria-pressed` tek düğmede `true`; dialog Escape ile kapanır, odak tetikleyici karta döner; her kartta "Planlanan konsept / Planned concept".
- [ ] JS kapalı durumu için `<noscript>` notu.

### Görev 7: Topluluk ve Ekipler sayfası

**Önce sorulacak:** sayfa bölümleri (2-3 seçenek).

- [ ] İçerik + CTA; `kontrol.py` PASS.

### Görev 8: Galeri (I07)

- [ ] ≥ 6 görsel/yer tutucu, `width`/`height`/`loading="lazy"`; `<button>` içinden `<dialog>`; sayaç "3 / 6"; ←/→ gezinir, Escape kapatır, odak geri döner; sayfa üstünde konsept notu.

### Görev 9: İletişim ve ön talep formu (I08)

**Üretir:** `js/validation.js`.

- [ ] Senaryolar: tamamen boş gönderim → ilgi alanı için hata, `aria-invalid="true"`, mesaj `aria-live` bölgesinde; geçersiz e-posta (`ab@`) → hata; geçerli gönderim ve Enter ile gönderim → demo mesajı, sayfa yenilenmez; Ağ sekmesinde istek yok; `localStorage.length` değişmez; "Temizle" tüm alanları boşaltır.

### Görev 10: Footer (I09)

- [ ] 4 grup, yer tutucular, "© BASE · Ders projesi · Konsept çalışması" (EN: "© BASE · Course project · Concept study"); 12 sayfada aynı; `kontrol.py` linkleri PASS.

### Görev 11: Kalite denetimi (I10)

- [ ] `istemler.md` I10'daki 16 madde; her biri için beklenen / gözlenen / yöntem / sonuç; tarayıcıda test edilmeyen madde "test edilmedi" yazılır. 360 px taşma: `document.documentElement.scrollWidth <= innerWidth` her sayfada.
