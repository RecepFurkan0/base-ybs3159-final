# BASE CRM, sunucu ve asistan · İstem kitapçığı (İstem 00–39)

Kaynak: Hafta 11 "Müşteri İlişkileri Yönetimi (CRM)" ders sunumundaki MOLO istemleri ve Furkan'ın BASE modül, KPI, grafik ve veri modeli listesi.
Durum: istemler kullanıldı, her birinin altında "Sonuç notu" var. 08–11, 15 ve 16 numaraları kullanılmadı.

Bir istem sonuca göre değişirse ilk hali silinmez, düzeltilmiş hali `İstem 04-R1` gibi ayrı yazılır.

## MOLO'dan BASE'e karşılıklar

| MOLO | BASE | Neden |
|---|---|---|
| Products | Services | Ürün yerine alan kullanımı, oda, etkinlik, kafe ve üyelik satılır |
| Orders + Reservations | Bookings | BASE'te işlem birimi rezervasyondur; kapıdan gelen ziyaret de `Channel = kapıdan` ile burada tutulur |
| OrderItems | BookingItems | Bir kullanımda alan ve kahve birlikte olabilir |
| Interactions, Tickets, Campaigns, CampaignEvents, Consents, Customers | Aynı | |
| (yok) | Memberships | Üyelik geliri ve üyelik ziyareti ayrı izlenir |
| (yok) | Spaces | Doluluk oranının paydası: satışa açık alan ve saat |

Toplam 11 tablo. İstem 17 siteden gelen kayıtlar için 5 tablo daha ekler; şema: database/schema.sql.

## Ortak varsayımlar

> **17.12.2026 güncellemesi (Furkan):** Alanlar ara projeye uyduruldu. Etkinlik alanı, atölye bileti ve etkinlik kiralaması kaldırıldı. Yeni alanlar: FOCUS 100 masa (dilim ya da tam gün), PODS 8 görüşme kabini (saatlik, 60 TL), MEET odaları 2 kişilik ×4 (120 TL/saat), 4 kişilik ×8 (200 TL/saat), 8 kişilik ×4 (320 TL/saat), 12 kişilik ×1 (450 TL/saat), REFRESH kahve barı. Üyelik yalnız FOCUS dilimini karşılar. Güncel katalog: `src/data/katalog.ts` ve [veri-modeli.md](../../crm/docs/veri-modeli.md). Aşağıdaki tablolar ilk hâlidir, silinmedi.

Aşağıdaki fiyat ve kapasiteler **eğitim amaçlı varsayımdır**, BASE'in gerçek fiyatı ya da ölçümü değildir.

**Alanlar (7/24 açık):**

| Alan türü | Satılabilir birim |
|---|---|
| Sessiz çalışma kabini | 8 kabin |
| Ortak masa | 100 koltuk |
| Proje odası | 15 oda (4 kişilik 10, 8 kişilik 5) |

Kapasite 15.12.2026'da Furkan'ın kararıyla büyütüldü (önceki: 16 koltuk, 3 oda). İlk denemede 25 oda bu müşteri sayısına göre çoğunlukla boş kaldığı için Furkan oda sayısını 15'e indirdi. Sentetik veri de büyüdü: 2.000 müşteri, yaklaşık 15.000 kullanım, yaklaşık 600 üyelik dönemi, 1.000 etkileşim, 375 destek talebi.

| Alan türü (devam) | Satılabilir birim |
|---|---|
| Etkinlik alanı | 1 alan, atölyede en çok 20 kişi |

**Gün dilimleri (sitedeki formla aynı):** gece 00–06, sabah 06–12, öğleden sonra 12–18, akşam 18–24.

**Hizmet kataloğu (18 hizmet):**

| Hizmet türü | Hizmet | Birim | Fiyat (TL) |
|---|---|---|---|
| Sessiz çalışma | Sessiz kabin | dilim | 120 |
| Sessiz çalışma | Sessiz kabin, tam gün | 24 saat | 300 |
| Ortak alan | Tanışma ziyareti | dilim, kişi başı bir kez | 0 |
| Ortak alan | Ortak masa | dilim | 80 |
| Ortak alan | Ortak masa, tam gün | 24 saat | 200 |
| Toplantı/proje odası | Proje odası, 4 kişilik | saat | 200 |
| Toplantı/proje odası | Proje odası, 8 kişilik | saat | 320 |
| Etkinlik | Atölye bileti | kişi | 150 |
| Etkinlik | Etkinlik alanı kiralama | saat | 500 |
| Kafe | Filtre kahve | adet | 75 |
| Kafe | Latte | adet | 110 |
| Kafe | Iced latte | adet | 120 |
| Kafe | Çay | adet | 35 |
| Kafe | Sandviç | adet | 160 |
| Kafe | Kurabiye | adet | 60 |
| Üyelik | Öğrenci üyeliği | ay | 1.200 |
| Üyelik | Freelancer üyeliği | ay | 1.900 |
| Üyelik | Topluluk üyeliği | ay | 3.000 |

**Üyelik kapsamı:** Üç üyelik de sessiz kabin ve ortak masanın yalnız 6 saatlik dilimlerini karşılar (Sessiz kabin, Ortak masa). Tam gün kullanım, proje odası, etkinlik ve kafe ayrıca ödenir.

**Veri dönemi:** 1 Ocak – 30 Kasım 2026. **Seed:** 20261214.

---

## İstem 00 · Proje talimatı

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 14.12.2026

**C — Context:** BASE, Bandırma'da öğrenciler, öğrenci toplulukları, freelancerlar ve proje ekipleri için sessiz çalışma, ekip çalışması ve mola alanlarını bir araya getiren 7/24 açık bir çalışma-kafe girişimidir. Müşteri BASE'i Instagram, kampüs topluluğu ya da tavsiyeyle duyar, siteden rezervasyon yapar veya kapıdan gelir; tekrar gelirse ya da üye olursa ilişki sürer. Temel işlem birimi rezervasyon/kullanımdır (Bookings). Sentetik verilerle çalışan bir CRM prototipi geliştiriyoruz; final projesinde site ile aynı veritabanına bağlanacak.

**O — Objective:** Proje boyunca geçerli çalışma kurallarını, veri sınırlarını ve teslim ölçütlerini benimse ve kısaca özetle.

**S — Style:** Önce planı ve kabul ölçütlerini açıkla, sonra uygula. Aynı çalışan uygulamayı adım adım geliştir, çalışan işlevi koru. İş kuralları `src/domain/`, veri `src/data/`, ekranlar `src/modules/` altında ayrı dursun. Ekranlar veriye tek bir veri kaynağı arayüzünden ulaşsın ki ileride veritabanına geçiş ekranları değiştirmesin.

**T — Tone:** Sade ve profesyonel Türkçe. Teknik terimi ilk geçtiği yerde açıkla.

**A — Audience:** Uygulamayı BASE yöneticisi, pazarlama sorumlusu ve müşteri hizmetleri çalışanı kullanır. Dokümanları YBS öğrencileri okur.

**R — Response:** Hedefi, kapsamı, üç kritik kuralı ve ilk teslimi özetle. Sürekli kurallar:
- Yalnızca sentetik veri kullan; müşteriler "Müşteri 0001" biçiminde görünsün, `IsSynthetic` ile işaretlensin. Gerçek iletişim bilgisi, canlı ödeme ve mesaj gönderimi yok.
- İptal ve no-show kayıtlarını gelire katma.
- Tarih aralığını, tekilleştirmeyi, yuvarlamayı ve sıfır paydayı açıkça tanımla.
- Sabit KPI değeri yazma, memnuniyet puanı uydurma.
- Kritik varsayımı ve karşılanamayan koşulu belirt.

**Kabul kriterleri:** Claude kuralları, veri sınırlarını ve teslim ölçütlerini doğru özetliyor.

**Sonuç notu:** Kurallar sonraki bütün istemlerde geçerli kaldı.

---

## İstem 01 · Uygulama iskeleti

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 14.12.2026

**C — Context:** BASE CRM için proje talimatı (İstem 00) hazır. Henüz kod ve veri yok.

**O — Objective:** Çalışan ilk uygulama iskeletini kur. Önce kısa planı sun, onayımdan sonra uygula.

**S — Style:** React ile Türkçe, duyarlı ve modüler bir arayüz. Solda menü, mobilde klavyeyle de açılıp kapanan menü. Ortak bileşenler: KPI kartı, veri tablosu, grafik kabı, arama, filtre, durum rozeti, modal, form alanı, boş durum, hata ve yükleniyor göstergesi.

**T — Tone:** Kıdemli yazılım mimarı ve CRM ürün yöneticisi gibi: işlevsel doğruluk görselden önce gelir.

**A — Audience:** BASE yöneticisi, pazarlama sorumlusu, müşteri hizmetleri çalışanı.

**R — Response:** Tarayıcıda çalışan React projesi, çalıştırma adımları, ekran listesi ve elle gezinme testi. Ekranlar:
1. Genel Bakış (Overview): yönetici KPI'ları ve temel grafikler
2. Müşteriler (Customers): üye ve ziyaretçi profilleri, segment ve kullanım geçmişi
3. Rezervasyonlar (Bookings): rezervasyon, check-in, iptal ve no-show
4. Pazarlama (Marketing): kampanya, edinim kaynağı, etkinlik duyurusu, dönüşüm
5. Destek (Service): gürültü, internet, rezervasyon ve temizlik talepleri
6. Analitik (Analytics): tekrar kullanım, segment, kanal, hizmet ve alan performansı

Bu adımda veri üretme ve sahte KPI gösterme; her ekranda ne geleceğini söyleyen boş durum olsun.

**Kabul kriterleri:** Altı ekran menüden açılıyor; adres değişiyor ve yenileyince aynı ekran geliyor; 320 px'te taşma yok; menü klavyeyle kullanılıyor; veri yokken uydurma sayı görünmüyor.

