# BASE CRM · Tasarım sistemi

Sürüm: 15.12.2026, İstem 03.

Panel, BASE sitesiyle aynı markayı taşır ama farklı bir iş görür: site etkiler, panel okutur. Bu yüzden site koyu ve sinematik, panel açık zeminli ve sadedir. Koyu espresso yalnız menüde kalır; uzun tablolar açık zeminde okunur.

Bütün değerler `src/styles/tokens.css` dosyasındadır. Stil dosyasında sabit renk yazılmaz. Bileşenlerin canlı hali: `npm run dev`, menüde "Bileşenler (geliştirme)".

## Logo
- Orijinal dosya `public/base-logo.png` kullanılır. Yeniden çizilmez, rengi ve oranı değişmez.
- Logo espresso renklidir; koyu menüde krem plaka üstünde durur.

## Renk

| Rol | Değişken | Değer |
|---|---|---|
| Zemin | `--zemin` | `#F6F0E7` açık kahve |
| Kart, tablo, alan | `--yuzey` | `#FFFDFA` |
| Satır üstüne gelince | `--yuzey-vurgu` | `#F5EDE1` |
| Metin / ikincil metin | `--metin` / `--metin-ikincil` | `#2A1D17` / `#6B5546` |
| Bağlantı, odak çerçevesi | `--baglanti`, `--odak` | `#8A4B25` (karamelin koyusu) |
| Menü zemini / seçili | `--menu-zemin` / `--menu-secili` | `#2A1D17` / `#493125` |
| Ana düğme | `--dugme-zemin` | `#493125` espresso |

Karamel ve terracotta açık zeminde metin rengi olarak yeterli kontrast vermez; metinde kullanılmaz.

**Kontrast:** Metin en az 4,5:1, çizgi ve grafik en az 3:1. `npm run kontrast` renk çiftlerini ölçer ve stil dosyasında sabit renk arar. Son sonuç temiz; en düşük metin oranı 4,71:1 (devre dışı düğme).

## Yazı
- Başlık: Bricolage Grotesque, 600. Gövde: DM Sans.
- Boyutlar: sayfa başlığı 24 px, pencere başlığı 20 px, ara başlık 18 px, gövde 16 px, tablo ve yardımcı metin 14 px, tablo başlığı ve rozet 13 px, KPI değeri 26 px. 13 px'ten küçük yazı yalnız grafik eksenindedir.
- Tablodaki sayılar eşit genişlikte rakamla yazılır ve sağa hizalanır.
- Başlıklar cümle düzenindedir; tamamı büyük harf kullanılmaz.

