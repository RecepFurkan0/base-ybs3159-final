# BASE CRM · Veri kalitesi denetimi

Sürüm: 15.12.2026, İstem 06, iki tur. Denetim, veriyi üreten oturumdan ayrı bir oturumda yapıldı. İlk turda veri, `uretici.ts` ve `kurallar.ts` değiştirilmedi; düzeltme Furkan'ın onayından sonra yapıldı.

| Tur | PASS | FAIL | NOT RUN | Not |
|---|---|---|---|---|
| 1 (15.12.2026) | 17 | 1 | 0 | Fiyat kuralı 14 kayıtta tutmuyor |
| 2 (15.12.2026) | 18 | 0 | 0 | Fiyat düzeltildi (D1), bkz. bölüm 8 |
| 3 (22.12.2026) | 18 | 0 | 0 | 13 aylık yeni veri, bkz. bölüm 9 |

Bölüm 2–3 ilk turu anlatır ve değiştirilmemiştir.

Bütün kayıtlar sentetiktir. PASS, verinin yazılı kurallara uyduğunu gösterir; BASE'in gerçek müşterisi ya da geliri hakkında bilgi vermez.

## 1. Nasıl denetlendi?

- Kontroller `src/domain/denetim.ts` dosyasındadır. Beklenen değerler [istem-kitapcigi.md](../../docs/istem-kitapcigi.md), [veri-modeli.md](veri-modeli.md), [kpi-sozlugu.md](../../docs/kpi-tanimlari.md) ve [veri-profili.md](veri-profili.md) belgelerinden yeniden yazıldı. Üreticinin kodundaki listeler ve `kurallar.ts` kullanılmadı.
- **PASS:** kurala uymayan kayıt yok. **FAIL:** en az bir kayıt uymuyor. **NOT RUN:** bakılacak kayıt yok ya da kontrol çalışamadı; geçti sayılmaz.
- Yazılı kuralı açıkça bozmayan ama dikkat isteyen bulgular "gözlem" olarak ayrıca yazılır, sonucu değiştirmez.
- Çalıştırma: `npm run denetim` (tablo ve sorunlu kayıtlar), `npm test` (bozma denemeleri), `npm run dev` ile menüde "Veri Kalitesi (geliştirme)".

## 2. Sonuç tablosu (ilk tur)