**Sonuç notu:** Altı ekran, mobil menü ve ortak bileşenler çalışıyor. 1440, 390 ve 320 px genişlikte ve klavyeyle denendi; yenileyince aynı ekran açılıyor, konsolda hata yok. Düzeltme gerekmedi.

---

## İstem 02 · Gereksinimler ve KPI sözlüğü

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** BASE CRM iskeleti çalışıyor. Panel hesaplarından önce her ölçümün tanımı kesinleşmeli.

**O — Objective:** Modül gereksinimlerini ve hesaplanabilir KPI sözlüğünü yaz. Uygulamayı ve menüyü değiştirme, veri üretme.

**S — Style:** Her KPI için iş sorusu, formül, kaynak tablo/alan, tarih alanı, istisnalar, yuvarlama ve sayısal örnek ver. Her modül için en az üç kullanıcı hikâyesi ve kabul ölçütü yaz.

**T — Tone:** Deneyimli iş analisti gibi ölçülebilir ve kesin.

**A — Audience:** BASE yöneticisi, pazarlama ve destek çalışanı ile projeyi geliştiren YBS öğrencileri.

**R — Response:** `docs/gereksinimler.md` ve `docs/kpi-sozlugu.md`. Tanımlar:

| KPI | Kural |
|---|---|
| Net gelir | Dönemde tamamlanan kullanımların kalem tutarları + dönemde ödemesi alınan üyelikler − dönemde yapılan iadeler. İade, iade edildiği tarihin dönemine yazılır |
| Tamamlanmış kullanım | Durumu `check-in` ya da `tamamlandı` olan Bookings kaydı; kapıdan gelen ücretli ziyaret dahil, iptal ve no-show hariç |
| Aktif ücretli müşteri | Dönemde en az bir ücretli kullanımı ya da geçerli üyelikle ziyareti olan benzersiz müşteri |
| Yeni ücretli müşteri | Tüm geçmişteki ilk ücretli kullanımı seçili döneme düşen müşteri |
| Tekrar kullanım oranı | Dönemde en az iki ücretli kullanımı olan müşteri ÷ dönemdeki aktif ücretli müşteri |
| Aktif müşteri başına gelir | Net gelir ÷ aktif ücretli müşteri |
| Doluluk oranı | Kullanılan veya rezerve edilmiş birim-saat ÷ satışa açık birim-saat; alan türüne göre ayrı. İptal dahil değildir, no-show alanı kapattığı için dahildir |
| İptal/no-show oranı | (İptal + no-show) ÷ dönemde başlayan toplam rezervasyon. Kapıdan ziyaretler paydada yoktur; iptal ve no-show ayrıca gösterilir |

"Ücretli kullanım", tutarı sıfırdan büyük kullanım ya da geçerli üyelik ziyaretidir; 0 TL'lik tanışma ziyareti ücretli sayılmaz. Payda sıfırsa "hesaplanamaz" göster. Açık talep ve ortalama çözüm süresi Destek ekranının ölçümüdür.

Tarih, müşteri segmenti ve hizmet türü filtrelerinin her KPI'a nasıl uygulanacağını da yaz.

**Kabul kriterleri:** Aşağıdaki elle kontrol örneği sözlükte aynı sonucu veriyor.

| Müşteri | Kayıt | Tutar |
|---|---|---|
| C1 | Kasım, tamamlandı (ilk kullanımı) | 200 |
| C1 | Kasım, tamamlandı | 300 |
| C2 | Kasım, iptal | 100 |
| C3 | Ekim, tamamlandı | 150 |
| C4 | Kasım, no-show | 120 |
| C5 | Kasım, öğrenci üyeliği ödemesi | 1.200 |
| C5 | Kasım, üyelikle tamamlanan rezervasyon (ilk kullanımı) | 0 |

Kasım beklenen: net gelir 1.700 TL · tamamlanmış kullanım 3 · aktif ücretli müşteri 2 · yeni ücretli müşteri 2 · tekrar kullanım %50 · müşteri başına gelir 850 TL · iptal %20, no-show %20, toplam %40 (5 rezervasyon).

**Sonuç notu:** `kpi-sozlugu.md` ve `gereksinimler.md` yazıldı; uygulama koduna dokunulmadı. Elle kontrol örneği ayrı bir hesapla doğrulandı, Kasım sonuçları beklenenle aynı. Formüller yazılırken veri modeli taslağında üç eksik çıktı (üyelik iadesi, atölye biletlerinin kapasitesi, alan ile hizmet uyumu); sözlüğün 7. bölümünde, İstem 04'te ele alınacak.

---

## İstem 03 · Arayüz tasarım sistemi

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** BASE CRM iskeleti ve KPI sözlüğü hazır. BASE sitesinin logosu, renkleri ve yazı tipleri belli.

**O — Objective:** İskeleti BASE kimliğiyle bütünleştir; bir yönetim aracı gibi sade ve okunur yap. Önceki ekranlar çalışmaya devam etsin.

**S — Style:** Renkler: espresso `#493125`, karamel `#B7784A`, krem `#EAD8BF`, terracotta `#BD7058`, kırık beyaz `#FAF6EF`. Koyu espresso menü, açık çalışma zemini; uzun tablolar açık zeminde okunur. Başlıklar Bricolage Grotesque, gövde DM Sans, sayılar eşit genişlikte rakamla. Tüm değerler tek token dosyasında. Süs animasyonu, yoğun gölge ve gradyan yok.

**T — Tone:** Ürün tasarımcısı gibi: önce okunurluk, sonra görünüş.

**A — Audience:** Paneli her gün kullanan BASE çalışanları; mobil ve klavye kullanıcıları dahil.

**R — Response:** Güncel uygulama ve `docs/tasarim-sistemi.md`: renk, tipografi, boşluk, menü, tablo, kart, form, durum rozeti, grafik rengi, hata ve boş durum kuralları. Orijinal logo dosyası kullanılır; yeniden çizilmez, rengi değişmez, koyu zeminde krem plaka üstünde durur. İki ekran boyutunda kontrol adımları ver.

**Kabul kriterleri:** Metin kontrastı en az 4,5:1; klavye odağı görünür; durum yalnız renkle anlatılmıyor; 1440 ve 390 px'te menü, form ve kartlar okunuyor.

**Sonuç notu:** BASE kimliği bütün ekranlara uygulandı, `tasarim-sistemi.md` yazıldı. Renk çiftleri `npm run kontrast` ile ölçüldü, hepsi sınırın üstünde. Dört grafik rengi denendi, üçüncü ve dördüncü ayırt edilemediği için ikiye indirildi. Mobilde filtre alanları tam genişliğe çıkarıldı.

---

## İstem 04 · İlişkisel veri modeli

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** Arayüz ve KPI sözlüğü hazır. KPI'ların dayanacağı veri modeli tanımlanacak.

**O — Objective:** BASE'in müşteri ilişkileri için ilişkisel veri modelini tasarla. Büyük hacimli veri üretme.

**S — Style:** Her tablo için bir satırın neyi temsil ettiğini, birincil ve yabancı anahtarı, zorunlu alanları, durum değerlerini ve ilişki çokluğunu yaz. Tarihler ISO 8601, para kuruş cinsinden tamsayı. KPI sonucu tabloda saklanmaz, kayıtlardan hesaplanır.

**T — Tone:** Kıdemli veri mimarı gibi kesin ve sistematik.

**A — Audience:** YBS öğrencileri, veri analistleri ve CRM geliştiricileri.

**R — Response:** Mermaid ER diyagramı, örnek kayıtlar ve tutarlılık kurallarıyla `docs/veri-modeli.md`; `src/domain/` altında veri tipleri. Tablolar:

1. **Customers:** CustomerID, DisplayName, CustomerType (öğrenci, freelancer, topluluk, ekip), AcquisitionChannel, CreatedAt, Status, IsSynthetic
2. **Services:** ServiceID, ServiceName, ServiceType, Unit, CurrentPrice, Active
3. **Spaces:** SpaceID, SpaceName, SpaceType, SellableUnits, Active
4. **Bookings:** BookingID, CustomerID, SpaceID (yalnız kafe alışverişinde boş), MembershipID (üyelikle gelindiyse), Channel, CreatedAt, StartAt, EndAt, UnitsReserved, Status (beklemede, onaylandı, check-in, tamamlandı, iptal, no-show), CancelledAt, RefundAmount, RefundedAt
5. **BookingItems:** BookingItemID, BookingID, ServiceID, Quantity, UnitPriceAtSale, DiscountAmount
6. **Memberships:** MembershipID, CustomerID, ServiceID, StartAt, EndAt, PaidAt, PricePaid, Status (aktif, sona erdi, iptal), RenewedFromID, CancelledAt
7. **Interactions:** InteractionID, CustomerID, InteractionDate, Channel, InteractionType, Notes
8. **Tickets:** TicketID, CustomerID, BookingID (varsa), Category (gürültü, internet, rezervasyon, temizlik, diğer), Priority, Status (açık, işlemde, çözüldü, kapandı), AssignedTo, CreatedAt, ResolvedAt
9. **Campaigns:** CampaignID, CampaignName, Channel, TargetSegment, StartDate, EndDate, Budget
10. **CampaignEvents:** EventID, CampaignID, CustomerID, EventType (görüntüleme, tıklama, başvuru, dönüşüm), EventDate
11. **Consents:** ConsentID, CustomerID, Channel, PermissionStatus, UpdatedAt

**Kabul kriterleri:** Bir müşteriye çok rezervasyon, bir rezervasyona çok kalem bağlanabiliyor. Aynı anda bir alanda ayrılan birim toplamı `SellableUnits` değerini aşamıyor. İstem 02'deki her KPI bu alanlardan hesaplanabiliyor.

**Sonuç notu:** Bu haliyle uygulanmadı. KPI sözlüğü yazılırken modelde eksikler görüldüğü için İstem 04-R1'e geçildi.

