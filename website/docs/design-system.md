# BASE tasarım sistemi

Tüm değerler `css/tokens.css` içindedir. Bu belge kararları ve gerekçelerini anlatır.

## Renk rolleri

| Rol | Token | Değer | Kullanım |
|---|---|---|---|
| Sayfa zemini | `--zemin` | kırık beyaz `#FAF6EF` | Varsayılan yüzey (Furkan'ın seçimi, 2026-12-01) |
| Bant | `--zemin-bant` | krem `#EAD8BF` | Ritim için seçili bölümler |
| Koyu yüzey | `--zemin-koyu` | espresso `#493125` | Footer, CTA düğmesi |
| Ana metin | `--metin` | espresso `#493125` | Tüm gövde ve başlıklar |
| İkincil metin | `--metin-ikincil` | `#6A5040` | Yardımcı metin, yer tutucu |
| Vurgu | `--vurgu` | terracotta `#BD7058` | Yalnız büyük metin (≥ 24 px ya da ≥ 18,66 px kalın), çizgi, simge |
| Sıcak vurgu | `--vurgu-sicak` | karamel `#B7784A` | Yalnız dekoratif alan ve çizgi |

## Kontrast (WCAG 2.x göreli parlaklık)

Hesap: `py -3 tools/kontrol.py --kontrast`

| Metin | Zemin | Oran | Normal metin (4,5) | Büyük metin/UI (3) |
|---|---|---|---|---|
| espresso | kırık beyaz | 11,14:1 | geçer | geçer |
| espresso | krem | 8,62:1 | geçer | geçer |
| ikincil `#6A5040` | kırık beyaz | 6,88:1 | geçer | geçer |
| ikincil `#6A5040` | krem | 5,32:1 | geçer | geçer |
| kırık beyaz | espresso | 11,14:1 | geçer | geçer |
| krem | espresso | 8,62:1 | geçer | geçer |
| terracotta | kırık beyaz | 3,47:1 | kalır | geçer |
| terracotta | espresso | 3,21:1 | kalır | geçer |
| karamel | kırık beyaz | 3,36:1 | kalır | geçer |
| karamel | krem | 2,60:1 | kalır | kalır |
| terracotta | krem | 2,68:1 | kalır | kalır |

**Kural:** Karamel ve terracotta hiçbir zeminde küçük metin olarak kullanılmaz. Krem bant üzerinde hiç metin rengi olarak kullanılmaz.

## Tipografi

- Başlık: **DM Serif Display** 400 (Furkan'ın seçimi). Türkçe karakterler (ç ğ ı İ ö ş ü) Latin Extended alt kümesinde.
- Gövde: **DM Sans** 400–700, değişken.
- Yükleme: Google Fonts `<link>`, `display=swap`; yedek Georgia / system-ui.
- Ölçek (1,25 oran, `clamp()` ile akışkan): h1 38→72 px, h2 28→42 px, h3 22→28 px, gövde 17 px, küçük 14 px.
- Satır uzunluğu ≤ 66ch; gövde satır aralığı 1,6, başlık 1,08.
- Kaçınılan: başlıkta tek kelimeyi renk/italikle vurgulamak, büyük harfli etiketler.

## Boşluk ve yerleşim

- 8 px taban: 8, 16, 24, 32, 48, 64, 96.
- Kap: en fazla 1200 px; kenar boşluğu 16→40 px akışkan.
- Bölüm dikey boşluğu 48→96 px akışkan.
- Dokunma hedefi en az 48 px.

## Biçim

- Yarıçap hiyerarşiye göre: düğme/alan 6 px, kart/görsel 14 px, büyük görsel blok 28 px.
- Gölge: tek, sıcak tonlu, düşük; her karta otomatik verilmez.

## Kırılımlar

| Ad | Genişlik | Değişen |
|---|---|---|
| Mobil | < 640 px | Tek sütun |
| Tablet | ≥ 640 px | İki sütun ızgaralar |
| Masaüstü | ≥ 981 px | Yatay menü, üç sütun ızgaralar |

## Hareket

- Geçişler ≤ 160 ms; `prefers-reduced-motion: reduce` altında 0.
- Kendiliğinden hareket yok; yalnız kullanıcı eylemine yanıt.

## Erişilebilirlik

- Her sayfada `lang`, tek `h1`, `main#icerik`, "İçeriğe geç" bağlantısı.
- `:focus-visible` 3 px espresso halka; koyu zeminde kırık beyaz.
- Statik denetim: `py -3 tools/kontrol.py`.

## Sayfa haritası ve hedefler

| Türkçe | İngilizce | Hedef |
|---|---|---|
| `index.html` | `en/index.html` | BASE'i anlatmak; Alanlar'a ya da Ön Talep'e yönlendirmek |
| `hakkimizda.html` | `en/about.html` | Fikrin çıkış noktası ve yaklaşım |
| `alanlar.html` | `en/spaces.html` | 9 planlanan alan konsepti |
| `topluluk.html` | `en/community.html` | Topluluk ve ekip kullanımı |
| `galeri.html` | `en/gallery.html` | Konsept görseller |
| `iletisim.html` | `en/contact.html` | Ön talep formu prototipi (veri gönderilmez) |

Ortak header: logo (ana sayfa), 6 bağlantı, dil bağlantısı, "Ön Talep Bırak" CTA (Görev 2). Ortak footer: 4 grup (Görev 10).

## v2 koyu tema (2026-12-01)

Zemin gece #1A1210, yüzey #2A1D17, footer #120C0A. Metin krem, ikincil #B8A189. Ana düğme krem zemin + gece metin. Logo header ve footer'da krem plaka üstünde. Başlık Bricolage Grotesque 700, gövde DM Sans. Ölçüm: `py -3 tools/kontrol.py --kontrast`.

| Metin | Zemin | Oran | Normal metin (4,5) | Büyük metin/UI (3) |
|---|---|---|---|---|
| espresso | gece | 1.54:1 | kalır | kalır |
| espresso | yuzey | 1.36:1 | kalır | kalır |
| karamel | gece | 5.10:1 | geçer | geçer |
| karamel | yuzey | 4.51:1 | geçer | geçer |
| krem | gece | 13.25:1 | geçer | geçer |
| krem | yuzey | 11.72:1 | geçer | geçer |
| terracotta | gece | 4.94:1 | geçer | geçer |
| terracotta | yuzey | 4.37:1 | kalır | geçer |
| kirik-beyaz | gece | 17.13:1 | geçer | geçer |
| kirik-beyaz | yuzey | 15.15:1 | geçer | geçer |
| gece | yuzey | 1.13:1 | kalır | kalır |
| yuzey | gece | 1.13:1 | kalır | kalır |
| ikincil | gece | 7.47:1 | geçer | geçer |
| ikincil | yuzey | 6.60:1 | geçer | geçer |
