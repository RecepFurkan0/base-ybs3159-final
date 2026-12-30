# BASE web sitesi v2: modern yeniden tasarım kararı

Tarih: 2026-12-01. Önceki sürüm: `docs/tasarim-karari.md` (v1, 11 görev tamamlandı, `docs/denetim-raporu.md`).

## Amaç

BASE'i açık, 7/24 çalışan, modern bir coworking kafe olarak sunmak. Ziyaretçi kaydırdıkça mekânı "gezer" (masadan dış cepheye uzaklaşan kamera), kahveyi ürün olarak tanır (katman katman dolan 3D bardak) ve rezervasyona yönlenir. Kahve de pazarlanan ürünlerden biri.

## Furkan'ın kararları

| Konu | Seçilen | Not |
|---|---|---|
| İşletme dili | B · Tamamen gerçek kafe gibi | "Planlanan konsept / henüz işletme değil" notları ve prototip etiketleri kalkar. İstemler'deki ilgili kısıtın yerine geçer. |
| Dron sahnesi kaynağı | C · Önce film kareleri, sonra YZ videosu | Altyapı kare dizisi okur; video gelince yalnız dosyalar değişir. |
| Kahve sahnesi | A · 3D bardak kaydırmaya bağlı | `kaynaklar/BASE_3D_Bardak_Prototipi.html` temel alınır. |
| Site yapısı | B · Ayrı rezervasyon sayfası | Ana sayfa dış cephede "Masanı ayırt" ile biter. |
| Görsel yön | A · Tamamen koyu, sinematik | Bütün sayfalar koyu. |
| Tipografi | B · Bricolage Grotesque + DM Sans | Başlık Bricolage, gövde DM Sans. |
| Rezervasyon | A · Gün dilimi; BASE 7/24 açık | Dilimler: sabah, öğleden sonra, akşam, gece. |

## Hedefler

- Ana sayfa: kaydırmayla ilerleyen iki sahne (dron, kahve), sonra rezervasyona geçiş.
- Ayrı rezervasyon sayfası (TR + EN), onay ekranıyla biten akış.
- Mevcut sayfaların (Hakkımızda, Alanlar, Topluluk, Galeri, İletişim) koyu temaya ve şimdiki zaman diline geçmesi.
- v1 kalite çıtası korunur: mobil öncelikli, 360 px'te yatay kaydırma yok, semantik HTML, WCAG AA, klavye, `prefers-reduced-motion`, gereksiz kütüphane yok, Baseline Widely available.

## Hedef dışı

