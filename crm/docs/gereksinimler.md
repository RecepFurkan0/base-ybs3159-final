# BASE CRM · Modül gereksinimleri

Sürüm: 15.12.2026, İstem 02. KPI formülleri [kpi-sozlugu.md](../../docs/kpi-tanimlari.md) dosyasındadır, burada tekrar edilmez.

Her maddede bir kullanıcı hikâyesi ve nasıl doğrulanacağı (kabul ölçütü) vardır. **Adım**, özelliğin hangi istemde yapılacağını gösterir. 00–07 bu haftanın, 08–16 sonraki haftaların istemleridir.

## Kullanıcılar

| Rol | Panelden beklediği |
|---|---|
| Yönetici | Gelir, doluluk ve müşteri gidişini bir bakışta görmek |
| Pazarlama sorumlusu | Hangi kanalın ve kampanyanın müşteri getirdiğini bilmek |
| Müşteri hizmetleri çalışanı | Rezervasyonları ve destek taleplerini takip etmek |

Bu hafta rol ve giriş yoktur: uygulama yalnız yerelde ve sentetik veriyle çalışır. Final projesinde yönetici girişi zorunludur; giriş, veritabanı bağlanırken eklenir.

## Bütün ekranlar için

- Veri yokken, yüklenirken ve hata olduğunda ekranda açıklayan bir mesaj görünür.
- Sonuç vermeyen filtre "kayıt bulunamadı" der ve filtreleri temizleme yolu sunar.
- 320 px genişlikte sayfa yana kaymaz; geniş tablolar kendi içinde kayar.
- Her işlem klavyeyle yapılabilir. Durum yalnız renkle anlatılmaz.
- Sentetik kayıtlar ayırt edilebilir. Gerçek kişi bilgisi, ödeme ve mesaj gönderimi yoktur.

## 1. Genel Bakış

| No | Hikâye | Kabul ölçütü | Adım |
|---|---|---|---|
| GB-1 | (22.12.2026: kart sayısı dörde indi) Yönetici olarak temel KPI'ları önceki dönemle birlikte görmek istiyorum ki işin iyiye mi kötüye mi gittiğini anlayayım. | Sözlükteki elle kontrol örneği panelde aynı sonucu verir. | 07 |
| GB-2 | Yönetici olarak tarih, segment ve hizmet türüne göre süzmek istiyorum ki tek bir müşteri grubuna odaklanayım. | Filtre değişince kartlar ve grafikler birlikte güncellenir. Aylık gelirlerin toplamı net gelir kartına eşittir. | 07 |
| GB-3 | Yönetici olarak bir sayının nasıl hesaplandığını görmek istiyorum ki ona güveneyim. | Her karttan formül ve kaynak açılır. Payda sıfırsa "Hesaplanamaz" yazar. | 07 |

## 2. Müşteriler

| No | Hikâye | Kabul ölçütü | Adım |
|---|---|---|---|
| MU-1 | Çalışan olarak müşteriyi ada ya da numaraya göre aramak, tipe ve duruma göre süzmek istiyorum ki kaydı hızlı bulayım. | Arama büyük/küçük harf ve Türkçe karakter ayırmaz. Arama ile filtre birlikte çalışır, sonuç sayısı görünür. | 08 |
| MU-2 | Çalışan olarak müşteri eklemek, düzenlemek ve arşivlemek istiyorum ki liste güncel kalsın. | Zorunlu alan boşsa kayıt yapılmaz ve hata alanın yanında yazar. Arşivlenen müşterinin geçmişi silinmez. | 08 |
| MU-3 | Çalışan olarak bir müşterinin kullanım, üyelik, destek, kampanya ve izin geçmişini tek ekranda görmek istiyorum ki konuşmaya hazırlıklı gireyim. | Profildeki kullanım sayısı ve net harcama, o müşterinin kayıtlarından elle hesaplanan değere eşittir. | 09 |
| MU-4 | Çalışan olarak müşteriye not eklemek istiyorum ki bilgi bende kalmasın. | Not tarihiyle görünür ve sayfa yenilenince kaybolmaz. | 09, 15 |

## 3. Rezervasyonlar

