# BASE CRM · KPI sözlüğü

Paneldeki her sayı bu dosyadaki tanıma göre kayıtlardan hesaplanır. Kod ile bu dosya çelişirse bu dosya geçerlidir.
KPI (key performance indicator), işin gidişini gösteren temel ölçümdür.

Sürüm: 15.12.2026, İstem 02. Tablo ve alan adları [veri-modeli.md](../crm/docs/veri-modeli.md) ile aynıdır.

## 1. Ortak kurallar

### Dönem
- Dönem, başlangıç gününün 00:00'ından bitiş gününün sonuna kadardır; iki gün de dahildir. Saat dilimi Europe/Istanbul.
- "Bugün", takvimdeki gündür (Europe/Istanbul) ve her gün kendiliğinden ilerler; sentetik veri 31 Ocak 2027'de biter, panel o günden ileri gitmez. Bugün henüz bitmediği için "Son 7, 30, 90 gün" düne kadar olan günleri kapsar; "Bu ay" ve "Tüm dönem" bugünü de içerir. (22.12.2026'ya kadar "bugün" 30 Kasım 2026'da sabitti.)
- **Önceki dönem**, seçili dönemin hemen öncesindeki eşit sayıda gündür. 1–30 Kasım'ın (30 gün) önceki dönemi 2–31 Ekim'dir.
- Önceki dönem verinin başlangıcından (1 Ocak 2026) önceye taşıyorsa karşılaştırma yapılmaz.

### Her KPI hangi tarihe bakar?

| Olay | Tarih alanı |
|---|---|
| Kullanım, iptal, no-show | `Bookings.StartAt`: ziyaretin planlandığı an |
| Üyelik ödemesi | `Memberships.PaidAt` |
| İade | `RefundedAt` |
| Doluluk | `StartAt`–`EndAt` aralığının döneme düşen kısmı |

İptal edilen rezervasyon iptal edildiği güne değil, planlandığı güne yazılır. Böylece bir rezervasyon bütün oranlarda aynı döneme düşer.

### Temel kavramlar
- **Tamamlanmış kullanım:** `Status` değeri `check-in` ya da `tamamlandı` olan kayıt. Kapıdan gelen ziyaret (`Channel = kapıdan`) yalnız ücretliyse sayılır.
- **Kalem tutarı:** `Quantity × UnitPriceAtSale − DiscountAmount`. Üyelikle karşılanan kalemin tutarı 0'dır.
- **Ücretli kullanım:** durumu `check-in` ya da `tamamlandı` olan ve kalem toplamı 0'dan büyük **ya da** geçerli bir üyeliğe (`MembershipID`) bağlı kayıt. 0 TL'lik tanışma ziyareti ücretli değildir.
- **Müşteri sayısı** her zaman benzersiz `CustomerID` ile sayılır.

### Para, yuvarlama ve sıfır payda
- Para kuruş cinsinden tamsayı saklanır ve toplanır. Yuvarlama yalnız ekranda yapılır.
- Tutarlar tam TL, oranlar bir ondalıkla gösterilir: `1.700 TL`, `%52,4`.
- Payda sıfırsa değer "Hesaplanamaz" yazar; 0 ya da %0 yazılmaz.
- Önceki değer 0 ya da hesaplanamazsa yüzde değişim yazılmaz. Oranların değişimi yüzde puan olarak verilir: %40'tan %50'ye çıkış "+10,0 puan"dır.

## 2. Sekiz yönetici KPI'ı

> 22.12.2026: Genel Bakış'ta dört kart görünür: Gelir, Oda ve kabin doluluğu, Aktif müşteri, Bugünkü rezervasyon. Tekrar gelme oranı ve Yeni müşteri kartları Furkan'ın kararıyla kaldırıldı. Aşağıdaki öbür tanımlar grafiklerde, analitikte ve testlerde kullanılmaya devam eder.
>
> **Ortak tanımlar (22.12.2026):** Ziyaret, müşterinin gelip alan kullanması ya da kafeden alışveriş yapmasıdır. Aktif müşteri, dönemde en az bir ziyareti olan kişidir. Kayıtlı müşteri = en az bir kez gelen + henüz gelmeyen. Kafe geliri masada ve odada alınanları da kapsar; iade, kalemlere tutarları oranında bölünür. Bütün ekranlar bu tanımları kullanır (`testler/tutarlilik.test.ts`).