| No | Kontrol | Sonuç | Görülen | Beklenen kural | Sorunlu örnek |
|---|---|---|---|---|---|
| 1 | Müşteri sayısı | **PASS** | 800 müşteri | Tam 800 müşteri | – |
| 2 | Kullanım ve rezervasyon hacmi | **PASS** | 5.991 kullanım; 400 etkileşim, 150 talep, 6 kampanya | Yaklaşık 6.000: 5.400–6.600 (±%10). Yanında tam 400 etkileşim, 150 destek talebi, 6 kampanya | – |
| 3 | Üyelik hacmi | **PASS** | 249 üyelik dönemi | Yaklaşık 250 üyelik dönemi: 225–275 (±%10) | – |
| 4 | Birincil anahtar benzersizliği | **PASS** | 20.885 kayıtta 0 tekrar | 11 tabloda kimlik tekrarı yok; müşteri ve kanal çifti başına tek izin; bir üyelik en çok bir kez yenilenir | – |
| 5 | Zorunlu alanlar | **PASS** | 167.615 alanda 0 sorun | Boş olabilir denmeyen alan dolu; koşullu alanlar durumla uyumlu (iptal tarihi yalnız iptalde, çözüm tarihi yalnız çözülende); her rezervasyonda en az bir kalem | – |
| 6 | Yabancı anahtar bütünlüğü | **PASS** | 38.508 bağlantıda 0 sorun | Her bağlantı var olan bir kayda gider ve aynı müşteriye aittir; satılan alan hizmeti ile ayrılan alan aynıdır | – |
| 7 | Alan türleri | **PASS** | 167.615 değerde 0 tür hatası | Para ve adet tamsayı, an +03:00 saat dilimli ISO 8601, gün YYYY-AA-GG, evet/hayır alanları mantıksal; modelde olmayan sütun yok | – |
| 8 | Geçerli durum değerleri | **PASS** | 21.633 değerde 0 geçersiz | Durum, tür ve kanal değerleri veri modelindeki listelerden; kapıdan ziyaret yalnız check-in ya da tamamlandı; üyelik durumu bitiş tarihiyle uyumlu | – |
| 9 | Tarih aralığı | **PASS** | 23.540 tarih; olaylar 2026-01-01 10:43 – 2026-11-30 12:00 | Planlar 1 Ocak – 30 Kasım 2026 içinde, olaylar en geç 30 Kasım 12.00'de; kampanya olayı kampanya tarihleri içinde. Üyelik bitişi ileri tarihli olabilir | – |
| 10 | Olay sırası | **PASS** | 29.262 sıra karşılaştırmasında 0 sorun | Müşteri kaydı ≤ rezervasyon kaydı ≤ iptal ≤ başlangıç < bitiş; ödeme günü ≤ üyelik başlangıcı ≤ bitiş; açılış ≤ çözüm; iade işlemden sonra; yaşanmamış ziyaret tamamlanmış görünmez | – |
| 11 | Miktar ve fiyat aralığı | **FAIL** | 9.967 kalem ve 249 üyelikte 14 sorun | Miktar en az 1, fiyat ve indirim en az 0; süre ve ayrılan birim hizmet birimiyle uyumlu; fiyat satış anındaki fiyat: 1 Temmuz'dan önceki satış kataloğun %85–95'i, sonrası katalog fiyatı (alanda satış anı rezervasyon kaydıdır, kafede ziyaret günü de kabul edilir); tanışma ziyareti kişi başı bir kez | BI04267: B02582 satışı 2026-06-28, ziyaret 2026-07-01: Ortak masa 80 TL, beklenen 68 TL – 76 TL |
| 12 | Kalem aritmetiği ve iade | **PASS** | 9.967 kalem ve 131 iadede 0 sorun | Miktar × fiyat − indirim negatif değil; iade 0 ile ödenen arasında; üyelik satışı rezervasyon kalemlerinde yok | – |
| 13 | Ortalama ücretli kullanım tutarı | **PASS** | 249,3 TL (4.057 ücretli kullanım) | 150–300 TL; üyeliğe bağlı ziyaretler hariç, iade düşülmeden | – |
| 14 | İptal ve no-show oranı | **PASS** | İptal %6,8, no-show %5,1 (4.043 rezervasyon) | İptal %5–8, no-show %4–7; kapıdan ziyaretler paydaya girmez | – |
| 15 | Davranış çeşitliliği ve aylık hacim | **PASS** | hiç gelmeyen 124, tek seferlik 204, ara sıra 160, düzenli 155, üye 108, pasifleşen 49; ayda 111–1.183 kullanım; gece %4,5 | Altı davranış grubunun her biri müşterilerin en az %3'ü; 11 ayın her birinde yeni kayıt var ve kullanımın %1–25'i; öğrenci kullanımı temmuz–ağustosta düşük, sınavda yüksek; gece en az kullanılan dilim | – |
| 16 | Sentetik kimlik ve iletişim alanları | **PASS** | 800 müşteri ve 899 kampanya olayında 0 sorun | Her müşteri IsSynthetic ve "Müşteri 0001" biçiminde; e-posta, telefon, bağlantı ya da kimlik numarası yok; kampanya olayı yalnız önceden izin verilmiş kanalda | – |
| 17 | Alan kapasitesi | **PASS** | Aynı anda en çok: SP1 8/8, SP2 16/16, SP3 2/2, SP4 1/1, SP5 1/1; atölyede en çok 20 bilet | Aynı anda tutulan birim SellableUnits değerini aşmaz (iptal dışındaki her durum yer tutar); aynı saatteki atölye biletleri alanı bir kez tutar, toplam en çok 20 kişi | – |
| 18 | Üyelik ziyareti | **PASS** | 1.427 üyelik ziyaretinde 0 sorun | MembershipID dolu ziyaret aynı müşterinin, ziyaret günü geçerli ve o ana kadar iptal edilmemiş üyeliğine bağlı; yalnız kabin ya da ortak masa; alan kaleminin tamamı indirimli | – |