---

## İstem 04-R1 · İlişkisel veri modeli (düzeltme)

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** İstem 04'teki 11 tablolu taslak ve KPI sözlüğü hazır. Sözlüğün 7. bölümünde üç eksik yazılı: üyelik iadesi tutulamıyor, aynı atölyenin ikinci bileti kapasiteye takılıyor, ayrılan alan ile satılan hizmet uyuşmayabiliyor.

**O — Objective:** İstem 04'teki modeli bu eksikleri gidererek kesinleştir. Büyük hacimli veri üretme, ekranları değiştirme.

**S — Style:** İstem 04 ile aynı. Kurallar yalnız belgede kalmasın; kodda denetlensin ve testle kanıtlansın.

**T — Tone:** Kıdemli veri mimarı gibi kesin ve sistematik.

**A — Audience:** YBS öğrencileri, veri analistleri ve CRM geliştiricileri.

**R — Response:** `docs/veri-modeli.md`, veri tipleri, tutarlılık kuralları, örnek kayıt ve otomatik test. İstem 04'e göre farklar:
- **Memberships:** `RefundAmount` ve `RefundedAt` eklenir.
- **Services:** `SpaceID` eklenir; hizmetin hangi alanı kullandığını gösterir.
- **Spaces:** `MaxPeople` eklenir. Üç proje odası, iki adet 4 kişilik ve bir adet 8 kişilik olarak ayrılır.
- **Atölye bileti:** aynı saatteki biletler alanı bir kez tutar, `UnitsReserved` 0 olur, toplam bilet 20'yi aşamaz.
- **Bookings:** `EndAt` yalnız kapıdan kafe alışverişinde boş olabilir.
- **CampaignEvents:** `BookingID` eklenir; dönüşüm gerçek bir rezervasyona bağlanır.

**Kabul kriterleri:** İstem 04'ün ölçütleri geçerli. Ayrıca KPI sözlüğündeki örnek kayıtlar bütün kurallara uyuyor ve bilerek bozulan kayıtlar yakalanıyor.

**Sonuç notu:** Belge, tipler ve kurallar yazıldı; 23 test geçti. ER diyagramındaki alanlar koddaki tiplerle aynı ve KPI'ların kullandığı alanların hepsi modelde var. Yeni varsayımlar: odaların 2 + 1 dağılımı, atölyede 20 kişi sınırı, üyeliğin yalnız kabin ve ortak masayı karşılaması.

---

## İstem 05 · Tutarlı sentetik veri

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** 11 tablolu veri modeli hazır. BASE'in gerçek müşteri kaydı yok; panel sentetik veriyle denenecek.

**O — Objective:** Modele uyan, tutarlı ve yeniden üretilebilir bir veri seti oluştur.

**S — Style:** Seed `20261214` ile deterministik üretici kod. Önce müşteri davranışını, sonra ona uyan işlemleri üret. Binlerce satır JSON yazma. Segmenti rastgele etiket olarak atama.

**T — Tone:** Veri mühendisi gibi: tutarlı, açıklanabilir, test edilebilir.

**A — Audience:** YBS öğrencileri ve panelde analiz yapacak BASE yöneticisi.

**R — Response:** Üretici kod, uygulamaya bağlı veri ve `docs/veri-profili.md` (hedef ve gerçekleşen yan yana). Hedefler:
- Dönem 1 Ocak – 30 Kasım 2026; sonrasına veri yok.
- 800 müşteri, yaklaşık 6.000 kullanım/rezervasyon, yaklaşık 250 üyelik dönemi, 400 etkileşim, 150 destek talebi, 6 kampanya.
- İptal %5–8, no-show %4–7, ortalama ücretli kullanım tutarı (üyelik ziyaretleri hariç) 150–300 TL.
- Davranış tipleri: tek seferlik, ara sıra, düzenli, üye, pasifleşen. Yalnız ilgi gösterip hiç gelmeyen müşteriler de olsun ki huninin ilk adımı anlamlı olsun.
- Örüntüler: vize ve final dönemlerinde artış, temmuz–ağustosta öğrenci kullanımında düşüş, gündüz ve akşam yoğunluğu, geceleri az kullanım. Hiçbiri mutlak kural değil.
- Müşterinin ilk işlemi kayıt tarihinden önce olamaz; satış anındaki fiyat korunur; izin vermeyen müşteriye kampanya olayı yazılmaz.

**Kabul kriterleri:** Aynı seed iki kez çalışınca aynı veri çıkıyor. Hedeften sapan değer düzeltilmiş ya da gerekçesi yazılmış.

**Sonuç notu:** Üretici ve `veri-profili.md` hazır; bütün hedefler tuttu ve aynı seed aynı veriyi verdi. İlk denemede kullanım sayısı 7.270 çıktı ve hiç açık destek talebi yoktu; ziyaret sıklığı ve çözülmeyen talep oranı ayarlandı. Altı ekran kayıt sayılarını bu veriden okuyor. Veri 30 Kasım 12:00'de çekilmiş gibi kuruldu ki yaklaşan rezervasyon da bulunsun.

---

## İstem 06 · Veri kalitesi denetimi

**Parça:** CRM · **Araç:** Claude Code, **ayrı oturum** · **Tarih:** 15.12.2026

**C — Context:** BASE CRM'in sentetik verisi başka bir oturumda üretildi. Elinde `docs/veri-modeli.md`, `docs/kpi-sozlugu.md` ve üretici kod var.

**O — Objective:** Veriyi yazılı kurallara karşı bağımsız denetle. İlk turda veriyi ve üreticiyi değiştirme.

**S — Style:** Otomatik test. Yaklaşık adetler için kabul aralığını yaz. Uygulamada geliştiriciye yönelik bir Veri Kalitesi paneli göster.

**T — Tone:** Eleştirel ve kanıta dayalı; başarısız testi gizleme.

**A — Audience:** CRM'i geliştiren YBS öğrencileri ve veri kalitesinden sorumlu kişi.

**R — Response:** Her kontrol için PASS/FAIL/NOT RUN, görülen değer, beklenen kural ve sorunlu örnek; düzeltme listesi ve yeniden test planı. Kontroller:
1. Müşteri sayısı
2. Kullanım/rezervasyon hacmi
3. Üyelik hacmi
4. Birincil anahtar benzersizliği
5. Zorunlu alanlar
6. Yabancı anahtar bütünlüğü
7. Alan türleri
8. Geçerli durum değerleri
9. Tarih aralığı
10. Olay sırası (kayıt ≤ rezervasyon, başlangıç < bitiş, açılış ≤ çözüm)
11. Miktar ve fiyat aralığı
12. Kalem aritmetiği, negatif tutar ve ödenenden büyük iade
13. Ortalama ücretli kullanım tutarı
14. İptal ve no-show oranı
15. Davranış çeşitliliği ve aylık hacim
16. Sentetik kimlik ve iletişim alanları
17. BASE'e özgü: aynı saatte alan kapasitesinin aşılmaması
18. BASE'e özgü: üyelik ziyaretinin üyelik tarihleri içinde ve aynı müşteriye ait olması

**Kabul kriterleri:** 18 kontrol çalışıyor; bilerek bozulan bir kayıt ilgili testi FAIL yapıyor.

**Sonuç notu:** İlk turda 18 kontrol çalıştı: 17 PASS, 1 FAIL. 1 Temmuz zammından önce ayırtılan 14 yer zamlı fiyatla yazılmış; Temmuz gelirine etkisi 340 TL. Üreticiyle aynı oturumda yazılan test bunu yakalamamıştı, çünkü aynı varsayımı kullanıyordu. İlk turda veri değiştirilmedi. Onaydan sonra üretici düzeltildi ve ikinci turda 18 kontrolün hepsi PASS oldu. Furkan'ın kararıyla üyeliğin yalnız 6 saatlik dilimleri karşıladığı belgeye ve iki denetime eklendi. Ayrıntı: `docs/veri-kalitesi.md`. 18 kontrolün her biri bozulan veride FAIL verdi.

---

## İstem 07 · Yönetici paneli (Genel Bakış)

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** BASE'in denetlenmiş sentetik verisi ve KPI sözlüğü hazır. Genel Bakış ekranı hâlâ boş durumda.

**O — Objective:** Genel Bakış'ı kayıtlardan hesaplanan, etkileşimli bir yönetici paneline dönüştür.

**S — Style:** BASE tasarım sistemi korunur. Sade eksen, açıklayıcı etiket. Bütün kart ve grafikler aynı filtrelenmiş veriyi kullanır.

**T — Tone:** İş zekâsı geliştiricisi gibi karar odaklı.

**A — Audience:** "Dün ne oldu, bugün neye bakmalıyım?" sorusuna bir dakikada cevap arayan BASE yöneticisi.

**R — Response:**
- **8 KPI:** net gelir, tamamlanmış kullanım, aktif ücretli müşteri, yeni ücretli müşteri, tekrar kullanım oranı, aktif müşteri başına gelir, doluluk oranı, iptal/no-show oranı.
- **5 grafik:**
  1. Aylık net gelir eğilimi
  2. Hizmet türüne göre kullanım ve gelir (üyelik geliri ayrı gösterilir)
  3. Alan türüne göre doluluk oranı
  4. Yeni ve tekrar gelen müşterilerin aylık karşılaştırması
  5. Edinim hunisi: ilgi/başvuru → ilk ziyaret → ilk ücretli kullanım → tekrar kullanım
- **Filtreler:** tarih aralığı, müşteri segmenti, hizmet türü. Açılışta 1–30 Kasım 2026.
- Her KPI eş uzunlukta önceki dönemle kıyaslanır; önceki değer sıfırsa yüzde yazılmaz.
- Her KPI'ın formülü ve kaynağı karttan açılabilir. Boş dönem ve sıfır payda anlaşılır gösterilir. Para Türk lirası biçiminde.