### 2.1 Net gelir
- **İş sorusu:** BASE bu dönemde ne kadar kazandı?
- **Formül:** tamamlanmış kullanımların kalem tutarları + üyelik ödemeleri − iadeler
- **Kaynak:** `Bookings`, `BookingItems`, `Memberships`
- **Tarih:** kullanımda `StartAt`, üyelikte `PaidAt`, iadede `RefundedAt`
- **İstisnalar:**
  - İptal ve no-show gelire hiç girmez. Bu yüzden iptal edilmiş bir rezervasyonun iadesi de düşülmez; düşülürse aynı para iki kez eksilir.
  - Yalnız gelire girmiş bir kullanımın ya da üyeliğin iadesi düşülür.
  - İade, yapıldığı döneme yazılır; geçmiş ayın geliri değişmez. İadesi çok, satışı az bir dönemde sonuç negatif olabilir.
  - Üyelik ödemesinin tamamı ödendiği güne yazılır, aylara bölünmez.
- **Örnek:** 200 + 300 + 1.200 = **1.700 TL**

### 2.2 Tamamlanmış kullanım sayısı
- **İş sorusu:** Alanlar gerçekte kaç kez kullanıldı?
- **Formül:** tamamlanmış kullanım olan `BookingID` sayısı
- **Kaynak ve tarih:** `Bookings.Status`, `Channel`, `StartAt`
- **İstisnalar:** İptal, no-show, beklemede ve onaylandı sayılmaz. Bir kayıtta birden çok kalem olsa da kullanım birdir. Rezervasyonla gelinen ücretsiz tanışma ziyareti sayılır, kapıdan gelen ücretsiz ziyaret sayılmaz.
- **Örnek:** B1, B2, B6 = **3**

### 2.3 Aktif ücretli müşteri
- **İş sorusu:** Bu dönemde kaç kişi ücretli olarak BASE'i kullandı?
- **Formül:** dönemde en az bir ücretli kullanımı olan benzersiz müşteri
- **Kaynak ve tarih:** `Bookings`, `BookingItems`, `Memberships`; `StartAt`
- **İstisna:** Üyelik ödeyip hiç gelmeyen müşteri aktif sayılmaz; ödemesi yine net gelire girer.
- **Örnek:** C1, C5 = **2**

### 2.4 Yeni ücretli müşteri
- **İş sorusu:** Kaç kişi ilk kez ücretli müşterimiz oldu?
- **Formül:** aktif ücretli müşterilerden, bütün geçmişindeki ilk ücretli kullanımı döneme düşenler
- **Kaynak ve tarih:** 2.3 ile aynı; ilk kullanım **filtrelerden bağımsız**, bütün kayıtlarda aranır
- **İstisna:** Kayıt tarihi (`Customers.CreatedAt`) kullanılmaz. Ekim'de kaydolup Kasım'da ilk kez ödeyen müşteri Kasım'da yenidir.
- **Örnek:** C1, C5 = **2**

### 2.5 Tekrar kullanım oranı
- **İş sorusu:** Gelenler yeniden geliyor mu?
- **Formül:** dönemde en az iki ücretli kullanımı olan müşteri ÷ aktif ücretli müşteri
- **Kaynak ve tarih:** 2.3 ile aynı
- **İstisnalar:** İki ayrı `BookingID` gerekir; aynı kayıttaki iki kalem tekrar sayılmaz. Oran dönem uzadıkça doğal olarak yükselir, bu yüzden yalnız eşit uzunlukta dönemler kıyaslanır.
- **Örnek:** C1 ÷ (C1, C5) = 1 ÷ 2 = **%50,0**

### 2.6 Aktif müşteri başına gelir
- **İş sorusu:** Bir aktif müşteri ortalama ne kadar gelir getiriyor?
- **Formül:** net gelir ÷ aktif ücretli müşteri
- **Kaynak ve tarih:** 2.1 ve 2.3
- **İstisna:** Üyelik ödemelerinin yoğun olduğu ayda yükselir; tek başına harcama artışı diye yorumlanmaz.
- **Örnek:** 1.700 ÷ 2 = **850 TL**

