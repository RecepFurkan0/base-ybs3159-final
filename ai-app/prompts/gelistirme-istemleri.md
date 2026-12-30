# Asistanı yaptıran istemler

Bu üç istem uygulamayı Claude Code'a yaptırırken kullanıldı. Bütün istemler: [docs/istem-kitapcigi.md](../../docs/istem-kitapcigi.md). Yandaki `sistem-*.md` dosyalarını ise asistan çalışırken okur.

## İstem 22 · BASE Asistan (müşteri)
**Parça:** AI uygulaması + site + sunucu · **Araç:** Claude Code; uygulamadaki model Google Gemini (ücretsiz katman) · **Tarih:** 19.12.2026

- **C:** Ziyaretçi hangi alanın uyduğunu ve yer olup olmadığını formdan tek tek deniyordu.
- **O:** Soruyu yalnız BASE bilgisinden yanıtlayan, boş yer öneren ve seçilen yeri forma taşıyan bir asistan kur.
- **S:** Her sayfada bir düğme; öneriler kart olarak gelir. Model Google Gemini.
- **T:** Sıcak ve kısa; bilmediğinde "Bunu bilmiyorum" der.
- **A:** Yer arayan öğrenci ve çalışan.
- **R:** Bilgi dosyası, iki sistem istemi (Bölüm 4) ve sunucu ucu. Ad, e-posta ve telefon modele gitmez.

**Kabul kriterleri:** Model yalnız sunucunun bulduğu yerlerden seçer. Ad, e-posta ve telefon modele gitmez. Bilgi dosyasında olmayan soruya uydurma cevap verilmez.

**Sonuç:** Sohbetten açılan rezervasyon CRM'e "onay bekliyor" olarak düştü. Ücretsiz katman sınıra takılınca öneri, nedeni yazılmadan gösteriliyor.

## İstem 23 · Yönetici asistanı
**Parça:** CRM + sunucu · **Araç:** Claude Code; uygulamadaki model Google Gemini (ücretsiz katman) · **Tarih:** 19.12.2026

- **C:** Yönetici "geçen hafta neden düştü?" sorusunu ekran ekran arıyordu.
- **O:** CRM'in hesapladığı sayılarla soru yanıtlayan ve dönem raporu yazan bir ekran ekle.
- **S:** CRM'in kendi bileşenleri; örnek sorular ve rapor düğmesi.
- **T:** Kısa, sayılı, yapılacak işi söyleyen.
- **A:** İşletme sahibi, vardiya yöneticisi, pazarlama sorumlusu.
- **R:** Hesabı CRM yapar, model yorumlar. Müşteri adı modele gitmez; özette olmayan sayı "Kontrol et" uyarısı alır.

**Kabul kriterleri:** Müşteri adı, iletişim bilgisi ve mesaj içeriği modele gitmez. Rolün görmediği bilgi asistana da gitmez. Özette olmayan sayı "Kontrol et" uyarısıyla görünür. Asistan kayıt değiştirmez.

**Sonuç:** 11 soruyla denendi. "Bilmiyorum" cevabını yetersiz bulduk; artık nedeni ve sorulabilecek örnekler de yazıyor.

## İstem 27 · Windows uygulaması
**Parça:** AI uygulaması · **Araç:** Claude Code + Electron · **Tarih:** 19.12.2026

- **C:** Final yönergesi kendi simgesiyle açılan bir masaüstü uygulaması istiyor.
- **O:** Aynı asistanı ayrı pencerede aç.
- **S:** Dar sohbet penceresi, sitenin renkleri. Electron.
- **T:** Bağlantı yoksa ne yapılacağını söyler.
- **A:** BASE'i sık kullanan müşteri.
- **R:** Kurulum dosyası ve masaüstü kısayolu; uygulamada API anahtarı yok.

**Kabul kriterleri:** Uygulamada API anahtarı yok. Yalnız asistan sayfası bu pencerede açılır, diğer bağlantılar tarayıcıya gider. Kurulum masaüstüne kısayol koyar.

**Sonuç:** Kurulum dosyası canlı siteye bağlı olarak üretildi.