**Kabul kriterleri:** İstem 02'deki elle kontrol örneği testte aynı sonucu veriyor. Filtre değişince 8 kart ve 5 grafik birlikte değişiyor. Seçili dönemin net geliri kayıtlardan elle yeniden hesaplanabiliyor. Sabit sayı yok.

**Sonuç notu:** Genel Bakış'ta 8 KPI (6 ana, 2 ikincil kart; final yönergesi 4–6 kart istediği için), 5 grafik ve 3 filtre çalışıyor. Sözlükteki elle kontrol örneği testte aynı sonucu verdi; üretilen veride 7 farklı filtre Python ile ayrıca hesaplandı, hepsi aynı çıktı. Her filtre birleşiminde ayların ve hizmetlerin geliri net gelir kartına eşit. Kasım: net gelir 305.978 TL, 1.072 kullanım, 366 aktif müşteri. Telefonda taşan bir grafik etiketi düzeltildi.

---

Furkan'ın 15.12.2026 tarihli isteği: "Bize Ulaşın" yazıları CRM'e düşsün, sitedeki randevular CRM'de görünsün, oda kiralayan yıldız biriktirip içecek kazansın. 08–16 hocanın sonraki haftalarına ayrıldığı için bu istemler 17'den başlar.

## İstem 17 · Ortak veritabanı ve sunucu

**Parça:** Web sitesi + CRM · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** Site statik, formu hiçbir yere göndermiyor. CRM sentetik veriyi tarayıcıda üretiyor. Seçilen yol: Supabase (PostgreSQL) ve Vercel; hesaplar açılana kadar yerel PostgreSQL.

**O — Objective:** Sitenin ve CRM'in birlikte kullandığı veritabanını ve sunucuyu kur.

**S — Style:** 11 tablo ve adları korunur. Aynı SQL yerelde ve Supabase'de çalışır. Her form için tek adres.

**T — Tone:** Kısa, anlaşılır Türkçe hata mesajları.

**A — Audience:** Formu dolduran ziyaretçi ve BASE ekibi; kodu okuyacak YBS öğrencisi.

**R — Response:**
- `POST /api/reservations`, `POST /api/contact`, `/api/session`, `/api/crm/*`.
- Doğrulama sunucuda da yapılır: boş alan, geçmiş tarih, bozuk e-posta. Dolu saate kayıt alınmaz.
- Gizli tuzak alan ve deneme sınırı; IP adresinin kendisi saklanmaz.
- Anahtarlar yalnız `.env` içinde, depoda `.env.example`.
- Gerçek kayıt `IsSynthetic = false` ile ayrılır. Giriş yapmadan müşteri verisi okunamaz.

**Kabul kriterleri:** Sentetik kayıtlar veritabanından değişmeden geri okunuyor. Aynı anda gelen iki istek son odayı birlikte alamıyor. Giriş olmadan veri adresi 401 dönüyor.

**Sonuç notu:** backend kuruldu, 5 yeni tablo eklendi (contacts, site_bookings, messages, reward_redemptions, request_log). 17 test geçti. Supabase'de kuruldu: 11 tablonun bütün kayıtları üreticiyle birebir aynı, bütün tablolarda satır güvenliği açık. Siteden yapılan rezervasyon ve mesaj CRM'de göründü. "Bize yaz" mesajını Resend kabul etti ve CRM'de "gönderildi" göründü. Yayın henüz denenmedi.

---

## İstem 18 · Rezervasyon ve "Bize yaz" formları

**Parça:** Web sitesi · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** Rezervasyon sayfası uydurma kod gösteriyor, iletişim sayfasında form yok. Proje odası saatlik satılıyor, kabin ve masa 6 saatlik dilimle.

**O — Objective:** İki formu gerçek kayda bağla.

**S — Style:** Sitenin koyu teması ve form bileşenleri korunur. Türkçe ve İngilizce sayfalar birlikte değişir.

**T — Tone:** Sıcak ve kısa; hata ne yapılacağını söyler.

**A — Audience:** Çoğu telefondan giren öğrenci, freelancer ve ekipler.

**R — Response:**
- Rezervasyon: alan, tarih, kişi, dilim ya da oda için başlangıç ve süre, kullanıcı tipi, ad, e-posta, telefon.
- Bize yaz: ad, e-posta, konu, mesaj.
- KVKK aydınlatma metni ve onay kutusu.
- Onay ekranında sunucunun verdiği kod; oda seçilince kazanılacak yıldız.

**Kabul kriterleri:** Hatalı alan tek tek gösteriliyor, odak ilk hataya gidiyor. Gönderim başarısızsa yazılanlar silinmiyor. 320 px'te yatay kaydırma yok.

**Sonuç notu:** İki form çalışıyor; denemelerde geçmiş saat ve dolu saat reddedildi, yazılanlar formda kaldı. Gönderim hatası formun başında kaldığı için görünmüyordu, odak oraya taşındı. KVKK sayfasında işletme unvanı, adres ve saklama süresi yer tutucu.

---

## İstem 19 · CRM girişi, rezervasyonlar ve gelen mesajlar

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** Siteden gelen kayıtlar ortak veritabanında. CRM'in Rezervasyonlar ve Destek ekranları boş.

**O — Objective:** Siteden gelenleri göster ve yönetilebilir yap.

**S — Style:** Var olan tablo, filtre ve pencere bileşenleri kullanılır. Veri yalnız `src/data/kaynak.ts` üzerinden gelir.

**T — Tone:** İşi söyleyen düğmeler: Onayla, Check-in yap, Gelmedi.

**A — Audience:** Barda duran ya da mesajlara bakan BASE çalışanı.

**R — Response:**
- E-posta ve parolayla giriş, çıkış.
- Rezervasyonlar: siteden gelenler önce; arama, durum filtresi, durum değiştirme. Gerçek ve sentetik kayıt yazıyla ayrılır.
- Destek: gelen mesajlar, sorumlu kişi ve durum (açık, işlemde, çözüldü).

**Kabul kriterleri:** Siteden yapılan kayıt yenileyince CRM'de görünüyor. Yalnız izinli durum geçişleri açık. İptal ve "gelmedi" önce soruluyor.

**Sonuç notu:** Siteden yapılan deneme rezervasyonu ve mesajı CRM'de göründü, durumları değişti. Genel Bakış 30 Kasım'a kadarki dönemi gösterdiği için siteden gelen yeni kayıtlar KPI'lara henüz girmiyor.

---

## İstem 20 · Yıldız sistemi

**Parça:** Web sitesi + CRM · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** Furkan, oda kiralayan müşterinin içecek kazanmasını istiyor.

**O — Objective:** Proje odası saatlerini yıldıza, yıldızları içecek hakkına çevir.

**S — Style:** Yıldız ayrıca yazılmaz, rezervasyonlardan hesaplanır; yalnız verilen içecek kaydedilir. Böylece iki sayı birbirinden ayrılamaz.

**T — Tone:** Tek cümlede anlaşılan kural.

**A — Audience:** Oda kiralayan ekipler ve içeceği veren barista.

**R — Response:**
- Gelinen her proje odası saati 1 yıldız, 5 yıldız 1 içecek. Saatler farklı günlerden birikir.
- Kabin, masa, etkinlik, iptal ve no-show yıldız kazandırmaz.
- Müşteriler ekranında biriken yıldız, içecek hakkı ve "İçecek ver".

**Kabul kriterleri:** 2 + 3 saat bir içecek eder; 7 saat bir içecek ve 2 yıldız eder. Düğmeye iki kez basmak aynı hakkı iki kez kullanmaz.

**Sonuç notu:** Çalışıyor, örnekler testte. Furkan'ın onayladığı kurallar: ödül filtre kahve, latte, iced latte ya da çaydır; yıldızın süresi dolmaz; yıldızlar rezervasyonu yapan e-postada birikir.

---

## İstem 21 · Canlı Kat Planı

**Parça:** CRM + sunucu · **Araç:** Claude Code · **Tarih:** 15.12.2026

**C — Context:** Rezervasyonlar tabloda satır olarak görünüyor; "şu an nerede boş yer var?" sorusunun hızlı cevabı yok. Furkan kapasiteyi büyüttü: 8 sessiz kabin, 100 koltuklu ortak masa, 10 adet 4 kişilik ve 5 adet 8 kişilik proje odası (ilk kararda 15 + 10). Sentetik veri de 2.000 müşteriye büyüdü.

**O — Objective:** BASE'in kuşbakışı planı: seçilen gün ve saatte her kabin, koltuk ve oda dolu mu, onay mı bekliyor, boş mu? Siteden gelen yeni rezervasyon sayfa yenilenmeden planda görünsün.

**S — Style:** Koyu "gece planı" zemini; dolu yer ışık gibi yanar. Durum yalnız renkle anlatılmaz: bekleyen kesik çizgili ve taralı, boş yalnız çerçeve. Renkler tasarım değişkenlerinde, kontrast aracında denetlenir.

**T — Tone:** Kısa etiketler: "Günü oynat", "Planda göster", "Onayla".

**A — Audience:** Barda duran BASE çalışanı ve projeyi değerlendiren hoca.

**R — Response:**
- Plan: 4 kişilik odalar, sessiz kabinler, beş uzun masada 100 koltuk, 8 kişilik odalar, etkinlik alanı. Her bölgede "dolu / toplam" sayısı.
- Saat şeridi: günün 24 saatinin doluluğu çubuk olarak; kaydırıcıyla saat seçilir, "Günü oynat" günü saat saat akıtır.
- Birime tıklayınca: müşteri, zaman, durum, site kodu; onay bekleyen için "Onayla", zamanı gelen için "Check-in yap". Boş birimde sıradaki rezervasyonun saati.
- Canlı izleme: CRM 4 saniyede bir sunucuya kısa bir özet sorar (`/api/crm/live`); siteden yeni rezervasyon gelince kayıtlar yenilenir, plan o saate gider, yer yanıp söner ve bildirim çıkar.
- Bugün kayıt yoksa plan, kayıtlarda en çok yerin dolu olduğu anla açılır ve bunu yazar. Bu an, her alanın kendi doluluk oranı toplanarak seçilir; yalnız koltuk saatine bakılsaydı 100 koltuk odaları bastırırdı.

