# BASE CRM

Bandırma'daki çalışma-kafe girişimi BASE için müşteri ilişkileri ve yönetim paneli. Siteyle aynı veritabanını kullanan eğitim prototipi; siteden gelenler dışındaki kayıtlar sentetiktir.

## Çalıştırma

1. Node.js kurulu olsun.
2. Önce `backend` sunucusunu başlat (o klasörün README dosyası). `npm run build` sonrası CRM http://localhost:5504/admin/ adresinde açılır.
3. Kod değiştirirken bu klasörde `npm install` ve `npm run dev`, sonra http://localhost:5503. Veri yine 5504'teki sunucudan gelir.

Yayın paketi: `npm run build` (çıktı `dist/`). Renk kontrastı denetimi: `npm run kontrast`.

## Yapı

- `src/app/`: kabuk, menü ve adres yönetimi
- `src/components/`: ortak arayüz bileşenleri
- `src/modules/`: ekranlar; liste `moduller.ts` içinde
- `src/domain/`: veri tipleri, tutarlılık kuralları, veri kalitesi denetimi, KPI hesapları (`kpi.ts`) ve sayı biçimi (`bicim.ts`)
- `src/data/`: alan ve hizmet kataloğu, sentetik veri üreticisi, ekranların kullandığı veri kaynağı
- `testler/`: otomatik testler (`npm test`)
- `src/styles/`: renk ve ölçü değişkenleri, stiller
- `../docs/istem-kitapcigi.md`: CO-STAR istemleri
- `../docs/kpi-tanimlari.md`: KPI tanımları, filtre kuralları ve elle kontrol örneği
- `docs/gereksinimler.md`: modül gereksinimleri ve kabul ölçütleri
- `docs/tasarim-sistemi.md`: renk, yazı, bileşen ve grafik kuralları
- `docs/veri-modeli.md`: ER diyagramı, tablolar ve tutarlılık kuralları
- `docs/veri-profili.md`: sentetik verinin hedef ve gerçekleşen değerleri (`npm run profil` yazar)
- `docs/veri-kalitesi.md`: 18 kontrolün sonucu, düzeltme listesi ve yeniden test planı (`npm run denetim`)

Menüdeki "Bileşenler" ve "Veri Kalitesi" ekranları yalnız `npm run dev` ile görünür, yayın paketine girmez.

## Durum

Genel Bakış, Rezervasyonlar, Kat Planı (3B ve 2B), Tahmin, Müşteriler, Pazarlama, Destek, Asistan ve Analitik ekranları çalışıyor. Genel Bakış'ta 4 KPI kartı, gelir trendi ve kırılım grafikleri var. Tarih takvimle birlikte ilerler; sentetik kayıtlar 31 Ocak 2027'ye kadar vakti geldikçe görünür. Siteden gelen kayıtlar aynı veritabanından gelir ve ayrıca işaretlenir.