### 2.7 Alan/oda doluluk oranı
- **İş sorusu:** Hangi alan dolu, hangisi boş kalıyor?
- **Formül:** her alan türü için dolu birim-saat ÷ satışa açık birim-saat
  - Dolu birim-saat = `UnitsReserved` × rezervasyonun döneme düşen saati
  - Satışa açık birim-saat = `SellableUnits` × 24 × gün sayısı
- **Kaynak:** `Bookings`, `Spaces`
- **Sayılan durumlar:** `onaylandı`, `check-in`, `tamamlandı`, `no-show`. No-show yeri kapattığı için dahildir. İptal ve henüz onaylanmamış `beklemede` dahil değildir.
- **İstisnalar:**
  - Üç tür ayrı gösterilir (FOCUS masası, PODS kabini, MEET odası), tek ortalama verilmez; koltuk ile oda aynı birim değildir.
  - Yalnız kafe alışverişi (`SpaceID` boş) doluluğa girmez.
  - Dönem sınırını aşan rezervasyonun yalnız içeride kalan saatleri sayılır.
  - BASE 7/24 açık olduğu için payda gece saatlerini de içerir; oran, gündüz açık bir kafeye göre düşük görünür.
- **Örnek (Kasım, 720 saat):**

| Alan türü | Dolu | Satışa açık | Oran |
|---|---|---|---|
| FOCUS sessiz çalışma masası | B1 24 + B6 6 = 30 | 100 × 720 = 72.000 | **%0,0** |
| PODS görüşme kabini | B2 5 + B5 2 = 7 | 8 × 720 = 5.760 | **%0,1** |
| MEET toplantı odası | 0 | 17 × 720 = 12.240 | **%0,0** |

### 2.8 İptal/no-show oranı
- **İş sorusu:** Ayrılan yerlerin ne kadarı boşa gidiyor?
- **Formül:** (iptal + no-show) ÷ dönemde başlaması planlanan bütün rezervasyonlar
- **Kaynak ve tarih:** `Bookings.Status`, `Channel`, `StartAt`
- **İstisnalar:** Kapıdan ziyaret rezervasyon değildir, paydaya girmez. Beklemede ve onaylandı paydada vardır. İptal ve no-show oranı kartta ayrıca yazılır; birinin çözümü hatırlatma, diğerininki iptal kuralıdır.
- **Örnek:** iptal 1 ÷ 5 = **%20,0**, no-show 1 ÷ 5 = **%20,0**, toplam **%40,0**

## 3. Filtreler

Üç filtre bütün kart ve grafiklere birlikte uygulanır: tarih, müşteri segmenti, hizmet türü.

**Segment** şimdilik müşteri tipidir (`Customers.CustomerType`): öğrenci, freelancer, topluluk, ekip. Davranıştan hesaplanan RFM segmentleri analitik adımında ayrı bir filtre olarak eklenir. (RFM: son ziyaretin yakınlığı, ziyaret sıklığı ve harcama.)

| KPI | Segment filtresi | Hizmet türü filtresi |
|---|---|---|
| Net gelir | Seçilen müşterilerin geliri | Yalnız o türdeki kalemler. "Üyelik" seçilirse yalnız üyelik ödemeleri |
| Tamamlanmış kullanım | Seçilen müşterilerin kullanımı | O türden en az bir kalem içeren kayıt. "Üyelik" seçilirse üyelikle yapılan ziyaretler |
| Aktif ücretli müşteri | Seçilen müşteriler | O türü ücretli bir kullanımda almış müşteri |
| Yeni ücretli müşteri | Seçilen müşteriler | Filtreye uyan aktif müşterilerden BASE'deki ilk ücretli kullanımı döneme düşenler |
| Tekrar kullanım oranı | Pay ve payda birlikte | O türü içeren en az iki ücretli kullanım |
| Aktif müşteri başına gelir | Pay ve payda birlikte | Pay ve payda birlikte |
| Doluluk oranı | Yalnız dolu saatler; payda aynı kalır. Sonuç "kapasitenin ne kadarını bu segment kullandı" demektir | Yalnız ilgili alan türü gösterilir. "Üyelik" seçilirse üyelerin kullandığı saatler; "Kafe" seçilirse "Bu filtrede uygulanmaz" |
| İptal/no-show oranı | Pay ve payda birlikte | O türden kalem içeren rezervasyonlar; "Üyelik" seçilirse üyeliğe bağlı rezervasyonlar |