**Kabul kriterleri:** Aynı anda iki rezervasyon aynı birime konmaz, kapasite aşılmaz; aynı veri her açılışta aynı yerleşimi verir. Klavyeyle her bölgeye tek sekme durağıyla girilir, ok tuşlarıyla gezilir. 320 px'te yatay kaydırma yok. Hareket azaltma tercihinde yanıp sönme yok.

**Sınır:** Kayıtlar hangi kabinin ya da odanın verildiğini değil, kaç birim tutulduğunu söyler. Numaralar temsilidir; ekranda yazılıdır.

**Sonuç notu:** Yerleşim testlerde doğrulandı: 14.734 sentetik kayıtta taşan yok, çakışan birim yok (10 test). Sunucuda canlı özet ucu giriş istiyor ve yeni rezervasyonda değişiyor (test). Supabase'deki sentetik kayıtlar yeni kapasiteyle yenilendi, siteden gelen kayıtlar korundu. İlk denemede 25 odanın en yoğun anda yalnız 3'ü doluydu. Oda talebini artırmak ortalama ücretli kullanım tutarını 300 TL sınırının üstüne çıkardı (310 TL), geri alındı. Furkan oda sayısını 10 + 5'e indirdi. Plan artık en canlı anla açılıyor: 8 kabinin hepsi, 45 koltuk, 4 kişilik 3 oda ve 8 kişilik 5 odanın hepsi dolu.

---

## İstem 21-R1 · Kat Planı krokisi

**Parça:** CRM · **Araç:** Claude Code + görsel üretme aracı · **Tarih:** 15.12.2026

**C — Context:** İstem 21'deki plan bölge bölge kutulardan oluşuyordu. Furkan gerçek bir kroki gibi, BASE ortamına benzeyen bir görünüm istedi. Önce bir referans görsel üretildi: `docs/referans/kat-plani-referans.webp`.

**O — Objective:** Planı referanstaki düzende, kuşbakışı kroki olarak çiz; her kabin, koltuk ve oda tıklanabilir kalsın.

**S — Style:** Krem ahşap zemin, espresso duvarlar, karamel masalar, BASE'in marka renkleri. Dolu yer yanık turuncuya döner ve hafifçe parlar; onay bekleyen taralı ve kesik çerçeveli; boş krem. Renkler tasarım değişkenlerinde, kontrast aracında denetlenir.

**T — Tone:** Etiketler Türkçe ve sayılı: "Ortak masa, 45 / 100 dolu".

**A — Audience:** BASE çalışanı ve hoca.

**R — Response:**
- SVG kroki: üstte 10 küçük oda, sağda 5 büyük oda, solda 8 kabin, ortada 5 uzun masada 100 koltuk, altta etkinlik alanı, kahve barı, tuvaletler ve giriş.
- Referansta 4 masa ve yaklaşık 80 sandalye vardı; veri modeliyle aynı olsun diye 5 masa × 20 koltuk çizildi.
- Klavye: her bölgeye tek sekme durağı, ok tuşlarıyla gezinme, Enter ile açma.
- 900 px'ten dar ekranda kroki yerine İstem 21'deki bölge ızgarası görünür; kroki telefonda dokunulamayacak kadar küçülür.
- Geliştirme sunucusunda sentetik veriyle açılan önizleme: `#/kat-plani-onizleme`. Yayında yoktur.

**Kabul kriterleri:** Plan birimleri ve sayılar İstem 21 ile aynı. Kontrast denetimi temiz. 320 px'te yatay kaydırma yok.

**Sonuç notu:** Önizlemede 124 tıklanabilir birim; en canlı anda (18 Kasım 17.00) 62'si dolu. Oda tıklayınca ayrıntı açıldı; klavyeyle kabinler arasında gezinildi ve Enter ile açıldı; 30 Kasım 18.00'de 7 onay bekleyen birim taralı göründü. 320 px'te sayfa genişliği 320 px, ızgara görünümü açık. Testler 166/166.

## İstem 12–14 · Pazarlama ve Analitik (öne alındı)

Furkan 15.12.2026'da bu iki ekranı 12–14. hafta istemlerini beklemeden istedi. Kapsam gereksinimlerdeki PZ-1–3 ve AN-1–3 hikâyeleridir. İş o gün kısa bir istekle yapıldı; aşağıdaki CO-STAR hâli 31.12.2026'da bu istekten ve ortaya çıkan ekranlardan yazıldı.

**C — Context:** BASE CRM'de Genel Bakış, müşteriler, rezervasyonlar ve sentetik kampanya kayıtları var. Pazarlama ve Analitik menüleri henüz boş.

**O — Objective:** Hangi kampanyanın işe yaradığını ve hangi müşterilerin kaybedilmek üzere olduğunu gösteren iki ekran yap.

**S — Style:** Mevcut CRM tasarımı; her sayının tanımı ekranda yazılı, grafiklerin tablo hâli var.

**T — Tone:** Sade ve kesin; veriden çıkmayan sonuç yazılmaz.

**A — Audience:** İşletme sahibi ve pazarlama sorumlusu.

**R — Response:** `Pazarlama.tsx`, `Analitik.tsx`, hesaplar `src/domain/` altında ayrı dosyalarda ve bu hesapların testleri.

**Kabul kriterleri:** İzinsiz kişi hedef listeye girmez. Kanal ve hizmet gelirlerinin toplamı Genel Bakış'taki net gelire eşittir.

**Sonuç notu (15.12.2026 kaydı):**


- **Pazarlama** (`src/modules/Pazarlama.tsx`, hesaplar `src/domain/pazarlama.ts`): kampanya tablosu ve hunisi (görüntüleyen, tıklayan, başvuran, dönüşen; her biri benzersiz kişi), edinim kanalına göre kayıtlı ve ücretli müşteri, izinli hedef liste ön izlemesi (izinsiz ve arşivdeki kişiler çıkarılır, sayıları yazılır, mesaj gönderilmez).
- **Analitik** (`src/modules/Analitik.tsx`, hesaplar `src/domain/analitik.ts`): 30 Kasım itibarıyla davranış segmentleri (yeni, sadık, düzenli, kaybedilmek üzere, kaybedildi, henüz gelmedi; kurallar ekranda yazılı), kaybedilmek üzere olan en çok harcayan 10 kişi, aylık geri dönüş tablosu (yaşanmamış aylar boş), edinim kanalı, hizmet ve alan performansı.
- **Kontrol:** `testler/pazarlama-analitik.test.ts` (8 test). Kanal ve hizmet gelirlerinin toplamı Genel Bakış'taki net gelire eşittir.
- **Segment eşikleri (tasarım kararı, Claude):** 30 gün yakınlık, 90 gün pencere, sadık için en az 6 ücretli kullanım. Furkan ya da hoca farklı eşik isterse yalnız `segmentle` değişir.

## İstem 22 · BASE Asistan (müşteri)

**Parça:** AI uygulaması + site + sunucu · **Araç:** Claude Code; uygulamadaki model Google Gemini (ücretsiz katman) · **Tarih:** 19.12.2026

Bu kayıt ve sonraki ikisi, iş bittikten sonra 20.12.2026'da koda ve oturum notlarına bakılarak yazıldı.

**C — Context:** Site rezervasyon alıyor, CRM kaydı görüyor. Ziyaretçi hangi alanın ona uyduğunu ve o saatte yer olup olmadığını tek tek formdan denemek zorundaydı.

**O — Objective:** Soruyu yalnız BASE bilgi dosyasından yanıtlayan, boş yer bulup öneren ve seçilen yeri rezervasyon formuna taşıyan bir asistan kur.

**S — Style:** Sitenin her sayfasında bir düğme, ayrı `asistan.html` sayfası ve aynı sohbeti açan Windows uygulaması. Öneriler kart olarak gelir.

**T — Tone:** Sıcak, kısa, sade Türkçe. Bilmediğini "Bunu bilmiyorum" diye söyler.

**A — Audience:** BASE'e gelmek isteyen öğrenci ve çalışanlar.

**R — Response:**
- `ai-app/knowledge/base-bilgi.md`: asistanın bildiği her şey. Fiyat ve boş yer burada değil, veritabanındadır.
- İki görev, iki istem: `prompts/sistem-1-sohbet.md` (isteği anla, soruyu yanıtla) ve `prompts/sistem-2-oneri.md` (boş yerlerden 1–3 öneri seç).
- `backend/lib/asistan.js`, uç `/api/assistant`. Anahtar yalnız sunucudadır.

**Kabul kriterleri:** Model yalnız sunucunun bulduğu yerlerden seçer. Ad, e-posta ve telefon modele gitmez. Bilgi dosyasında olmayan soruya uydurma cevap verilmez.

**Sonuç notu:** Sohbetten rezervasyon açıldı ve CRM'e "onay bekliyor" olarak düştü. Otomatik testler sahte Gemini yanıtıyla çalışır. Ücretsiz katman dakikada 10'dan çok istekte 429 verdi; o zaman öneri nedeni yazılmadan gösterilir.

## İstem 23 · Yönetici asistanı

**Parça:** CRM + sunucu · **Araç:** Claude Code; uygulamadaki model Google Gemini (ücretsiz katman) · **Tarih:** 19.12.2026

**C — Context:** CRM'de sayılar hazır, ama yönetici "geçen hafta neden düştü" gibi bir soruyu ekranlar arasında kendisi aramak zorundaydı.

