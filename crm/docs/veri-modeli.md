# BASE CRM · İlişkisel veri modeli

Sürüm: 15.12.2026, İstem 04-R1. Tipler `src/domain/tipler.ts`, kurallar `src/domain/kurallar.ts`, alan ve hizmet listesi `src/data/katalog.ts` dosyasındadır. KPI formülleri için [kpi-sozlugu.md](../../docs/kpi-tanimlari.md).

## 1. Ortak kurallar

- **Anahtar:** Her satırın benzersiz bir kimliği vardır (birincil anahtar, PK). Başka tabloya bağlanan alan yabancı anahtardır (FK).
- **Para:** kuruş cinsinden tamsayı. 120 TL = `12000`.
- **An:** saat dilimiyle ISO 8601, `2026-11-03T06:00:00+03:00`. **Gün:** `2026-11-03`; gün aralıklarında iki uç da dahildir.
- KPI sonuçları, toplam tutar ve segment tabloda saklanmaz; kayıtlardan hesaplanır.
- "Boş olabilir" yazmayan her alan zorunludur.

## 2. ER diyagramı

Bütün tabloların tek görseli: [er-diagram.png](er-diagram.png). Aşağıdaki ve 7. bölümdeki Mermaid kaynağından üretildi.

```mermaid
erDiagram
    Customers ||--o{ Bookings : "yapar"
    Customers ||--o{ Memberships : "satin alir"
    Customers ||--o{ Interactions : "gorusur"
    Customers ||--o{ Tickets : "acar"
    Customers ||--o{ CampaignEvents : "tepki verir"
    Customers ||--o{ Consents : "izin verir"
    Spaces |o--o{ Bookings : "ayrilir"
    Spaces |o--o{ Services : "kullanilir"
    Memberships |o--o{ Bookings : "karsilar"
    Memberships |o--o| Memberships : "yenilenir"
    Bookings ||--|{ BookingItems : "icerir"
    Services ||--o{ BookingItems : "satilir"
    Services ||--o| MenuItems : "menude"
    BookingItems ||--o| ItemMilks : "sutu"
    Services ||--o{ Memberships : "turunu belirler"
    Bookings |o--o{ Tickets : "konu olur"
    Bookings |o--o{ CampaignEvents : "donusumdur"
    Campaigns ||--o{ CampaignEvents : "uretir"

    Customers {
        string CustomerID PK
        string DisplayName
        string CustomerType
        string AcquisitionChannel
        datetime CreatedAt
        string Status
        boolean IsSynthetic
    }
    Spaces {
        string SpaceID PK
        string SpaceName
        string SpaceType
        int SellableUnits
        int MaxPeople
        boolean Active
    }
    Services {
        string ServiceID PK
        string ServiceName
        string ServiceType
        string SpaceID FK
        string Unit
        int CurrentPrice
        boolean Active
    }
    Bookings {
        string BookingID PK
        string CustomerID FK
        string SpaceID FK
        string MembershipID FK
        string Channel
        datetime CreatedAt
        datetime StartAt
        datetime EndAt
        int UnitsReserved
        string Status
        datetime CancelledAt
        int RefundAmount
        datetime RefundedAt
    }
    BookingItems {
        string BookingItemID PK
        string BookingID FK
        string ServiceID FK
        int Quantity
        int UnitPriceAtSale
        int DiscountAmount
    }
    Memberships {
        string MembershipID PK
        string CustomerID FK
        string ServiceID FK
        date StartAt
        date EndAt
        datetime PaidAt
        int PricePaid
        string Status
        string RenewedFromID FK
        datetime CancelledAt
        int RefundAmount
        datetime RefundedAt
    }
    Interactions {
        string InteractionID PK
        string CustomerID FK
        datetime InteractionDate
        string Channel
        string InteractionType
        string Notes
    }
    Tickets {
        string TicketID PK
        string CustomerID FK
        string BookingID FK
        string Category
        string Priority
        string Status
        string AssignedTo
        datetime CreatedAt
        datetime ResolvedAt
    }
    Campaigns {
        string CampaignID PK
        string CampaignName
        string Channel
        string TargetSegment
        date StartDate
        date EndDate
        int Budget
    }
    CampaignEvents {
        string EventID PK
        string CampaignID FK
        string CustomerID FK
        string EventType
        datetime EventDate
        string BookingID FK
    }
    Consents {
        string ConsentID PK
        string CustomerID FK
        string Channel
        string PermissionStatus
        datetime UpdatedAt
    }
```