**Denetimin seçtiği aralıklar.** Belgeler bu konularda kesin sınır vermiyor; aşağıdakiler denetimin kararıdır:
- "Yaklaşık" hacimler için ±%10 (kontrol 2 ve 3).
- "Yaklaşık %10 ucuz" eski fiyat için katalog fiyatının %85–95'i; fiyatlar 5 TL'ye yuvarlandığı için pay bırakıldı (kontrol 11).
- Davranış gruplarında en az %3, aylarda kullanımın %1–25'i (kontrol 15). Gruplar üreticinin etiketinden değil, kullanım geçmişinden bulunur: üyeliği olan "üye"; en az 4 kez gelip son 60 gündür gelmeyen "pasifleşen"; ayda en az 2 kez gelen "düzenli"; kalanlar "ara sıra". Bu yüzden sayılar veri profilindekinden farklıdır.

## 3. FAIL: zamdan önce ayırtılan yer, zamlı fiyatla yazılmış (kontrol 11)

**Kural.** `UnitPriceAtSale` satış anındaki fiyattır (veri modeli 3). 1 Temmuz 2026'dan önceki satışlar yaklaşık %10 ucuzdur (veri profili). Fiyat değişince eski kayıtların tutarı değişmez (gereksinimler RZ-4).

**Görülen.** 14 rezervasyon 23–30 Haziran'da kaydedilmiş, ziyaret 1–3 Temmuz'da. Alan kalemi eski fiyat yerine zamlı fiyatla yazılmış:

- BI04267: B02582 satışı 2026-06-28, ziyaret 2026-07-01: Ortak masa 80 TL, beklenen 68 TL – 76 TL
- BI04268: B02583 satışı 2026-06-30, ziyaret 2026-07-01: Ortak masa 80 TL, beklenen 68 TL – 76 TL
- BI04270: B02584 satışı 2026-06-30, ziyaret 2026-07-01: Sessiz kabin 120 TL, beklenen 102 TL – 114 TL
- BI04273: B02586 satışı 2026-06-30, ziyaret 2026-07-01: Proje odası, 4 kişilik 200 TL, beklenen 170 TL – 190 TL
- BI04275: B02587 satışı 2026-06-28, ziyaret 2026-07-01: Ortak masa 80 TL, beklenen 68 TL – 76 TL
- BI04280: B02592 satışı 2026-06-26, ziyaret 2026-07-01: Sessiz kabin 120 TL, beklenen 102 TL – 114 TL
- BI04283: B02594 satışı 2026-06-30, ziyaret 2026-07-01: Proje odası, 8 kişilik 320 TL, beklenen 272 TL – 304 TL
- BI04285: B02595 satışı 2026-06-28, ziyaret 2026-07-02: Sessiz kabin 120 TL, beklenen 102 TL – 114 TL
- BI04286: B02596 satışı 2026-06-29, ziyaret 2026-07-02: Ortak masa, tam gün 200 TL, beklenen 170 TL – 190 TL
- BI04290: B02598 satışı 2026-06-27, ziyaret 2026-07-02: Proje odası, 4 kişilik 200 TL, beklenen 170 TL – 190 TL
- BI04294: B02601 satışı 2026-06-29, ziyaret 2026-07-02: Proje odası, 4 kişilik 200 TL, beklenen 170 TL – 190 TL
- BI04297: B02602 satışı 2026-06-26, ziyaret 2026-07-02: Ortak masa 80 TL, beklenen 68 TL – 76 TL
- BI04306: B02606 satışı 2026-06-23, ziyaret 2026-07-02: Ortak masa 80 TL, beklenen 68 TL – 76 TL
- BI04314: B02610 satışı 2026-06-30, ziyaret 2026-07-03: Ortak masa, tam gün 200 TL, beklenen 170 TL – 190 TL