- Gerçek rezervasyon altyapısı, ödeme, hesap. Form hiçbir yere veri göndermez ve saklamaz (v1'deki gibi).
- Fiyat, adres, telefon, kapasite. Furkan vermedikçe yer tutucu kalır.
- three.js, GSAP vb. kütüphaneler. Hepsi vanilla JS + CSS.
- İstatistik (öğrenci sayısı vb.). Kural: `notes/base-website/Kurallar.md`.

## Ana sayfa akışı

```
┌──────────────────────────────┐
│ header (koyu, saydam üstte)  │
├──────────────────────────────┤
│ SAHNE 1 · DRON (sticky)      │  kaydırma ≈ 3 ekran
│  kare 1: masa, laptop, defter│  "Çalışmak için kendine bir yer bul."
│  kare 2: iç mekânın tamamı   │  kısa metin: sessiz kabin, ekip masası, bar
│  kare 3: BASE dış cephe      │  "Bandırma'da, 7/24 açık."
├──────────────────────────────┤
│ SAHNE 2 · KAHVE (sticky)     │  kaydırma ≈ 3 ekran
│  bardak döner → kapak açılır │
│  → kesit → espresso, süt,    │  her katmanda kısa tat notu
│    köpük sırayla dolar       │
├──────────────────────────────┤
│ Alanlar şeridi (3 kategori)  │  FOCUS · MEET · REFRESH & TOPLULUK
├──────────────────────────────┤
│ Kapanış: dış cephe + CTA     │  "Masanı ayırt" → rezervasyon.html
├──────────────────────────────┤
│ footer                       │
└──────────────────────────────┘
```

### Sahne 1 · Dron (aşama 1: film kareleri)

- Kaynak: `kaynaklar/BASE_Calisma_Yeri_Tanitim_Filmi.mp4`. Altyazısız ya da altyazı bölgesi kırpılabilen üç kare: masa yakın plan, geniş iç mekân, dış cephe. WebP olarak `assets/images/dron/` altına (masaüstü ve mobil kırpımı ayrı).
- Hareket: sahne `position: sticky`; kaydırma ilerlemesi (0–1) JS ile hesaplanır, `requestAnimationFrame` ile uygulanır. Her kare büyükten küçüğe ölçeklenir (geri çekilme hissi), bir sonrakine çapraz geçer.
- Aşama 2 (YZ videosu): aynı bileşen kare dizisi listesini okur; video karelere bölünüp `<canvas>`'a çizilir. HTML ve metin değişmez.
- Hareket azaltma: üç kare alt alta, sabit, yazılarıyla.
- JS yoksa: ilk kare ve metinler görünür.

### Sahne 2 · Kahve

- Prototipteki CSS 3D bardak (logo, kapak, buhar) siteye taşınır; sürükle-döndür yerine kaydırmaya bağlanır.
- Aşamalar: dönüş → kapak açılır, buhar → bardak kesite geçer → katmanlar alttan dolar: espresso, süt, köpük. Her katmanda bir satır tat notu.
- Metinler genel ("Espresso: yoğun, kısa, karamel notalı" gibi); fiyat yok.
- Hareket azaltma ve JS yoksa: dolu kesit görünümü ve katman notları liste olarak.

## Rezervasyon sayfası

`rezervasyon.html` / `en/reservation.html`. Alanlar:

1. Alan: sessiz kabin (FOCUS), proje odası (MEET), ortak masa (REFRESH & TOPLULUK). Radyo kartları.
2. Tarih: `<input type="date">`, en erken bugün.
3. Dilim: sabah, öğleden sonra, akşam, gece.
4. Kişi sayısı: 1, 2–4, 5–10, 10'dan fazla.
5. Ad (zorunlu), e-posta ya da telefon (zorunlu).

Gönderimde doğrulama v1'deki gibi (hata özeti, `aria-invalid`, odak ilk hataya). Başarıda form gizlenir, onay ekranı görünür: seçimlerin özeti ve rastgele bir rezervasyon kodu (`BASE-` + 4 karakter). Ağ isteği, depolama, çerez yok; `tools/kontrol.py` bunu denetlemeye devam eder.

## Görsel sistem

- Zemin: espresso-siyah (#1A1210 civarı), yüzeyler bir ton açık. Metin krem (#EAD8BF), ikincil metin krem tonu. Vurgu karamel (#B7784A) ve terracotta yalnız büyük metin ve çizgide; kontrast uygulamada ölçülür.
- Tipografi: Bricolage Grotesque (başlık), DM Sans (gövde). Google Fonts, `display=swap`.
- Logo: orijinal PNG, dosya değiştirilmeden. Header'da plakasız, CSS filtresiyle krem tonda (Furkan, 2026-12-15); footer'da da plakasız krem, efektsiz.

## Mevcut sayfalar

- Bütün sayfalar koyu temaya geçer (tokens.css üzerinden).
- Metinler şimdiki zamana döner ("planlanıyor" → "BASE'te …").
- Header CTA'sı "Rezervasyon" / "Book a table" olur ve rezervasyon sayfasına gider. Menüye Rezervasyon eklenir.
- İletişim sayfası sadeleşir: 7/24 bilgisi, adres/e-posta/telefon yer tutucuları, sosyal medya yer tutucusu. Eski ön talep formu kaldırılır; yerini rezervasyon alır.

## Claude'un kararları (Furkan düzeltebilir)

- B seçeneği gereği galeri ve alan kartlarındaki "konsept görsel" ve "Planlanan konsept" etiketleri de kalkar.
- Alanlar ve Galeri sayfalarının yapısı (filtre, dialog, galeri) korunur; yalnız tema ve metin değişir.
- Ana sayfadaki film kareleri, filmin gömülü altyazısı görünmeyecek şekilde seçilir ya da kırpılır.
- `tools/kontrol.py` güncellenir: 7. sayfa çifti (rezervasyon), "Planlanan konsept" kontrolü kaldırılır, rezervasyon formu için ağ/depolama denetimi eklenir.
- Uygulama sırası ve görevler onaydan sonra `docs/uygulama-plani-v2.md`'de yazılır.