| No | Hikâye | Kabul ölçütü | Adım |
|---|---|---|---|
| RZ-1 | Çalışan olarak günün ve haftanın rezervasyonlarını alan ve duruma göre görmek istiyorum ki gelecekleri bileyim. | Liste tarih, alan türü ve durumla süzülür; kapıdan ziyaretler ayırt edilir. | 10 |
| RZ-2 | Çalışan olarak rezervasyonun durumunu değiştirmek istiyorum ki panel gerçeği göstersin. | Yalnız aşağıdaki geçişlere izin verilir. Değişiklik ilgili KPI'lara yansır. | 10 |
| RZ-3 | Çalışan olarak yeni rezervasyon girmek istiyorum ki telefonla gelen istek kaybolmasın. | Bitiş başlangıçtan sonra olmalıdır. Alan o saatte doluysa kayıt yapılmaz ve nedeni yazar. | 10 |
| RZ-4 | Yönetici olarak eski kayıtların o günkü fiyatla kalmasını istiyorum ki zam geçmiş geliri değiştirmesin. | Hizmet fiyatı değişince eski kullanımların tutarı aynı kalır. | 10 |

**Durum geçişleri:**

| Şu an | Geçebileceği durumlar |
|---|---|
| beklemede | onaylandı, iptal |
| onaylandı | check-in, iptal, no-show |
| check-in | tamamlandı |
| tamamlandı, iptal, no-show | değişmez (son durum) |

## 4. Pazarlama

| No | Hikâye | Kabul ölçütü | Adım |
|---|---|---|---|
| PZ-1 | Pazarlama sorumlusu olarak bir kampanyanın kaç kişiye ulaştığını ve kaçının geldiğini görmek istiyorum ki bütçeyi doğru yere ayırayım. | Görüntüleyen, tıklayan, başvuran ve dönüşen müşteriler ayrı ve benzersiz sayılır. Aynı kişinin üç tıklaması bir kişidir. | 12 |
| PZ-2 | Pazarlama sorumlusu olarak edinim kanallarını kıyaslamak istiyorum ki ücretli müşteri getiren kanalı bulayım. | Her kanal için kayıtlı müşteri ve ücretli müşteri sayısı yan yana görünür. | 12 |
| PZ-3 | Pazarlama sorumlusu olarak kampanya ya da etkinlik duyurusunu bir segmente bağlamak istiyorum ki doğru kişilere ulaşayım. | İletişim izni olmayan müşteri hedef listesine girmez; kaç kişinin bu yüzden çıkarıldığı yazar. Mesaj gönderilmez. | 12 |

## 5. Destek

| No | Hikâye | Kabul ölçütü | Adım |
|---|---|---|---|
| DS-1 | Çalışan olarak açık talepleri önceliğe göre görmek istiyorum ki acil olandan başlayayım. | Liste kategori (gürültü, internet, rezervasyon, temizlik, diğer), öncelik ve durumla süzülür. | 11 |
| DS-2 | Çalışan olarak talebe sorumlu atamak ve durumunu değiştirmek istiyorum ki sahipsiz iş kalmasın. | Sorumlusuz talepler belirgindir. Talep çözülünce çözüm zamanı yazılır ve açılıştan önce olamaz. | 11 |
| DS-3 | Yönetici olarak açık talep sayısını ve ortalama çözüm süresini görmek istiyorum ki sorunun büyüdüğünü erken fark edeyim. | Değerler sözlüğün 5. bölümündeki tanımla aynıdır. | 11 |

## 6. Analitik

| No | Hikâye | Kabul ölçütü | Adım |
|---|---|---|---|
| AN-1 | Yönetici olarak müşterileri davranışlarına göre gruplanmış görmek istiyorum ki kaybetmek üzere olduklarımı tanıyayım. | Segment kayıtlardan hesaplanır, elle atanmaz. Her müşteri tek bir segmenttedir. | 13 |
| AN-2 | Yönetici olarak her ay kazandığım müşterilerin sonraki aylarda dönüp dönmediğini görmek istiyorum ki tekrar gelişi izleyeyim. | Henüz yaşanmamış aylar 0 değil boş görünür. | 14 |
| AN-3 | Yönetici olarak kanal, hizmet ve alan performansını kıyaslamak istiyorum ki neyi büyüteceğime karar vereyim. | Hizmet gelirlerinin toplamı Genel Bakış'taki net gelire eşittir. | 14 |

## Bu haftanın kapsamı dışında

Giriş ve yetki, veritabanı, siteden rezervasyon alma, "Bize Ulaşın" formu, KVKK onayı ve canlı yayın. Hepsi final projesi için gereklidir ve 07. adımdan sonra ele alınır.