**O — Objective:** CRM'in hesapladığı sayılarla soru yanıtlayan, müşteri mesajı taslağı ve dönem raporu yazan bir ekran ekle.

**S — Style:** CRM'in kendi bileşenleri; sohbet, örnek sorular ve rapor düğmesi.

**T — Tone:** Kısa ve sayılı. Yapılacak iş varsa açıkça söyler.

**A — Audience:** İşletme sahibi, vardiya yöneticisi ve pazarlama sorumlusu.

**R — Response:**
- `src/domain/asistanOzeti.ts` isimsiz bir özet hazırlar; hesabı CRM yapar, model yalnız yorumlar. Soruda geçen dönemi (dün, geçen hafta, mart) CRM bulur.
- `backend/lib/yonetici.js` cevaptaki sayıları özetle karşılaştırır; istemler `prompts/sistem-3-yonetici.md` ve `sistem-4-rapor.md`.

**Kabul kriterleri:** Müşteri adı, iletişim bilgisi ve mesaj içeriği modele gitmez. Rolün görmediği bilgi asistana da gitmez. Özette olmayan sayı "Kontrol et" uyarısıyla görünür. Asistan kayıt değiştirmez.

**Sonuç notu:** Gerçek Gemini ile 11 farklı soru denendi. Furkan "bilmiyorum" cevabını yetersiz buldu; artık nedeni ve sorulabilecek örnekler de yazılıyor. Testler 206/206 (CRM), 40/40 (sunucu).

## İstem 24 · Canlı 3D kafe

**Parça:** CRM · **Araç:** Claude Code + three.js · **Tarih:** 20.12.2026

**C — Context:** İstem 21-R1'deki kroki doluluğu gösteriyor, ama derste sunulacak panelde akılda kalan bir sahne yoktu. Furkan 3D kafeyi seçti.

**O — Objective:** Kat Planı'nda aynı veriyle çalışan, döndürülebilen bir 3D kafe göster. Sahne süs değil, doluluğu okutan bir görünüm olsun.

**S — Style:** Krokinin ölçüleri ve BASE renkleri. Işık günün saatine göre değişir; dolu yerde oturan bir kişi görünür.

**T — Tone:** Etiketler krokideki gibi kısa ve sayılı.

**A — Audience:** Dersteki hoca ve sınıf; sonra BASE çalışanı.

**R — Response:**
- `src/modules/kafe3b/sahne.ts`, `Kafe3B.tsx` ve ölçüler için `src/domain/katOlculeri.ts`. Kütüphane yalnız Kat Planı açılınca yüklenir.
- Odaya tıklayınca ayrıntı açılır. Siteden rezervasyon gelince kamera geleni izler.
- 2B kroki yedek olarak durur; 3D açılamazsa ya da kullanıcı isterse o görünür.

**Kabul kriterleri:** Dolu birim sayısı krokiyle aynı. Hareketi azalt ayarına uyar. Telefonda sahne kadraja sığar.

**Sonuç notu:** Canlı an tarayıcıda taklit bir kayıtla denendi, gerçek siteden gelen kayıtla denenmedi. Sınıf bilgisayarında prova yapılmadı. Testler 212/212.

## İstem 25 · Final yönergesindeki eksikler

**Parça:** CRM + sunucu · **Araç:** Claude Code · **Tarih:** 20.12.2026

**C — Context:** Panel hocanın final yönergesi ve Hafta 11 belgesiyle karşılaştırıldı. Müşteri ekleme, düzenleme ve not (MU-2, MU-4), ekranda kohort tablosu (AN-2) ve segmente bağlı kampanya oluşturma (PZ-3) eksikti.

**O — Objective:** Bu üç eksiği ve küçük farkları (müşteri filtreleri, destek talebinin sorumlusu ve durumu, iki KPI kartı) kapat.

**S — Style:** Yeni görünüm yok; mevcut form, pencere, tablo ve kart bileşenleri.

**T — Tone:** Hata mesajı ne yapılacağını söyler: "Bu e-posta başka bir müşteride kayıtlı."

**A — Audience:** İşletme sahibi, vardiya yöneticisi, pazarlama sorumlusu.

**R — Response:**
- Sunucu: `lib/kayit.js` ve `/api/crm/customers`, `notes`, `campaigns`, `tickets`. Müşteri ve not sahip ile vardiyaya, kampanya sahip ile pazarlamaya açıktır.
- Müşteriler: "Müşteri ekle", son ziyaret ve durum (aktif, arşiv) filtreleri. Profilde "Düzenle" ve "Not ekle". E-posta ve telefon yazılırsa KVKK bilgilendirmesi işaretlenir.
- Pazarlama: "Yeni kampanya". Hedef grup müşteri tipi ya da davranış segmentidir; izinli kişi sayısı kaydetmeden görünür. Mesaj gönderilmez. Sonucu olmayan kampanya ROI ve maliyet toplamına girmez.
- Analitik: geri dönme tablosu (kohort). Yaşanmamış aylar boştur, ortalama kişi sayısıyla ağırlıklıdır.
- Destek: kayıtlı talebin sorumlusu ve durumu değişir. Genel Bakış: "Yeni müşteri" ve "Bugünkü rezervasyon" kartları.

**Kabul kriterleri:** Yetkisi olmayan rol 403 alır. Kayıt sayfa yenilenince durur. Aynı e-posta ikinci müşteriye yazılamaz. `npm run yenile` elle eklenen müşteri, not ve kampanyayı silmez.

**Sonuç notu:** Müşteri ekleme, arşivleme, not, kampanya ve talep kaydı tarayıcıda yerel veritabanıyla denendi; deneme kayıtları silindi. Beş ekranda 375 px'te yatay taşma yok. Testler 217/217 (CRM), 43/43 (sunucu).

## İstem 26 · Tahmin ve Bugünün işleri

Bu kayıt ve sonraki dördü, iş bittikten sonra 22.12.2026'da koda ve oturum notlarına bakılarak yazıldı.

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 17–20.12.2026

**C — Context:** Panel geçmişi gösteriyordu; yönetici yarın kaç kişi gerekeceğini ve önce neye bakacağını kendisi çıkarıyordu.

**O — Objective:** Önümüzdeki 7 günün doluluğunu tahmin et, vardiya öner ve Genel Bakış'ta en fazla birkaç önemli işi sırala.

**S — Style:** Basit ve açıklanabilir yöntem; ısı haritası ve kısa kartlar.

**T — Tone:** Yapılacak işi söyler: "Yarın öğleden sonra için 3 personel planla."

**A — Audience:** Vardiya yöneticisi ve işletme sahibi.

**R — Response:** `src/domain/tahmin.ts` (son 8 haftanın aynı gün ve saatinin ortalaması), `src/modules/Tahmin.tsx`, `src/domain/isler.ts`.

**Kabul kriterleri:** Tahmin yalnız o günden önceki kayıtları kullanır. İsabet "geçen haftanın aynısı" yöntemiyle karşılaştırılıp ekranda yazar. Şimdiden alınmış rezervasyonun altına inmez.

**Sonuç notu:** Çalışıyor. 22.12'de bugünün yarım kalan verisi tahmine katılmayacak şekilde düzeltildi.

## İstem 27 · Windows uygulaması

**Parça:** AI uygulaması · **Araç:** Claude Code + Electron · **Tarih:** 19.12.2026

**C — Context:** Asistan sitede çalışıyor; final yönergesi kendi simgesiyle açılan bir masaüstü uygulaması istiyor.

**O — Objective:** Aynı asistanı ayrı pencerede ve BASE simgesiyle aç.

**S — Style:** Dar, sohbet boyunda pencere; sitenin renkleri.

**T — Tone:** Bağlantı yoksa ne yapılacağını söyleyen kısa bir ekran.

**A — Audience:** BASE'i sık kullanan müşteri.

**R — Response:** `src/ana.js`, `src/ayar.json` (site adresi), `simge/simge.png`, `npm run kurulum` ile kurulum dosyası.

**Kabul kriterleri:** Uygulamada API anahtarı yok. Yalnız asistan sayfası bu pencerede açılır, diğer bağlantılar tarayıcıya gider. Kurulum masaüstüne kısayol koyar.

**Sonuç notu:** Kurulum dosyası üretildi. 22.12'de adres canlı siteye çevrildi ve dosya yeniden üretildi.

## İstem 28 · Canlı yayın

**Parça:** Sunucu · **Araç:** Claude Code + Vercel · **Tarih:** 20–21.12.2026

**C — Context:** Site, CRM ve sunucu yalnız bilgisayarda çalışıyordu.

**O — Objective:** Üçünü tek adresten yayınla; gizli bilgiler depoya ve sohbete girmesin.

**S — Style:** Ücretsiz plan sınırına uymak için bütün uçlar tek sunucu fonksiyonunda.

**T — Tone:** Betikler hangi adımda durduğunu ve nedenini yazar.

**A — Audience:** Siteyi yayınlayan ekip üyesi.

**R — Response:** `araclar/yayin.js` paketi hazırlar; ayarlar Vercel ortam değişkenlerinde durur.

**Kabul kriterleri:** Site ve `/admin/` aynı adreste açılır. Yayında giriş kapatılamaz. Anahtarlar tarayıcıya inmez.

**Sonuç notu:** Yayında: https://base-coworking-five.vercel.app

## İstem 29 · Yapay zekâ görsellerinin krokiye göre seçilmesi

**Parça:** Web sitesi · **Araç:** Claude Code; görseller GPT Astra · **Tarih:** 21.12.2026

**C — Context:** Beş görsel yeri boştu. Üretilen görsellerin bir kısmı kat planıyla çelişiyordu.

**O — Objective:** Yalnız kroki ve yerleşimle tutarlı görselleri siteye al.

**S — Style:** Aynı meşe, karamel keçe ve siyah lamba dili; görsellerde yazı yok.

**T — Tone:** Alt metinler görselde ne varsa onu anlatır.

