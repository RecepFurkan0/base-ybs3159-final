import type { Veri } from "../domain/tipler";

export interface Modul {
  /** Adres çubuğundaki kısım: #/musteriler */
  yol: string;
  ad: string;
  /** Modülün cevap verdiği iş sorusu */
  soru: string;
  /** Ekranın kullandığı tablolar ve okunur adları */
  kayitlar: readonly (readonly [keyof Veri, string])[];
  /** Sonraki adımlarda bu ekrana gelecek bölümler */
  gelecek: readonly string[];
}

export const MODULLER = [
  {
    yol: "genel-bakis",
    ad: "Genel Bakış",
    soru: "BASE nasıl gidiyor, bugün neye bakmalıyım?",
    kayitlar: [["customers", "müşteri"], ["bookings", "kullanım ve rezervasyon"], ["memberships", "üyelik dönemi"]],
    gelecek: [],
  },
  {
    yol: "asistan",
    ad: "Asistan",
    soru: "Sayılar ne anlatıyor, sırada ne yapmalıyım?",
    kayitlar: [["bookings", "kullanım ve rezervasyon"], ["customers", "müşteri"]],
    gelecek: [],
  },
  {
    yol: "musteriler",
    ad: "Müşteriler",
    soru: "Bu kişi kim, BASE'i nasıl kullanıyor?",
    kayitlar: [["customers", "müşteri"], ["interactions", "etkileşim"], ["memberships", "üyelik dönemi"]],
    gelecek: [
      "Üye ve ziyaretçi listesi, arama ve filtre",
      "Müşteri ekleme, düzenleme ve not alma",
    ],
  },
  {
    yol: "rezervasyonlar",
    ad: "Rezervasyonlar",
    soru: "Kim, ne zaman, hangi alana geliyor?",
    kayitlar: [["bookings", "kullanım ve rezervasyon"], ["bookingItems", "hizmet kalemi"]],
    gelecek: [],
  },
  {
    yol: "kat-plani",
    ad: "Kat Planı",
    soru: "Şu an kim nerede, nerede boş yer var?",
    kayitlar: [["bookings", "kullanım ve rezervasyon"], ["spaces", "alan"]],
    gelecek: [],
  },
  {
    yol: "kafe",
    ad: "Kafe Satışları",
    soru: "Barda en çok ne satılıyor?",
    kayitlar: [["menuItems", "menü ürünü"], ["bookingItems", "hizmet kalemi"]],
    gelecek: [],
  },
  {
    yol: "tahmin",
    ad: "Tahmin",
    soru: "Önümüzdeki hafta ne kadar dolacağız, kaç personel gerekecek?",
    kayitlar: [["bookings", "kullanım ve rezervasyon"], ["spaces", "alan"]],
    gelecek: [],
  },
  {
    yol: "pazarlama",
    ad: "Pazarlama",
    soru: "Kimlere ulaştık, kaçı BASE'e geldi?",
    kayitlar: [["campaigns", "kampanya"], ["campaignEvents", "kampanya olayı"]],
    gelecek: [],
  },
  {
    yol: "destek",
    ad: "Destek",
    soru: "Hangi sorun açık, kim ilgileniyor?",
    kayitlar: [["tickets", "destek talebi"]],
    gelecek: [
      "Gürültü, internet, rezervasyon ve temizlik talepleri",
      "Öncelik, sorumlu kişi ve çözüm durumu",
      "Açık talep sayısı ve ortalama çözüm süresi",
    ],
  },
  {
    yol: "analitik",
    ad: "Analitik",
    soru: "Müşteriler geri dönüyor mu, ne işe yarıyor?",
    kayitlar: [["customers", "müşteri"], ["bookings", "kullanım ve rezervasyon"]],
    gelecek: [],
  },
] as const satisfies readonly Modul[];