- Bir kullanımın ücretli olup olmadığına kaydın tamamına bakılarak karar verilir, sonra hizmet filtresi uygulanır.
- Bir kullanımın iadesi kalemlere tutarları oranında dağıtılır; yuvarlamadan artan kuruş en yüksek tutarlı kaleme yazılır. Böylece hizmet türlerinin toplamı her zaman net gelire eşittir.

## 4. Beş grafik

| Grafik | Tanım | Kontrol |
|---|---|---|
| Aylık net gelir | 2.1'in takvim ayına göre dağılımı. Dönem ayın bir kısmını kapsıyorsa ay "kısmi" diye işaretlenir | Ayların toplamı = net gelir kartı |
| Hizmet türüne göre kullanım ve gelir | Her tür için 2.2 ve 2.1. Üyelik yalnız gelir gösterir, çünkü üyelerin ziyaretleri zaten kendi hizmet türünde sayılır | Gelirlerin toplamı = net gelir. Kullanımların toplamı karttan büyük olabilir, çünkü bir ziyarette hem masa hem kahve olabilir |
| Alan türüne göre doluluk | 2.7 | Kartla aynı |
| Yeni ve tekrar gelen müşteri (aylık) | Yeni: ilk ücretli kullanımı o ay. Tekrar gelen: ilk ücretli kullanımı daha önceki bir ayda | İki grubun toplamı = o ayın aktif ücretli müşterisi |
| Edinim hunisi | Dönemde kaydı açılan müşteriler izlenir: ilgi/başvuru (`Customers.CreatedAt` dönemde) → ilk ziyaret (`check-in` ya da `tamamlandı`, ücretsiz dahil) → ilk ücretli kullanım → ikinci ücretli kullanım. Son üç adım dönem sonuna kadar olan kayıtlara bakar | Her adım bir öncekinden küçük ya da ona eşit |

"Tekrar gelen müşteri" (grafik 4) ile "tekrar kullanım oranı" (2.5) aynı şey değildir: ilki daha önceki bir ayda gelmiş olmayı, ikincisi aynı dönemde iki kez gelmeyi ölçer.
Hizmet filtresi huninin son üç adımını daraltır; ilk adımda henüz hizmet seçilmediği için sayı değişmez.

## 5. Diğer ekranların ölçümleri

| Ölçüm | Tanım |
|---|---|
| Açık talep | Durumu `açık` ya da `işlemde` olan destek talebi. Dönem **sonundaki** durum gösterilir: `CreatedAt` ≤ dönem sonu ve `ResolvedAt` boş ya da dönem sonundan sonra |
| Ortalama çözüm süresi | Dönemde çözülen taleplerde `ResolvedAt − CreatedAt` ortalaması, saat olarak. Çözülen talep yoksa "Hesaplanamaz" |
| Ortalama ücretli kullanım tutarı | Üyeliğe bağlı olmayan ücretli kullanımların kalem toplamı ÷ bu kullanımların sayısı. İade düşülmez. Veri kalitesi denetiminde kullanılır |

## 6. Elle kontrol örneği

Bu kayıtlar İstem 07'de otomatik teste dönüşecek. Tutarlar TL; bütün müşteriler sentetiktir.