**Neden.** Üretici fiyatı rezervasyonun kaydedildiği güne göre değil, ziyaret gününe göre seçiyor (`uretici.ts`, `birimFiyat = fiyat(hizmet, g)`).

**Etki.** Küçük: Temmuz kullanım geliri 75.035 TL yerine 74.695 TL olmalı, fark 340 TL. Ortalama ücretli kullanım tutarı 249,3 TL'den 249,2 TL'ye iner. Diğer kontroller etkilenmez.

**Neden daha önce görülmedi?** `kurallar.ts` aynı veride 0 sorun buluyor, çünkü fiyat kuralını hiç denetlemiyor. `testler/uretici.test.ts` içindeki "zamdan önceki satış eski fiyatla durur" testi de üretici gibi ziyaret gününe bakıyor; aynı varsayımı paylaştığı için hatayı geçiriyor. Ortak denetlenen kurallarda iki sonuç aynıdır: ikisi de sorun bulmuyor.

**Sınır.** Modelde ayrı bir ödeme tarihi yok; "satış anı" burada rezervasyonun kaydedildiği andır (`Bookings.CreatedAt`). Kafe ürünü ziyaret sırasında da alınabildiği için kafe kalemlerinde iki günün fiyatı da kabul edildi.

## 4. Düzeltme listesi

| No | Ne | Öneri | Durum |
|---|---|---|---|
| D1 | 14 kalemde yanlış fiyat (FAIL) | **Öneri:** `uretici.ts` içinde alan fiyatı rezervasyon kayıt gününden alınsın, `uretici.test.ts` testi de kayıt gününe baksın. Öteki seçenek: belgede "fiyat ziyaret gününe göredir" diye yazmak; ama o zaman müşteri rezervasyonda gördüğünden fazlasını öder ve RZ-4 ile çelişir | Onaylandı ve düzeltildi, 15.12.2026 |
| D2 | Üyenin ücretli tam günü (gözlem) | "Üyelik kabin ve ortak masayı karşılar" kuralının tam günü kapsayıp kapsamadığı yazılsın. Kapsamıyorsa veri doğru, yalnız belgeye bir cümle eklenir; kapsıyorsa 10 kayıt düzeltilir | Karar (Furkan, 15.12.2026): tam gün ayrıca ödenir. Veri doğru, 10 kayıt değişmedi; kural belgeye ve denetime eklendi |

D1 önerisi projenin geçici bir kopyasında denendi: yalnız 14 kalem değişti, 18 kontrolün hepsi PASS oldu. Onaydan sonra projeye uygulandı.

## 5. Gözlemler

Kontrollerin yazdığı:
- Geçerli üyeliği olan müşterinin 10 tam gün kabin ya da ortak masa kullanımı ücretli (ör. B00210). Bkz. D2.
- 3 üyelik ziyareti gece 00.00'da, üyelik ödemesinden 30–55 dakika önce başlamış (B00967, B02348, B04375). Ödeme kuralı gün üzerinden yazıldığı için hata sayılmadı.
- Hiçbir müşteri "arşiv" durumunda değil; Müşteriler ekranındaki durum filtresi bu veriyle denenemez.

Kontrollerin dışında, elle bakılarak bulunan:
- "Üyelik bitiş tarihi bildirildi." notlarının 24'ü de hiç üyeliği olmayan müşterilerde (ör. I0037). 75 geri bildirimin 13'ü müşterinin ilk ziyaretinden önce (ör. I0035). Not metni davranıştan bağımsız seçilmiş; KPI'ları etkilemez ama müşteri profilinde tuhaf görünür.
- 37 kampanya dönüşümünün 18'i kapıdan ziyaret. Model "gerçek bir rezervasyon" diyor, kapıdan ziyaret de `Bookings` satırı olduğu için hata sayılmadı. Pazarlama ekranı yapılırken tanım netleşmeli.

## 6. Denetimin sınırları