Okuma: `||--o{` "bire çok" demektir; bir müşterinin sıfır ya da daha çok rezervasyonu olur. `|o` ucun boş olabildiğini, `|{` en az bir kayıt gerektiğini gösterir.

## 3. Tablolar

### Customers
**Bir satır:** BASE'le ilgilenen ya da gelen bir kişi ya da grup.
- `CustomerType`: öğrenci, freelancer, topluluk, ekip. Segment filtresi bu alanı kullanır.
- `AcquisitionChannel`: instagram, kampüs, tavsiye, site, topluluk (öğrenci toplulukları), kapıdan
- `Status`: aktif, arşiv. "Pasifleşen müşteri" bir durum değildir, davranıştan hesaplanır.
- `IsSynthetic`: sentetik kayıt `true`. Sentetik ad "Müşteri 0001" biçimindedir.
- E-posta ve telefon bu sürümde yoktur. Siteden gerçek kayıt alınırken, izin kaydıyla birlikte eklenecek.

### Spaces
**Bir satır:** birlikte satılan, aynı özellikte alanlar. Alan türleri ara projedeki (YBS3159 strateji raporu ve lansman sunumu) konseptten gelir: FOCUS sessiz çalışma, PODS bireysel görüşme kabini, MEET 2, 4, 8 ve 12 kişilik toplantı odaları, REFRESH kahve barı. REFRESH rezervasyonla satılmaz, kafe hizmetleri alansızdır. Ara projede etkinlik alanı yoktur; 17.12.2026'da kaldırıldı. Oda sayıları Furkan'ın kararıdır (17.12.2026).

| SpaceID | SpaceName | SpaceType | SellableUnits | MaxPeople (birim başına) |
|---|---|---|---|---|
| SP1 | PODS görüşme kabinleri | görüşme kabini | 8 | 1 |
| SP2 | FOCUS sessiz çalışma alanı | sessiz çalışma masası | 100 | 1 |
| SP3 | MEET odaları, 4 kişilik | toplantı odası | 8 | 4 |
| SP4 | MEET odaları, 8 kişilik | toplantı odası | 4 | 8 |
| SP5 | MEET odaları, 2 kişilik | toplantı odası | 4 | 2 |
| SP6 | MEET odası, 12 kişilik | toplantı odası | 1 | 12 |

MEET odaları dört satıra ayrıldı, çünkü boyutların fiyatı farklıdır ve biri ötekinin yerine satılamaz. Doluluk yine alan türüne göre toplanır. SP1–SP4 kodları eski katalogla aynı kaldı; SP5 eskiden etkinlik alanıydı, şimdi 2 kişilik odadır.