**A — Audience:** Alanlara karar veren ziyaretçi; ekran okuyucu kullananlar.

**R — Response:** Görseller webp olarak yerleştirilir; girmeyenlerin nedeni Bölüm 3'te yazılır.

**Kabul kriterleri:** Oda sayısı ve cam yüzler krokiye uyar. Denize bakan pencere yok.

**Sonuç notu:** 4 alan görseli, Hakkımızda görseli, yıldızlar ve asistan simgesi girdi; 5 görsel uymadığı için girmedi. 22.12'de PODS için kapalı kabin istemi ve 8 yeni galeri istemi yazıldı (P1, P2, GL1–GL8); görseller henüz üretilmedi.

## İstem 30 · Kendiliğinden ilerleyen tarih ve sadeleştirme

**Parça:** CRM + sunucu + site · **Araç:** Claude Code · **Tarih:** 22.12.2026

Ekibin isteği: "iletişim bilgilerini random bilgilerle doldur, Şu an BASE'te kısmını kaldır, crmden tekrar gelme oranı ve yeni müşteriyi kaldır kpilardan, crmde tarihi yenilenecek şekilde güncelle hala gün 30 kasım gözüküyor ona göre yeni sentetik verilerde oluştur".

**C — Context:** Sentetik veri 30 Kasım'da bitiyordu, panel hep o günü gösteriyordu. Siteden gelen yeni kayıtlar bu yüzden KPI'lara girmiyordu.

**O — Objective:** CRM'in "bugün"ü takvimle birlikte ilerlesin ve her gün yeni kayıt görünsün.

**S — Style:** Veri yine sabit seed ile bir kez üretilir. Elle yapılan değişiklikler ve siteden gelen kayıtlar önceliklidir.

**T — Tone:** Bugün için "henüz bitmedi" bilgisi açıkça verilir.

**A — Audience:** Paneli her gün açan yönetici.

**R — Response:**
- Üretici 31 Ocak 2027'ye uzatılır; `src/data/akis.ts` veriyi kurulum anında ikiye böler, `sentetik_akis` tablosu geleceği tutar.
- `lib/akis.js` CRM açıldıkça vakti gelen olayları işler.
- Genel Bakış'tan ve Pazarlama özetinden "Tekrar gelme oranı" ve "Yeni müşteri" kartları kalkar.
- Sitede "Şu an BASE'te" bölümü kalkar; adres, telefon ve e-posta uydurma bilgilerle dolar.

**Kabul kriterleri:** Hangi anda kurulursa kurulsun tutarlılık sorunu 0. Elle değiştirilen kayıt ezilmez. Aynı olay iki kez işlenmez. 18 veri kontrolü PASS.

**Sonuç notu:** Panel 22 Aralık 2026'yı gösteriyor, 18 kontrol PASS. Sentetik veri 31 Ocak 2027'de biter; sonrası için üreticinin son günü uzatılmalı.

## İstem 31 · PODS kabini, fiyatlar, hızlı hero ve bülten

**Parça:** Site + sunucu + CRM · **Araç:** Claude Code · **Tarih:** 22.12.2026

Ekibin isteği: "bunu da pods'a ekle ve 3d modeli bu fotoğrafa uygun şekilde tekrar yap" ve "1,4 ve 5. maddeleri de düzenle uygun şekilde" (fiyat, hero hızı, bülten formu).

**C — Context:** Site yönergeyle karşılaştırıldı: PODS görseli açık masa gösteriyordu, fiyat hiç yoktu, hero yavaş telefonda 2,5 saniyeyi aşıyordu, bülten formu yoktu.

**O — Objective:** Dört eksiği kapatmak ve bülten iznini CRM'e düşürmek.

**S — Style:** 3D kabin koddan kurulur, ölçü ve malzeme fotoğraftan alınır. Fiyatların sitedeki tek kaynağı `js/fiyat.js`.

**T — Tone:** Kısa ve net; ziyaretçi neye izin verdiğini açıkça okur.

**A — Audience:** Siteye ilk kez telefondan giren öğrenci ve listeyi CRM'de gören pazarlama sorumlusu.

**R — Response:**
- PODS kartında yeni görsel; 3D modelde meşe gövdeli, cam kapılı üç kabin.
- Alan kartlarında fiyat, kahve barı menüsü, rezervasyon formunda toplam tutar.
- Hero, sahne görselleri ve logo hafif biçimde; film kareleri sayfa yüklenince iner.
- `POST /api/newsletter`: ad, e-posta, kullanıcı türü ve izin kutusu; kişi CRM'e e-posta izniyle düşer.

**Kabul kriterleri:** Site fiyatı CRM kataloğuyla aynı (test karşılaştırır). İzin kutusu işaretlenmeden kayıt yok. Aynı e-posta ikinci müşteri açmaz. 320 px'te taşma yok.

**Sonuç notu:** Yavaş telefon koşulunda hero 2,7–3,2 saniyeden 1,4–2,3 saniyeye indi. İlk denemede yalnız yükleme önceliği değişti ve fark etmedi; asıl yük 111 KB'lık logoydu.

## İstem 32 · CRM'den müşteriye e-posta ile cevap

**Parça:** CRM + sunucu · **Araç:** Claude Code · **Tarih:** 22.12.2026

Ekibin isteği: "crm'de destek taleplerini görüyoruz fakat kullanıcıya cevap çözüm maili gönderen bir mesaj kutusu ve mail gönderme sistemi de olmalı"

**C — Context:** "Bize yaz" mesajları Destek ekranına düşüyordu. Çalışan yalnız durumu değiştirebiliyor, cevap için kendi posta programını açıyordu.

**O — Objective:** Cevabı CRM içinden yazıp müşterinin e-postasına göndermek ve yazışmayı mesajın altında saklamak.

**S — Style:** Mevcut mesaj penceresi, form bileşenleri ve renkler kullanılır.

**T — Tone:** Kısa ve net; gönderim başarısızsa açıkça söylenir.

**A — Audience:** İşletme sahibi ve vardiya yöneticisi.

**R — Response:**
- Mesaj penceresinde hazır selamlamalı cevap kutusu, "Gönderince mesajı çözüldü yap" seçeneği ve önceki cevaplar.
- `POST /api/crm/messages`; cevaplar `message_replies` tablosunda.
- Gönderim SMTP (Gmail uygulama parolası) ya da alan adı doğrulanmış Resend ile; `npm run posta` hesabı ayarlar.

**Kabul kriterleri:** Pazarlama rolü cevap yazamaz ve cevapları göremez. Mesajın durumu yalnız e-posta kabul edilince değişir. Gönderilemeyen cevap "Gönderilemedi" diye görünür, yazılan metin kaybolmaz. Posta hesabı yoksa sistem gönderilmiş gibi davranmaz.

**Sonuç notu:** Resend'in deneme adresi yalnız hesap sahibine ulaştığı için SMTP yolu eklendi. Gönderim yerel sahte posta sunucusuyla denendi.

## İstem 33–38 hakkında

Bu altı kayıt iş bittikten sonra, 30.12.2026'da ekibin yazışmalarına ve koda bakılarak CO-STAR düzenine çevrildi. "Ekibin isteği" satırları 22.12.2026'da yazılan özgün mesajlardır.

## İstem 33 · Fotoğraflı Kafe Menüsü

**Parça:** Web sitesi · **Araç:** Claude Code; ürün fotoğrafları GPT ile üretildi (Bölüm 3, ME1–ME24) · **Tarih:** 22.12.2026

Ekibin isteği: "siteye menü kısmı eklememiz lazım menüde klasik kahveler soğuk içecekler, atıştırmalıklar, tuzlu ve tatlı yiyecekler olsun fotoğraflı bir menü olsun"

**C — Context:** Sitede kahve barı tek kartla anlatılıyordu. Ziyaretçi ne içip yiyebileceğini, fiyatını ve alerjenini göremiyordu.

**O — Objective:** Türkçe ve İngilizce, fotoğraflı bir Kafe Menüsü sayfası kur.

**S — Style:** Sitenin koyu kahve teması ve token dosyası. Sayfa `tools/menu.py` ile tek ürün listesinden üretilir.

**T — Tone:** Kısa ürün adı ve açıklama; alerjen ve süt bilgisi açık.

**A — Audience:** Telefondan bakan öğrenci ve çalışan.

**R — Response:** `menu.html`, `en/menu.html`, `js/menu.js`, `tools/menu.py`; ürün kartlarında fotoğraf, fiyat, kalori ve alerjen; süt seçenekleri bölümü.

**Kabul kriterleri:** Her ürünün fotoğrafı aynı seriden. Site fiyatı CRM kataloğuyla aynı. Dar ekranda tek sütun.

**Sonuç notu:** Çalışıyor. Kaloriler, ekstra fiyatları ve alerjenler varsayılan tariflere göre yazıldı, ölçülmedi.

## İstem 33-R1 · Kafe Menüsü (düzeltme)

**Parça:** Web sitesi · **Araç:** Claude Code · **Tarih:** 22.12.2026

Ekibin istekleri: "kafe menüsünde mobil görünümü düzenle, süt seçeneklerini tatlılardan sonraya koy ekstralar kategorisi ekle, krema vs, besinlere kalori değeri ekle" ve "sitede kafe menüsü kısmında klasik kahve seçersem sadece klasik kahveler gözüksün mesela ona göre ayarla, kvkk metni açılır kutu şeklinde olsun farklı sekmeye atma"

**C — Context:** Menü uzundu; bölüm düğmesi yalnız sayfayı kaydırıyordu. KVKK metni yeni sekmede açılınca ziyaretçi formdan uzaklaşıyordu.

**O — Objective:** Seçilen bölümü tek başına göster, Ekstralar bölümünü ekle, KVKK metnini sayfadan ayrılmadan okut.

**S — Style:** Kaydırırken üstte kalan bölüm şeridi; mevcut açılır pencere bileşeni.