## Boşluk ve biçim
- 8 px tabanı: 8, 16, 24, 32. Birbirine ait iki metin arasında 4 px.
- Yarıçap: düğme, alan ve menü 6 px; kart, tablo ve pencere 10 px.
- Kartlar ince çizgiyle ayrılır. Çok hafif bir gölge dışında gölge, gradyan, zemin lekesi ve süs animasyonu yoktur (2026-12-20'de kaldırıldı); yalnız yükleniyor göstergesi döner, hareket azaltma açıksa o da durur.

## Bileşen kuralları

| Bileşen | Kural |
|---|---|
| Menü | 900 px üstünde solda sabit. Altında üst çubuğa iner, "Menü" düğmesiyle açılır. Ekranlar işe göre gruplanır: Günlük işleyiş, Müşteri ilişkileri, Analiz; rol ve çıkış en altta. Açık ekran hem koyu zemin hem sol çizgi hem kalın yazıyla belli olur. Esc kapatır |
| KPI kartı | Başlık, değer, önceki dönem ve değişim. "Hesap" düğmesi formülü, kaynağı ve seçili filtredeki sayıları açar. Payda sıfırsa "Hesaplanamaz". Değişimde işaret yönü, rozetin şekli ve rengi iyi mi kötü mü olduğunu söyler. İkincil kartın zemini yoktur, değeri küçüktür |
| Genel Bakış | KPI kartları en üstte. Altında solda grafikler, sağda Bugünün işleri; 1200 px altında alt alta |
| Müşteri profili | Müşteri adına tıklayınca sağdan açılır: sayılar, önerilen adım, bilgiler ve tarih sırasıyla bütün kayıtlar. Vardiyada tutar, pazarlamada telefon, e-posta ve destek kaydı görünmez |
| 3B kafe | Kat Planı'nın varsayılan görünümü (geniş ekran). Ölçüler 2B kroki ile aynı dosyadan gelir (`katOlculeri.ts`). Işık ve kişiler rezervasyondan gelir; yalnız barista, bitki ve buhar dekordur. Klavye ve ekran okuyucu için 2B plan durur; hareket azaltma açıksa kamera ve kişiler yürümez |
| Tablo | İlk sütun kaydı tanıtır. 1280 px ve üstünde bütün sütunlar sığar; yan bilgi (no, segment, kanal) ilk sütunun altına yazılır. Dar ekranda tablo kendi içinde kayar, sayfa kaymaz; kenar gölgesi devamı olduğunu gösterir |
| Form | Etiket her zaman alanın üstünde görünür. Hata alanın altında yazıyla, alan çerçevesi kalın kırmızı |
| Düğme | Bir bölümde tek ana düğme; diğerleri ve tablo satırındakiler ikincil (çerçeveli). Yazısı ne yapacağını söyler: "Kaydet", "Rezervasyonu iptal et" |
| Dokunma alanı | Dokunmatikte düğme, alan ve menü bağlantısı en az 44 px; fareyle tablo satırındaki düğme 34 px |
| Pencere | Odak içeride kalır, Esc kapatır, odak açan düğmeye döner |
| Boş durum | Neden boş olduğunu ve ne yapılacağını söyler |
| Hata | Ne olduğunu ve nasıl düzeleceğini söyler, varsa "Tekrar dene" sunar |

## Durum rozetleri

Durumu yazı söyler, şekil ve renk destekler. Durum renkleri grafiklerde kullanılmaz.

| Tür | Şekil | Rezervasyon | Destek talebi | Üyelik |
|---|---|---|---|---|
| Uyarı | ünlem | beklemede | açık | – |
| Nötr | halka | onaylandı | işlemde | sona erdi |
| Olumlu | onay | check-in, tamamlandı | çözüldü, kapandı | aktif |
| Olumsuz | çarpı | iptal, no-show | – | iptal |

## Grafik

- **Tek seri:** yalnız `--seri-1` karamel `#B7784A`. Hizmet ve alan türü grafiklerinde bütün çubuklar aynı renktir, çünkü adları eksende yazar.
- **İki grup** (yeni ve tekrar gelen müşteri): karamel ve mavi `--seri-2` `#1A6FB5`. Mavi marka rengi değildir; renk körlüğünde de karamelden ayrıldığı için seçildi. İki grup varsa açıklama kutusu zorunludur.
- **Üç ve daha çok grup** renkle ayrılmaz; ayrı çubuk ya da ayrı küçük grafik kullanılır. Üçüncü ve dördüncü renk denendi, birbirinden güvenilir ayrılmadı.
- **Sıralı veri** (huni, kohort): `--adim-1`–`--adim-4`, açıktan koyuya karamel.
- Tek dikey eksen. Gelir ve kullanım sayısı aynı eksene konmaz, iki grafik olur.
- Çubuk en çok 24 px kalın, çizgi 2 px. Izgara ince ve soluk (`--grafik-izgara`).
- Eksen ve değer yazıları metin rengindedir. Her grafiğin "Tablo" düğmesi aynı veriyi tablo olarak gösterir.
- Dikey çubukta değer fareyle, dokunarak ya da ok tuşlarıyla okunur. Üç aya kadar her değer, daha çok ayda yalnız en yükseği çubuğun üstünde yazar.
- Dönem ayın bir kısmını kapsıyorsa ayın adına * konur.

## Kontrol adımları

1. `npm run kontrast`: sonuç "temiz".
2. 1440 px: menü solda; kart, tablo ve form okunuyor.
3. 390 px: menü üstte, filtreler tam genişlikte, pencere ekrana sığıyor.
4. 320 px: altı ekranda sayfa yana kaymıyor.
5. Tab ile gezin: odak çerçevesi her öğede görünüyor.