### Services
**Bir satır:** satılan bir hizmet ve bugünkü fiyatı. 46 hizmet `katalog.ts` dosyasındadır (35'i kafe menüsü); SV09 (eski etkinlik alanı kiralaması) boş bırakıldı.
- `ServiceType`: sessiz çalışma, görüşme kabini, toplantı odası, kafe, üyelik
- `SpaceID`: hizmetin kullandığı alan. Boş olabilir (kafe ve üyelik).
- `Unit`: dilim (6 saat), tam gün (24 saat), saat, adet, ay. PODS kabini ve MEET odaları saatle, FOCUS masası dilimle ya da tam gün satılır.

### Bookings
**Bir satır:** bir müşterinin bir rezervasyonu ya da kapıdan gelen bir ziyareti.
- `SpaceID` ve `EndAt`: yalnız kapıdan kafe alışverişinde boş olur.
- `MembershipID`: boş olabilir; dolu ise ziyareti üyelik karşılar.
- `Channel`: site, telefon, kapıdan
- `Status`: beklemede, onaylandı, check-in, tamamlandı, iptal, no-show. Geçişler [gereksinimler.md](gereksinimler.md) bölüm 3'tedir.
- `CancelledAt`: yalnız iptalde dolu. `RefundAmount` iade yoksa 0, `RefundedAt` boş.

### MenuItems
**Bir satır:** kafe menüsündeki bir ürün. Adı ve fiyatı `Services` tablosundadır; burada menü bölümü (`Category`), yaklaşık kalorisi (`Calories`), süt seçilip seçilmediği (`MilkChoice`) ve alerjenleri (`Allergens`) durur. Ürünler, fiyatlar ve kaloriler sitedeki Kafe Menüsü ile aynıdır; `backend/testler/akis.test.js` ikisini karşılaştırır.

Ekstralar (krema, şurup, ek shot gibi) ayrı hizmettir ve `BookingItems` içinde kendi satırıyla satılır.

### CampaignEmails
**Bir satır:** CRM'den bir kişiye gönderilen kampanya e-postası (`campaign_emails`). Bir kampanya bir kişiye bir kez gider. Yalnız e-posta izni olan, arşivde olmayan gerçek müşteriler alır. E-postadaki "Listeden çık" bağlantısı onaylanınca `Consents` kaydı "izinsiz" olur; veritabanında bağlantının kodu değil özeti durur.

### ItemMilks
**Bir satır:** satılan sütlü bir içecekte seçilen süt. Yalnız `MilkChoice` açık ürünlerin kalemlerinde bulunur.

### BookingItems
**Bir satır:** bir rezervasyondaki bir hizmet kalemi.
- Tutar = `Quantity × UnitPriceAtSale − DiscountAmount`
- `UnitPriceAtSale` satış anındaki fiyattır; `Services.CurrentPrice` değişince değişmez. Satış anı, alan hizmetinde rezervasyonun kaydedildiği an (`Bookings.CreatedAt`), kafe ürününde ziyaret günüdür.
- `DiscountAmount` satırın toplam indirimidir. Üyelikle karşılanan satırda tutarın tamamıdır.

### Memberships
**Bir satır:** ödenmiş bir üyelik dönemi. Yenileme yeni satırdır; `RenewedFromID` önceki dönemi gösterir (ilk dönemde boş).
- `Status`: aktif, sona erdi, iptal
- `CancelledAt` yalnız iptalde dolu. `RefundAmount` iade yoksa 0, `RefundedAt` boş.
- Varsayım: üç üyelik de FOCUS masasının yalnız 6 saatlik dilimlerini karşılar. Tam gün kullanım, PODS kabini, MEET odası ve kafe ayrıca ödenir.

### Interactions
**Bir satır:** müşteriyle bir görüşme ya da çalışanın yazdığı not.
- `Channel`: yüz yüze, telefon, e-posta, instagram. `InteractionType`: soru, geri bildirim, bilgilendirme, not

### Tickets
**Bir satır:** bir destek talebi.
- `BookingID`: boş olabilir; talep bir ziyaretle ilgiliyse dolu
- `Category`: gürültü, internet, rezervasyon, temizlik, diğer. `Priority`: düşük, orta, yüksek
- `Status`: açık, işlemde, çözüldü, kapandı. `ResolvedAt` yalnız son ikisinde dolu.
- `AssignedTo`: boş olabilir; "Çalışan 1" biçiminde. Çalışan tablosu giriş ve yetkiyle birlikte eklenecek.

### Campaigns
**Bir satır:** bir kampanya duyurusu.
- `Channel`: e-posta, sms, instagram. `TargetSegment`: bir müşteri tipi ya da davranış (RFM) segmenti; boş ise herkes. Davranış segmenti zamanla değiştiği için veri denetimi yalnız müşteri tipini olaylarla karşılaştırır.
- Panelden oluşturulan kampanyanın kimliği `KC` ile başlar; `npm run yenile` bunları silmez.

### CampaignEvents
**Bir satır:** bir müşterinin bir kampanyaya verdiği tek bir tepki.
- `EventType`: görüntüleme, tıklama, başvuru, dönüşüm
- `BookingID`: yalnız dönüşümde dolu. Dönüşüm, kampanyanın getirdiği gerçek bir rezervasyondur ve böylece kayıttan doğrulanır.

### Consents
**Bir satır:** bir müşterinin bir iletişim kanalı için son izin durumu (izinli, izinsiz). Müşteri ve kanal çifti benzersizdir; izin kaydı yoksa müşteri izinsiz sayılır.

## 4. Örnek kayıt

Üyelikle gelen bir öğrenci (sözlükteki C5):

| Tablo | Kayıt |
|---|---|
| Customers | `C5`, Müşteri 0005, öğrenci, site, 15.11.2026 10:00, aktif, sentetik |
| Memberships | `M1`, C5, SV16 Öğrenci üyeliği, 19.11–18.12.2026, ödeme 19.11.2026 14:00, 120000 kuruş |
| Bookings | `B6`, C5, SP2 FOCUS sessiz çalışma alanı, M1, 20.11.2026 12:00–18:00, 1 birim, tamamlandı |
| BookingItems | `BI6`, B6, SV04 FOCUS masa, miktar 1, fiyat 8000, indirim 8000, tutar 0 |

Bütün tabloları kapsayan örnek `testler/ornek.ts` dosyasındadır.

## 5. Tutarlılık kuralları

Bu kurallar `tutarlilikSorunlari` fonksiyonuyla denetlenir (`npm test`).

**Alan ve kapasite**
1. Bir alanda aynı anda tutulan birimlerin toplamı `SellableUnits` değerini aşamaz. İptal dışındaki her durum yer tutar; onay bekleyen de tutar ki aynı yer iki kez verilmesin. (Doluluk KPI'ı ise onay bekleyeni saymaz.)
2. (Kaldırıldı, 17.12.2026: etkinlik alanı ve atölye bileti artık yok.)
3. Alanlı rezervasyonda tam bir alan hizmeti bulunur ve `Services.SpaceID` ile `Bookings.SpaceID` aynıdır. Yanına istenen kadar kafe kalemi eklenebilir.
4. Süre birimle uyuşur:

| Unit | Süre | Quantity | UnitsReserved |
|---|---|---|---|
| dilim | 6 saat | birim sayısı | Quantity |
| tam gün | 24 saat | birim sayısı | Quantity |
| saat | Quantity saat | saat sayısı | 1 |

**Olay sırası**

5. Müşteri kaydı ≤ rezervasyon kaydı ≤ iptal ≤ başlangıç < bitiş.
6. Üyelikte ödeme ≤ başlangıç ≤ bitiş. Yenilenen dönem, önceki bittikten sonra başlar.
7. Talepte açılış ≤ çözüm. İade, ait olduğu işlemden önce olamaz.

**Para**

8. Miktar 0'dan büyük, fiyat ve indirim en az 0, kalem tutarı negatif değil. İade ödenenden büyük değil.
9. Üyelik satışı yalnız `Memberships` tablosuna yazılır; `BookingItems` içinde üyelik hizmeti olmaz. Aynı gelir iki kez sayılmaz.

**Üyelik**

10. `MembershipID` dolu ise üyelik aynı müşteriye aittir, ziyaret günü üyelik süresindedir ve üyelik o ana kadar iptal edilmemiştir. Alan kalemi 6 saatlik dilimdir, tam gün olamaz.

**Diğer**

11. Kapıdan ziyaret yalnız check-in ya da tamamlandı olabilir; iptal ya da no-show olamaz.
12. Kampanya olayı kampanya tarihleri içindedir, müşteri hedef gruptadır ve o kanal için önceden izin vermiştir.
13. Durum ile tarih alanı uyuşur: iptal ise `CancelledAt`, çözüldü ya da kapandı ise `ResolvedAt` doludur.

Benzersiz kimlik, alan türü ve geçerli durum değeri denetimleri İstem 06'daki veri kalitesi denetiminde yapılır.

## 6. KPI'lar hangi alanlardan hesaplanır?

| KPI | Alanlar |
|---|---|
| Net gelir | `Bookings.Status`, `Bookings.StartAt`, `Bookings.RefundAmount`, `Bookings.RefundedAt`, `BookingItems.Quantity`, `BookingItems.UnitPriceAtSale`, `BookingItems.DiscountAmount`, `Memberships.PricePaid`, `Memberships.PaidAt`, `Memberships.RefundAmount`, `Memberships.RefundedAt` |
| Tamamlanmış kullanım | `Bookings.BookingID`, `Bookings.Status`, `Bookings.Channel`, `Bookings.StartAt`, `Bookings.MembershipID`; ücretli kontrolü için kalem tutarı |
| Aktif, yeni ücretli müşteri; tekrar kullanım | `Bookings.CustomerID`, `Bookings.StartAt`, `Bookings.Status`, `Bookings.MembershipID`; kalem tutarı |
| Aktif müşteri başına gelir | Net gelir ve aktif ücretli müşteri |
| Doluluk oranı | `Bookings.SpaceID`, `Bookings.StartAt`, `Bookings.EndAt`, `Bookings.UnitsReserved`, `Bookings.Status`, `Spaces.SpaceType`, `Spaces.SellableUnits` |
| İptal/no-show oranı | `Bookings.Status`, `Bookings.Channel`, `Bookings.StartAt` |
| Filtreler | `Customers.CustomerType`, `Services.ServiceType` |
| Edinim hunisi | `Customers.CreatedAt` ve yukarıdaki kullanım alanları |
| Açık talep, çözüm süresi | `Tickets.CreatedAt`, `Tickets.ResolvedAt` |

## 7. Siteden gelen kayıtlar (İstem 17)

Bu tablolar yalnız veritabanındadır. `RewardRedemptions` örnek ikramlarla dolar; ötekiler sentetik veride boştur. SQL şeması: `database/schema.sql`.

```mermaid
erDiagram
    Customers ||--o| Contacts : "iletisim bilgisi"
    Customers |o--o{ Messages : "yazar"
    Customers ||--o{ RewardRedemptions : "icecek alir"
    Bookings ||--o| SiteBookings : "siteden gelir"
    Services ||--o{ RewardRedemptions : "verilen icecek"

    Contacts {
        string CustomerID PK
        string Email
        string Phone
        datetime PrivacyNoticeAt
    }
    SiteBookings {
        string BookingID PK
        string Code
        int PartySize
    }
    Messages {
        string MessageID PK
        string CustomerID FK
        string FullName
        string Email
        string Subject
        string Body
        string Status
        string AssignedTo
        string MailStatus
        datetime PrivacyNoticeAt
        datetime CreatedAt
        datetime ResolvedAt
    }
    RewardRedemptions {
        string RedemptionID PK
        string CustomerID FK
        string ServiceID FK
        datetime RedeemedAt
    }
    Messages ||--o{ MessageReplies : "cevaplanir"
    Campaigns ||--o{ CampaignEmails : "gonderilir"
    Customers ||--o{ CampaignEmails : "alir"

    MenuItems {
        string ServiceID PK, FK
        string Category
        int Calories
        boolean MilkChoice
        string Allergens
    }
    ItemMilks {
        string BookingItemID PK, FK
        string Milk
    }
    MessageReplies {
        string ReplyID PK
        string MessageID FK
        string Body
        string SentBy
        string MailStatus
        datetime CreatedAt
    }
    CampaignEmails {
        string EmailID PK
        string CampaignID FK
        string CustomerID FK
        string Subject
        string Body
        string SentBy
        string MailStatus
        datetime CreatedAt
        string UnsubscribeHash
    }
```

- Siteden gelen müşteri `IsSynthetic = false` ve `S` ile başlayan numara alır. Aynı e-posta ikinci müşteri açmaz.
- Yıldız bir tabloda tutulmaz: durumu check-in ya da tamamlandı olan rezervasyonların SV06 ve SV07 saatlerinin toplamıdır. Hak = ⌊yıldız / 5⌋ − verilen içecek.
- `request_log` tablosu form ve giriş denemelerini sınırlar; IP adresinin kendisini değil, anahtarlı özetini tutar.

## 8. Sentetik akış (22.12.2026)

`sentetik_akis`, henüz yaşanmamış sentetik olayların sırasıdır: `Sira` (birincil anahtar), `Zaman`, `Tablo`, `Kimlik`, `Onceki` (olaydan önceki durum), `Satir` (yazılacak kayıt). Üretici 1 Ocak 2026 – 31 Ocak 2027 verisini sabit seed ile bir kez üretir; `src/data/akis.ts` bunu kurulum anında ikiye böler. O ana kadar olanlar tablolara, kalanlar bu sıraya yazılır.

CRM her veri istediğinde sunucu (`backend/lib/akis.js`) vakti gelen olayları işler. Kaydın durumu elle değiştirilmişse olay atlanır; siteden alınmış gerçek bir rezervasyonla aynı yeri isteyen sentetik kayıt yazılmaz. Tablo CRM verisine ve KPI'lara girmez.
