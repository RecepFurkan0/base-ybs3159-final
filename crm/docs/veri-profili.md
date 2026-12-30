# BASE CRM · Sentetik veri profili

Bu dosyayı `npm run profil` yazar; elle değiştirilmez. Üretici: `src/data/uretici.ts`.

**Bütün kayıtlar sentetiktir.** BASE'in gerçek müşterisi, geliri ya da doluluğu hakkında bilgi vermez.

- Seed: `20261214` · Veri özeti (SHA-256, ilk 16 hane): `712e37755deaec5c`. Aynı seed aynı özeti verir.
- Dönem: 2026-01-01 – 2027-01-31. Veri, 2027-01-31 12:00 anında çekilmiş gibidir: o günün öğleden sonrasındaki rezervasyonlar beklemede ya da onaylandı durumundadır.
- **Tarih kendiliğinden ilerler:** kurulum anına kadar yaşananlar tablolara yazılır, kalanlar `sentetik_akis` sırasında bekler ve vakti gelince CRM'e düşer (`src/data/akis.ts`, `backend/lib/akis.js`). Bu dosyadaki sayılar üretimin tamamına aittir; CRM'de bugüne kadarki kısmı görünür.

## Hedef ve gerçekleşen

| Ölçüm | Hedef | Gerçekleşen | Sonuç |
|---|---|---|---|
| Müşteri | 1.000 | 1.000 | uygun |
| Kullanım ve rezervasyon | yaklaşık 9.000 (±%10) | 8.776 | uygun |
| Üyelik dönemi | yaklaşık 340 (±%10) | 337 | uygun |
| Etkileşim | 400 | 400 | uygun |
| Destek talebi | 180 | 180 | uygun |
| Kampanya | 7 | 7 | uygun |
| İptal oranı | %5–8 | %6,7 | uygun |
| No-show oranı | %4–7 | %5,0 | uygun |
| Ortalama ücretli kullanım tutarı | 150–300 TL | 284,8 TL | uygun |
| Tutarlılık sorunu | 0 | 0 | uygun |

İptal ve no-show oranı, KPI sözlüğündeki gibi kapıdan ziyaretler dışındaki 6.298 rezervasyon üzerinden hesaplanır.

## Aylara göre

| Ay | Yeni kayıt | Kullanım | Öğrenci payı | Gece payı (00–06) | Üyelik ödemesi |
|---|---|---|---|---|---|
| Ocak | 116 | 145 | %53,1 | %3,4 | 7 |
| Şubat | 75 | 336 | %51,2 | %3,6 | 29 |
| Mart | 71 | 496 | %54,2 | %3,0 | 22 |
| Nisan | 88 | 662 | %59,1 | %3,0 | 28 |
| Mayıs | 74 | 740 | %58,6 | %4,2 | 35 |
| Haziran | 70 | 763 | %50,9 | %4,6 | 32 |
| Temmuz | 44 | 519 | %28,5 | %3,3 | 29 |
| Ağustos | 48 | 390 | %30,8 | %2,1 | 18 |
| Eylül | 85 | 654 | %43,1 | %2,6 | 16 |
| Ekim | 112 | 801 | %52,1 | %2,9 | 25 |
| Kasım | 85 | 1.053 | %53,8 | %4,5 | 29 |
| Aralık | 83 | 1.028 | %49,7 | %3,6 | 37 |
| Ocak 2027 | 49 | 1.189 | %53,6 | %5,6 | 30 |

## Davranış tipleri

Üretici önce davranışı seçer, kullanımlar ondan doğar. Davranış **veriye yazılmaz**; analiz ekranları onu kullanım geçmişinden bulmalıdır.

| Davranış | Müşteri | Kullanım | Müşteri başına |
|---|---|---|---|
| yalnız ilgi | 98 | 0 | 0,0 |
| tek seferlik | 248 | 237 | 1,0 |
| ara sıra | 264 | 1.565 | 5,9 |
| düzenli | 155 | 3.100 | 20,0 |
| üye | 140 | 2.952 | 21,1 |
| pasifleşen | 95 | 922 | 9,7 |

Müşteri tipleri: öğrenci 514, freelancer 248, topluluk 92, ekip 146.

## Doluluk (Kasım, 24 saat üzerinden)

| Alan türü | Doluluk |
|---|---|
| sessiz çalışma masası | %6,8 |
| görüşme kabini | %3,6 |
| toplantı odası | %3,6 |

## Kampanyalar (benzersiz müşteri)

| Kampanya | Kanal | Hedef | Görüntüleyen | Tıklayan | Başvuran | Dönüşen |
|---|---|---|---|---|---|---|
| Bahar dönemi açılışı | instagram | öğrenci | 38 | 22 | 9 | 4 |
| Bahar vize haftası | e-posta | öğrenci | 71 | 30 | 12 | 1 |
| Topluluk buluşmaları | e-posta | topluluk | 14 | 3 | 0 | 0 |
| Yazın çalışma masan | instagram | freelancer | 46 | 20 | 9 | 7 |
| Yeni dönem tanışma haftası | instagram | herkes | 271 | 107 | 40 | 9 |
| Güz vize haftası | sms | öğrenci | 135 | 46 | 20 | 4 |
| Güz final haftası | e-posta | öğrenci | 212 | 72 | 29 | 9 |

## Üretimdeki varsayımlar

- **Sınav ve tatil tarihleri** yaklaşıktır, üniversitenin resmî takvimi değildir. Sınav: 5–18 Ocak, 30 Mart – 12 Nisan, 25 Mayıs – 14 Haziran, 9–22 Kasım, 4–17 Ocak 2027. Öğrenci kullanımı bu haftalarda artar; yarıyıl arasında ve yazın düşer.
- **Fiyat artışı:** 1 Temmuz 2026'dan önceki satışlar katalogdan yaklaşık %10 ucuzdur. Böylece satış anındaki fiyatın korunduğu denenebilir.
- **Alanlar** ara projedeki konseptten gelir: FOCUS sessiz çalışma masası (dilim ya da tam gün), PODS görüşme kabini (saatlik, tek kişi), MEET toplantı odası (2, 4, 8, 12 kişilik, saatlik), REFRESH kahve barı (rezervasyonsuz). Etkinlik alanı yoktur.
- **Topluluk ve ekip** FOCUS alanında bir seferde 2–4 koltuk ayırır; üyelikleri bu koltukları karşılar. Üyelik PODS ve MEET odasını karşılamaz.
- **İade:** tamamlanan kullanımların yaklaşık %1,5'inde kısmi iade, iptallerin yaklaşık %30'unda ön ödeme iadesi vardır. İkincisi net gelirden düşülmez (KPI sözlüğü 2.1).
- **Kampanya dönüşümü:** başvurudan sonra, kampanya bitmeden yapılan ve iptal edilmeyen ilk rezervasyondur. Kampanyanın o rezervasyona neden olduğunu kanıtlamaz.