| ID | Müşteri | Alan türü | Kalem | Başlangıç | Saat | Durum | Kanal | Üyelik | Tutar |
|---|---|---|---|---|---|---|---|---|---|
| B1 | C1 | FOCUS masası | FOCUS masa, tam gün | 2026-11-03 06:00 | 24 | tamamlandı | site | – | 200 |
| B2 | C1 | PODS kabini | PODS kabin, 5 saat × 60 | 2026-11-10 10:00 | 5 | tamamlandı | site | – | 300 |
| B3 | C2 | PODS kabini | PODS kabin, 2 saat (20 TL indirimli) | 2026-11-12 12:00 | 2 | iptal | site | – | 100 |
| B4 | C3 | MEET odası | MEET oda, 4 kişilik (50 TL indirimli) | 2026-10-15 18:00 | 1 | tamamlandı | site | – | 150 |
| B5 | C4 | PODS kabini | PODS kabin, 2 saat | 2026-11-18 18:00 | 2 | no-show | site | – | 120 |
| B6 | C5 | FOCUS masası | FOCUS masa (üyelikle 80 TL indirim) | 2026-11-20 12:00 | 6 | tamamlandı | site | M1 | 0 |

17.12.2026: Etkinlik alanı kaldırılınca örnek yeni alanlarla yeniden yazıldı; tutarlar ve KPI sonuçları değişmedi.

Üyelik **M1:** C5, öğrenci üyeliği, 19 Kasım 2026'da 1.200 TL ödendi, 19 Kasım – 18 Aralık arası geçerli.

| KPI | 1–30 Kasım | Önceki dönem (2–31 Ekim) | Değişim |
|---|---|---|---|
| Net gelir | 1.700 TL | 150 TL | +%1.033,3 |
| Tamamlanmış kullanım | 3 | 1 | +%200,0 |
| Aktif ücretli müşteri | 2 | 1 | +%100,0 |
| Yeni ücretli müşteri | 2 | 1 | +%100,0 |
| Tekrar kullanım oranı | %50,0 | %0,0 | +50,0 puan |
| Aktif müşteri başına gelir | 850 TL | 150 TL | +%466,7 |
| İptal/no-show oranı | %40,0 | %0,0 | +40,0 puan |

**Filtre örneği:** Kasım ve hizmet türü "Görüşme kabini" seçilirse net gelir 300 TL, tamamlanmış kullanım 1, aktif müşteri 1, yeni müşteri 1, tekrar kullanım %0,0, iptal/no-show %66,7 (B3 ve B5, üç rezervasyonda iki) olur.

**İade örnekleri:**
- B2 için 5 Aralık'ta 50 TL iade yapılırsa Kasım 1.700 TL kalır, Aralık'a −50 TL yazılır.
- B3 için ön ödeme alınmış ve iade edilmiş olsa da net gelir değişmez, çünkü B3 gelire hiç girmemiştir.

**Sıfır payda örneği:** Ağustos 2026'da kayıt yoktur. Net gelir 0 TL, tamamlanmış kullanım 0; tekrar kullanım, müşteri başına gelir ve iptal/no-show "Hesaplanamaz" yazar.

## 7. Veri modelinde giderilen eksikler

Formüller yazılırken taslak modelde üç eksik görüldü; üçü de İstem 04-R1'de giderildi:

1. Üyelik iadesi için `Memberships.RefundAmount` ve `RefundedAt` eklendi.
2. Aynı atölyenin biletleri alanı bir kez tutar; bilet kayıtlarında `UnitsReserved` 0'dır. (17.12.2026: etkinlik alanı kaldırıldı, bu kural artık kullanılmıyor.)
3. `Services.SpaceID` ile `Bookings.SpaceID` aynı olmalıdır; hizmet filtresi ile doluluk aynı sonucu verir.

## 8. Genel Bakış'a eklenen iki kart (20.12.2026)

"Yeni müşteri" kartı 22.12.2026'da kaldırıldı, tanımı kayıt olarak duruyor.

| Kart | Tanım | Tarih |
|---|---|---|
| Yeni müşteri | İlk alan kullanımı (check-in ya da tamamlandı) seçili döneme düşen benzersiz müşteri. İlk ziyaret bütün geçmişte aranır. 2.4'ten farkı: ücretli olma şartı yoktur, yalnız kafe alışverişi sayılmaz | `Bookings.StartAt`, seçili dönem |
| Bugünkü rezervasyon | Bugün başlayan, iptal edilmemiş alan rezervasyonu. Altında bu haftanın (pazartesi–pazar) sayısı ve çözülmemiş site mesajı yazar | Takvimdeki bugün; dönem seçiminden etkilenmez |
