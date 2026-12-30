// CRM rolleri. Her rolün kendi hesabı vardır; e-posta ve parola özeti ortam değişkenlerinden okunur.
// CRM'deki src/app/roller.ts ile aynı rol adlarını kullanır.

const HEPSI = ["customers", "spaces", "services", "menuItems", "bookings", "bookingItems", "itemMilks", "memberships", "interactions", "tickets", "campaigns", "campaignEvents", "campaignEmails", "consents", "contacts", "siteBookings", "messages", "replies", "redemptions"];

// Demo rolünün gördüğü satırlar. Burada olmayan tablo boş gelir: iletişim bilgisi, site kaydı, mesaj ve gönderilen e-posta demoya hiç çıkmaz.
// Elle yazılan kampanya ve not (KC, IC) ile gerçek müşteriye bağlı her kayıt da elenir.
const SENTETIK_MUSTERI = "customer_id in (select customer_id from customers where is_synthetic)";
const SENTETIK_REZERVASYON = `booking_id in (select booking_id from bookings where ${SENTETIK_MUSTERI})`;
export const DEMO_SUZGECI = {
  customers: "is_synthetic",
  spaces: "true",
  services: "true",
  menuItems: "true",
  bookings: SENTETIK_MUSTERI,
  bookingItems: SENTETIK_REZERVASYON,
  itemMilks: `booking_item_id in (select booking_item_id from booking_items where ${SENTETIK_REZERVASYON})`,
  memberships: SENTETIK_MUSTERI,
  interactions: `interaction_id ~ '^I[0-9]+$' and ${SENTETIK_MUSTERI}`,
  tickets: SENTETIK_MUSTERI,
  campaigns: "campaign_id ~ '^K[0-9]+$'",
  campaignEvents: `campaign_id ~ '^K[0-9]+$' and ${SENTETIK_MUSTERI}`,
  consents: SENTETIK_MUSTERI,
  redemptions: SENTETIK_MUSTERI,
};
/** Çalışanın sentetik kayda elle yazabildiği serbest metin: üreticinin kalıbına uymuyorsa demoya gitmez */
export const DEMO_METNI = {
  display_name: "case when display_name ~ '^Müşteri [0-9]+$' then display_name else 'Müşteri ' || customer_id end",
  assigned_to: "case when assigned_to ~ '^Çalışan [0-9]+$' then assigned_to end",
};

export const ROLLER = {
  /** İşletme sahibi: her şeyi görür ve yapar */
  sahip: { ortam: "ADMIN", tablolar: HEPSI, para: true },
  /** Vardiya yöneticisi: günlük işleyiş; gelir, üyelik ödemesi ve pazarlama yok */
  vardiya: {
    ortam: "VARDIYA",
    tablolar: ["customers", "spaces", "services", "menuItems", "bookings", "bookingItems", "itemMilks", "interactions", "tickets", "contacts", "siteBookings", "messages", "replies", "redemptions"],
    para: false,
  },
  /** Pazarlama sorumlusu: kampanya, segment ve gelir; destek yazışmaları ve iletişim bilgileri yok */
  pazarlama: {
    ortam: "PAZARLAMA",
    tablolar: ["customers", "spaces", "services", "menuItems", "bookings", "bookingItems", "itemMilks", "memberships", "interactions", "campaigns", "campaignEvents", "campaignEmails", "consents", "siteBookings", "redemptions"],
    para: true,
  },
  /** Herkese açık demo (Furkan, 2026-12-30): sahibin ekranları, yalnız sentetik kayıtlar. YETKI listelerinde yoktur, hiçbir şeyi değiştiremez. */
  demo: { ortam: "DEMO", tablolar: Object.keys(DEMO_SUZGECI), para: true },
};

/** Hangi işlemi hangi roller yapabilir */
export const YETKI = {
  rezervasyon: ["sahip", "vardiya"],
  mesaj: ["sahip", "vardiya"],
  icecek: ["sahip", "vardiya"],
  /** Müşteri ekleme, düzenleme ve not (iletişim bilgisini gören roller) */
  musteri: ["sahip", "vardiya"],
  kampanya: ["sahip", "pazarlama"],
};

/** Parası gizlenen rollerde sıfırlanan sütunlar (hizmetlerin liste fiyatı sitede de görünür, gizlenmez) */
export const PARA_SUTUNLARI = ["price_paid", "refund_amount", "unit_price_at_sale", "discount_amount", "budget"];

export const rolEpostasi = (rol) => (process.env[`${ROLLER[rol].ortam}_EMAIL`] ?? "").trim().toLowerCase();
export const rolParolaOzeti = (rol) => process.env[`${ROLLER[rol].ortam}_PASSWORD_HASH`] ?? "";
export const rolVar = (rol) => Object.hasOwn(ROLLER, rol);