**T — Tone:** Düğme adı bölümün adıdır: "Klasik kahveler".

**A — Audience:** Telefondan menüye bakan ve form dolduran ziyaretçi.

**R — Response:** `js/menu.js` içinde bölüm seçimi ve "Tümü" düğmesi; `js/main.js` içinde KVKK penceresi; Ekstralar bölümünde 8 ürün.

**Kabul kriterleri:** Bir bölüm seçilince yalnız o bölüm görünür. KVKK penceresi kapanınca forma yazılanlar durur. İki dilde de çalışır.

**Sonuç notu:** Çalışıyor. Denemede asistan düğmesinin telefonda KVKK bağlantısını örttüğü görüldü ve düzeltildi.

## İstem 34 · CRM'de Kafe Satışları

**Parça:** Veritabanı + CRM · **Araç:** Claude Code · **Tarih:** 22.12.2026

Ekibin isteği: "menü için crm'e uygun tablolar ve sentetik veriler üret, en çok hangi ürün alınmış vs tarzında"

**C — Context:** Site menüsünde ürünler vardı, ama CRM kafe satışını tek kalem olarak görüyordu.

**O — Objective:** Ürün ve süt düzeyinde satış verisi tut; en çok satanı bir bakışta göster.

**S — Style:** Mevcut kart, yatay çubuk ve tablo bileşenleri; üstteki dönem ve segment seçimi geçerlidir.

**T — Tone:** Başlık soruya cevap verir: en çok satan ürün, bölüm payı, süt tercihi.

**A — Audience:** İşletme sahibi ve vardiya yöneticisi. Vardiya tutar değil adet görür.

**R — Response:** `menu_items` ve `item_milks` tabloları, sabit seed'li kafe satışları, `src/domain/menu.ts`, `src/modules/Kafe.tsx`.

**Kabul kriterleri:** Ürün satışları rezervasyon kalemlerine kimlikle bağlıdır. Vardiya rolüne fiyat gönderilmez. Kafe geliri Genel Bakış'takiyle aynıdır.

**Sonuç notu:** Çalışıyor. İlk sürümde kafe geliri iki ekranda farklıydı; İstem 38'de düzeldi.

## İstem 35 · Ana sayfada gündüz–gece kapanışı

**Parça:** Web sitesi · **Araç:** Claude Code; gece karesi yapay zekâ ile üretildi · **Tarih:** 22.12.2026

**C — Context:** BASE 7/24 açık, ama ana sayfada bunu gösteren bir an yoktu. Başlık ekipten geldi: "Gece gündüz, çalışma senin ritminde."

**O — Objective:** Ziyaretçi güneş–ay kontrolünü sürükleyince aynı cephe gündüzden geceye geçsin.

**S — Style:** Gündüz ve gece kareleri üst üste oturur; çizginin geçtiği lambalar yanar. Yeni mekân ya da logo uydurulmaz.

**T — Tone:** Sakin; hareketi ziyaretçi başlatır.

**A — Audience:** Gece çalışacak yer arayan öğrenci.

**R — Response:** `js/gunduz-gece.js` ve ana sayfanın kapanış bölümü, iki dilde.

**Kabul kriterleri:** Bölüm gündüzle açılır, kendiliğinden geçiş yapmaz. Fare, dokunma ve klavyeyle çalışır. Hareketi azalt ayarına uyar.

**Sonuç notu:** Çalışıyor. Gece görseli bölüme yaklaşınca yüklenir.

## İstem 36 · Kampanya e-postası ve listeden çıkma

**Parça:** CRM + sunucu · **Araç:** Claude Code · **Tarih:** 22.12.2026

Ekibin istekleri: "kampanyaya kaydolma kısmı nasıl çalışıyor", "Gönderme düğmesini ekle" ve "supabase'de kampanya üyeleri olarak gözüksün"

**C — Context:** Bülten formu izin topluyor, CRM'de kampanya oluşturuluyordu; ama mesaj gönderen bir parça ve listeden çıkma yolu yoktu.

**O — Objective:** İzin veren gerçek kişilere CRM'den kampanya e-postası gönder; herkes tek bağlantıyla listeden çıkabilsin.

**S — Style:** Mevcut kampanya listesi ve pencere bileşeni; posta hattı İstem 32'dekiyle ortak.

**T — Tone:** Düğme kaç kişiye gideceğini söyler: "2 kişiye gönder".

**A — Audience:** İşletme sahibi ve pazarlama sorumlusu.

**R — Response:** `lib/kampanya-posta.js`, `/api/crm/mailings`, `/api/unsubscribe`, `campaign_emails` tablosu ve `kampanya_uyeleri` görünümü.

**Kabul kriterleri:** Sentetik, arşivdeki ve izinsiz müşteriye gitmez. Aynı kampanya bir kişiye bir kez gider. Vardiya yöneticisi gönderemez.

**Sonuç notu:** Sahte posta sunucusuyla denendi. İlk kullanımda kampanya oluşturmanın mesaj da gönderdiği sanıldı ("gelmedi mail kaydolduğum adrese"); artık e-posta kampanyası oluşturulunca mesaj penceresi kendiliğinden açılıyor.

## İstem 37 · Bildirim çanı

**Parça:** CRM · **Araç:** Claude Code · **Tarih:** 22.12.2026

Ekibin isteği: "crm'e bildirim paneli ekle çan şeklinde olsun"

**C — Context:** Siteden gelen kayıt CRM'e düşüyordu, ama başka ekrandaki çalışan bunu fark etmiyordu.

**O — Objective:** Siteden gelen rezervasyon, iptal, mesaj ve liste kayıtlarını her ekranda görünen bir çanda topla.

**S — Style:** Sağ üstte çan ve sayı; basınca sağdan açılan panel. Ayrı bildirim tablosu yok, liste kayıtlardan çıkar.

**T — Tone:** Kim ne yaptı ve ne bekliyor: "Onay bekliyor".

**A — Audience:** Üç rol; herkes yalnız açabildiği ekranların bildirimini görür.

**R — Response:** `src/domain/bildirimler.ts`, `src/app/BildirimPaneli.tsx`.

**Kabul kriterleri:** Sentetik kayıt bildirim üretmez. Yeni kayıt sayfa yenilenmeden görünür. Bildirime basınca ilgili ekran açılır.

**Sonuç notu:** Çalışıyor. Görülme bilgisi tarayıcıda tutulur; başka cihazda aynı bildirimler yeniden yeni görünür.

## İstem 38 · Gerçekçi ve tutarlı veri

**Parça:** Sentetik veri + CRM · **Araç:** Claude Code · **Tarih:** 22.12.2026

Ekibin istekleri: "satış ve müşteri verilerini düzenle abartı veri kullanma" ve "veriler neden tutarsız müşteriler kısmında aktif müşteri 930 mesela ama genel bakışta 700lerde bunları kontrol et her veri tutarlı olmak zorunda"

**C — Context:** Veri ilk yılındaki küçük bir kafe için fazla büyüktü. Aynı kavram ekranlarda farklı tanımlanmıştı.

**O — Objective:** Veriyi küçük bir işletmeye uydur; aynı bilgi her ekranda aynı sayı olsun.

**S — Style:** Üretici sabit seed ile kalır; ortak tanımlar `src/domain` içinde tek yerdedir.

**T — Tone:** Ekran farkı açıklar: "kayıtlı" ile "gelen" müşteri ayrı yazılır.

**A — Audience:** Sayılara bakıp karar veren işletme sahibi ve projeyi değerlendiren hoca.

**R — Response:** Güncel `src/data/uretici.ts` (1.000 müşteri), verilen ikram içecekler için `src/data/ikram.ts`, ekranlar arası denetim için `testler/tutarlilik.test.ts`.

**Kabul kriterleri:** Müşteri sayısı ve gelir bütün ekranlarda aynı. Kimse kazandığından fazla içecek almış görünmez. Siteden gelen kayıtlara dokunulmaz.

**Sonuç notu:** Ziyaret tek tanıma bağlandı: gelip alan kullanmak ya da kafeden alışveriş yapmak. Kayıtlı 930 müşteri 781 gelen ve 149 henüz gelmeyen olarak ayrıldı.

## İstem 39 · Herkese açık demo hesabı

**Parça:** Sunucu + CRM · **Araç:** Claude Code · **Tarih:** 30.12.2026

Ekibin isteği: "Demo hesabını ekle"

**C — Context:** README herkese açık ve CRM giriş bilgisi istiyor. Sahip hesabı ise siteden gelen kişilerin bilgisini görüyor, kayıt değiştiriyor ve e-posta gönderebiliyor.

**O — Objective:** Parolası paylaşılabilen, yalnız sentetik veriyi gösteren, hiçbir şeyi değiştiremeyen bir hesap ekle.

**S — Style:** Ekranlar işletme sahibininkiyle aynı; tasarım değişmez, işlem düğmeleri görünmez.

**T — Tone:** Kısıt açıkça yazılır: "Yalnız sentetik kayıtlar görünür".

**A — Audience:** Projeyi değerlendiren hoca ve depoyu inceleyen herkes.

**R — Response:** `lib/roller.js` içinde `demo` rolü ve satır süzgeci, `lib/crm.js` içinde süzülmüş okuma, `src/app/roller.ts` içinde yetkisiz rol, `testler/akis.test.js` içinde iki güvenlik testi.

**Kabul kriterleri:** Süzgeci yazılmamış tablo boş gelir. Gerçek müşteriye bağlı kayıt, iletişim bilgisi, mesaj ve elle yazılmış not gönderilmez. Bütün yazma uçları 403 döner. Asistan için ayrı ve düşük bir deneme sınırı vardır.

**Sonuç notu:** İki test geçti. Demo siteden gelen kayıtları göstermez; bu yüzden form–CRM akışı demo hesabıyla izlenemez, yerel kurulumda denenebilir.