- Bir kayıt bozulunca hacim, ortalama ve oran kontrolleri (2, 3, 13, 14, 15) çoğunlukla FAIL olmaz; onlar toplu sapmayı ölçer. Testlerde bu kontroller çoğunlukla toplu değişiklikle, öbürleri bozulan kayıtla denendi.
- İletişim bilgisi taraması e-posta, bağlantı, cep telefonu ve uzun numara biçimlerini arar. Nota yazılmış gerçek bir adı tanıyamaz.
- KPI hesapları bu denetimin konusu değildir; onları İstem 07'deki testler doğrular.

## 7. Yeniden test planı

İlk turda yazılan plan; 2. turda uygulandı:

1. `uretici.ts` ve `uretici.test.ts` düzeltilir (D1). D2 kararı belgeye, gerekirse veriye işlenir.
2. `testler/denetim.test.ts` içindeki `BILINEN_HATALAR` listesi boşaltılır ve 14 fiyat sorununu bekleyen satırlar kaldırılır.
3. `npm run denetim`: 18 PASS beklenir. FAIL ya da NOT RUN varsa komut hata koduyla biter.
4. `npm test`: bozma denemeleri dahil hepsi geçer.
5. `npm run profil`: veri profili yenilenir. Veri özeti değişir; müşteri, kullanım ve üyelik sayıları aynı kalmalıdır.
6. Veri Kalitesi ekranı açılır; sayılar komutla aynı olmalıdır.
7. Bu belgeye ikinci turun tarihi ve sonucu eklenir, ilk turun sonucu silinmez.

## 8. İkinci tur (15.12.2026)

**Sonuç: 18 PASS, 0 FAIL, 0 NOT RUN.**

- **Değişen:** `uretici.ts` alan fiyatını artık rezervasyonun kaydedildiği günden alır. Kafe ürünleri ziyaret gününün fiyatıyla kalır. Satış anının tanımı [veri-modeli.md](veri-modeli.md) belgesine yazıldı.
- **Sonuçlar:** Kontrol 11'de 0 sorun, kontrol 13'te ortalama 249,2 TL. Müşteri, kullanım ve üyelik sayıları ilk turla aynı. Yeni veri özeti `426ae2b142cae215`.
- **Testler:** `uretici.test.ts` kayıt gününe bakıyor ve zam gününü aşan rezervasyon bulunduğunu da doğruluyor. Aynı hata yeniden olursa yakalansın diye denetim testlerine "zamdan önce ayırtılan yer zamlı fiyatla" bozması eklendi. D2 testleriyle birlikte 130 testin hepsi geçti.
- **Üyelik kuralı (D2):** Üyelik yalnız kabin ve ortak masanın 6 saatlik dilimlerini karşılar. `kurallar.ts` ve kontrol 18, üyeliğe bağlanmış tam gün kalemini artık reddeder; ikisi için de bozma testi var. Veri değişmedi, tam gün gözlemi kalktı.
- **Açık:** Karar bekleyen madde yok. Bölüm 5'teki diğer gözlemler duruyor.

## 9. Üçüncü tur (22.12.2026)

**Sonuç: 18 PASS, 0 FAIL, 0 NOT RUN.** Veri 31 Ocak 2027'ye uzatıldı: 2.000 müşteri, 18.048 kullanım, 661 üyelik dönemi, 7 kampanya. Aralıklar yeni hacme göre güncellendi (kullanım 16.200–19.800, üyelik 585–715). Üyelikle yapılan ziyaretin kaydı artık üyelik ödemesinden önce açılamaz. Verinin kurulum anında ikiye bölünmesi dört ayrı an için test edilir (`testler/akis.test.ts`): her anda tutarlılık sorunu 0, geleceğe ait tamamlanmış kayıt yok.

## 10. Dördüncü tur (22.12.2026)

**Sonuç: 18 PASS, 0 FAIL, 0 NOT RUN.** Furkan'ın "abartı veri kullanma" kararıyla veri küçültüldü: 1.000 müşteri, 8.776 kullanım, 337 üyelik dönemi, 400 etkileşim, 180 destek talebi, 7 kampanya. Aralıklar yeni hacme göre güncellendi (kullanım 8.100–9.900, üyelik 306–374). Düzenli gelenlerin bir kısmı artık zamanla bırakır; kampanya bütçeleri de küçüldü.
