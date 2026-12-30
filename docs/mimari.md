# BASE · Mimari

```mermaid
flowchart LR
  Z[Ziyaretçi] --> S[website: site ve sohbet]
  U[Windows uygulaması: ai-app] --> S
  S -->|rezervasyon, mesaj, sohbet| B[backend: sunucu uçları]
  C[crm: yönetim paneli] -->|giriş yapılmış istekler| B
  E[BASE ekibi] --> C
  B --> D[(PostgreSQL: database)]
  B -->|Bize yaz mesajı, cevap ve kampanya| R[E-posta: Gmail SMTP ya da Resend]
  B -->|soru ve isimsiz özet| G[Google Gemini]
```

## Bir rezervasyonun yolu

1. Ziyaretçi formu doldurur. Tarayıcı alanları denetler.
2. `POST /api/reservations` aynı kuralları sunucuda yeniden denetler: boş alan, geçmiş tarih, bozuk e-posta, KVKK onayı, gizli tuzak alan ve deneme sınırı.
3. Sunucu ilgili alanı kilitler, boş yer varsa kaydı "beklemede" durumuyla yazar. Aynı anda gelen iki istek son yeri birlikte alamaz.
4. CRM kısa aralıklarla yeni kayıt sorar; rezervasyon sayfa yenilenmeden görünür ve "Siteden" etiketi taşır.
5. Çalışan durumu değiştirir. Müşteri sonucu Rezervasyonum sayfasında koduyla görür.

"Bize yaz" mesajı da veritabanına yazılır, CRM'in Destek ekranına düşer ve e-posta kutusuna gönderilir. E-posta gönderilemezse mesaj CRM'de kalır. Çalışan Destek ekranında cevap yazar; `POST /api/crm/messages` cevabı `message_replies` tablosuna kaydeder ve müşteriye e-posta ile gönderir (Gmail SMTP ya da alan adı doğrulanmış Resend).

Bülten formu (`POST /api/newsletter`) izin kutusu işaretlenmeden kayıt yapmaz. Kişi CRM'de Müşteriler ekranına düşer, profilinde "İletişim izni: E-posta" yazar. Pazarlama ekranından gönderilen kampanya (`POST /api/crm/mailings`) yalnız izin veren gerçek kişilere gider; her e-postada listeden çıkma bağlantısı vardır (`/api/unsubscribe`).

CRM'deki bildirim çanı siteden gelen rezervasyon, iptal, mesaj ve liste kayıtlarını toplar. Ayrı bir bildirim tablosu yoktur.

## Veritabanı

21 tablo vardır:

- **İş tabloları (13):** müşteri, alan, hizmet, menü ürünü, rezervasyon, rezervasyon kalemi, süt seçimi, üyelik, etkileşim, destek talebi, kampanya, kampanya olayı, izin.
- **İletişim ve ikram (6):** iletişim bilgisi, site rezervasyonu, mesaj, mesaj cevabı, kampanya e-postası, verilen içecek.
- **Teknik (2):** deneme sınırı (`request_log`) ve sentetik akış sırası (`sentetik_akis`).

`kampanya_uyeleri` görünümü, e-posta izni veren gerçek kişileri listeler. Şema: [`database/schema.sql`](../database/schema.sql). Alan açıklamaları: [`crm/docs/veri-modeli.md`](../crm/docs/veri-modeli.md).

![ER diyagramı](er-diyagrami.png)

Diyagram iki teknik tablo dışındaki 19 tabloyu gösterir.

## Sentetik veri ve ilerleyen tarih

`crm/src/data/uretici.ts` sabit seed ile 1 Ocak 2026 – 31 Ocak 2027 arasını bir kez üretir. Kurulum anına kadar olanlar tablolara yazılır, sonrası `sentetik_akis` sırasında bekler. CRM açıldıkça sunucu vakti gelen olayları işler. Elle değiştirilen kayıt ezilmez; siteden alınmış gerçek bir yer sentetik kayda verilmez.

## Yapay zekâ

| Görev | İstem | Modelin gördüğü |
|---|---|---|
| Sohbet | `ai-app/prompts/sistem-1-sohbet.md` | BASE bilgi dosyası ve kişisel bilgisi silinmiş mesaj |
| Öneri | `ai-app/prompts/sistem-2-oneri.md` | Sunucunun boş bulduğu yerler |
| CRM'e sor | `ai-app/prompts/sistem-3-yonetici.md` | CRM'in hesapladığı isimsiz özet |
| Dönem raporu | `ai-app/prompts/sistem-4-rapor.md` | Aynı özet |

Boş yer, saat ve fiyat veritabanından gelir; model listede olmayan yeri öneremez. Yönetici cevabındaki sayılar özetle karşılaştırılır.

## Güvenlik

- Anahtarlar ve parola özetleri yalnız sunucu ortamındadır; depoda yalnız `.env.example` vardır.
- CRM uçları oturum ister ve role göre veri döndürür. Vardiya yöneticisine gelir, pazarlama sorumlusuna iletişim bilgisi gönderilmez. Herkese açık demo hesabı yalnız sentetik kayıtları alır ve hiçbir kaydı değiştiremez.
- IP adresi saklanmaz; form sınırı için en çok bir gün tek yönlü özeti tutulur.
