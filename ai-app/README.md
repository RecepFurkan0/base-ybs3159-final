# BASE Asistan

BASE'in yapay zeka asistanı. Müşterilerin sorularını yanıtlar, boş yer bulur ve yer ayırtmalarına yardım eder; CRM'de de yöneticilere sayıları yorumlar. Müşteri asistanı sitenin her sayfasındaki "BASE Asistan" düğmesinden, `asistan.html` sayfasından ve kendi simgesiyle açılan Windows uygulamasından, yönetici asistanı CRM'deki "Asistan" ekranından kullanılır.

## Dört yapay zeka görevi

1. **Sohbet:** Soruyu yalnız BASE bilgi dosyasından yanıtlar; kişi sayısı, gün, saat ve çalışma biçimini mesajdan çıkarır. İstem: `prompts/sistem-1-sohbet.md`
2. **Öneri:** Sunucunun veritabanında boş bulduğu yerlerden en uygun 1–3 tanesini seçer, nedenini yazar. İstem: `prompts/sistem-2-oneri.md`
3. **CRM'e sor:** Çalışanın sorusunu CRM'in hesapladığı sayılarla yanıtlar, soruda geçen dönemi (dün, geçen hafta, mart ayı) kendisi bulur, istenirse müşteri mesajı taslağı yazar. Rolün görmediği bilgi (örneğin vardiya yöneticisinde gelir) asistana da gitmez. İstem: `prompts/sistem-3-yonetici.md`
4. **Dönem raporu:** Seçili dönemin iyi gidenlerini, dikkat isteyenlerini ve sıradaki 3 işi yazar. İstem: `prompts/sistem-4-rapor.md`

Müşteri bir öneriyi seçip formu onaylayınca kayıt CRM'e "onay bekliyor" durumuyla düşer.

## Klasörler

| Yer | İçerik |
|---|---|
| `knowledge/base-bilgi.md` | Asistanın bildiği her şey. Fiyatlar burada değil, veritabanındadır. |
| `prompts/` | Asistanın çalışırken kullandığı dört istem (CO-STAR düzeninde) |
| `../crm/src/domain/asistanOzeti.ts` | Yönetici asistanına giden isimsiz CRM özeti |
| `../backend/lib/yonetici.js` | Yönetici asistanının sunucu tarafı |
| `src/` | Windows uygulaması (Electron) |
| `../backend/lib/asistan.js` | Gemini çağrısı, boş yer arama ve güvenlik |
| `../website/js/asistan.js` | Sohbet ekranı |

## Güvenilirlik ve güvenlik

- Gemini anahtarı yalnız sunucunun `.env` dosyasındadır; sitede, uygulamada ve depoda yoktur.
- Yer, saat ve fiyat veritabanından gelir. Model yalnız listedeki numaralardan seçebilir, listede olmayan numara atılır.
- Bilgi dosyasında olmayan sorularda sabit "Bunu bilmiyorum" metni ve İletişim bağlantısı çıkar.
- Ad, e-posta ve telefon forma yazılır, yapay zekaya gitmez. Sohbete yazılan e-posta, telefon ve rezervasyon kodu göndermeden önce silinir.
- Yönetici asistanına müşteri adı, iletişim bilgisi ve mesaj içeriği gitmez. Cevaptaki her sayı CRM özetiyle karşılaştırılır; özette olmayan sayı ekranda "Kontrol et" uyarısıyla gösterilir. Asistan kayıt değiştirmez.
- Aynı bağlantıdan 10 dakikada en çok 20 mesaj alınır.
- Ücretsiz Gemini katmanında Google mesajları ürünlerini geliştirmek için kullanabilir ve inceleyebilir. Sohbet ekranında ve KVKK metninde bu yazar.

## Çalıştırma

1. [Google AI Studio](https://aistudio.google.com/api-keys) adresinde ücretsiz bir anahtar oluştur.
2. Anahtarı `backend/.env` dosyasına `GEMINI_API_KEY=` satırıyla yaz ve sunucuyu yeniden başlat.
3. Uygulama için bu klasörde `npm install`, `npx install-electron`, sonra `npm run ac`.
4. Kurulum dosyası için `npm run kurulum`. Dosya `kurulum/BASE-Asistan-Kurulum.exe` olur.

Uygulamanın açtığı site adresi `src/ayar.json` içindedir ve canlı siteyi gösterir. Adres değişirse kurulum dosyası `npm run kurulum` ile yeniden üretilir.
