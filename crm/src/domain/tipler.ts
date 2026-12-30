/* BASE CRM veri tipleri. Alan adları docs/veri-modeli.md ile birebir aynıdır.
   Para: kuruş, tamsayı. An: "2026-11-03T06:00:00+03:00". Gün: "2026-11-03" (iki uç dahil). */

export type Kurus = number;
export type An = string;
export type Gun = string;

export const MUSTERI_TIPLERI = ["öğrenci", "freelancer", "topluluk", "ekip"] as const;
export const EDINIM_KANALLARI = ["instagram", "kampüs", "tavsiye", "site", "topluluk", "kapıdan"] as const;
export const MUSTERI_DURUMLARI = ["aktif", "arşiv"] as const;
/** Ara projedeki alanlar: FOCUS sessiz çalışma, PODS görüşme kabini, MEET toplantı odası; REFRESH kafe barıdır, rezervasyonla satılmaz */
export const HIZMET_TURLERI = ["sessiz çalışma", "görüşme kabini", "toplantı odası", "kafe", "üyelik"] as const;
export const BIRIMLER = ["dilim", "tam gün", "saat", "adet", "ay"] as const;
export const ALAN_TURLERI = ["sessiz çalışma masası", "görüşme kabini", "toplantı odası"] as const;
export const REZERVASYON_KANALLARI = ["site", "telefon", "kapıdan"] as const;
export const REZERVASYON_DURUMLARI = ["beklemede", "onaylandı", "check-in", "tamamlandı", "iptal", "no-show"] as const;
export const UYELIK_DURUMLARI = ["aktif", "sona erdi", "iptal"] as const;
export const ETKILESIM_KANALLARI = ["yüz yüze", "telefon", "e-posta", "instagram"] as const;
export const ETKILESIM_TURLERI = ["soru", "geri bildirim", "bilgilendirme", "not"] as const;
export const TALEP_KATEGORILERI = ["gürültü", "internet", "rezervasyon", "temizlik", "diğer"] as const;
export const ONCELIKLER = ["düşük", "orta", "yüksek"] as const;
export const TALEP_DURUMLARI = ["açık", "işlemde", "çözüldü", "kapandı"] as const;
export const ILETISIM_KANALLARI = ["e-posta", "sms", "instagram"] as const;
export const KAMPANYA_OLAYLARI = ["görüntüleme", "tıklama", "başvuru", "dönüşüm"] as const;
/** Kafe menüsünün bölümleri, sitedeki sırayla */
export const MENU_BOLUMLERI = ["Klasik kahveler", "Soğuk içecekler", "Atıştırmalıklar", "Tuzlular", "Tatlılar", "Ekstralar"] as const;
export const SUTLER = ["Tam yağlı süt", "Yağsız süt", "Laktozsuz süt", "Protein süt", "Yulaf sütü", "Badem sütü", "Hindistan cevizi sütü"] as const;
export const IZIN_DURUMLARI = ["izinli", "izinsiz"] as const;

type Biri<T extends readonly string[]> = T[number];
export type MusteriTipi = Biri<typeof MUSTERI_TIPLERI>;
export type HizmetTuru = Biri<typeof HIZMET_TURLERI>;
export type AlanTuru = Biri<typeof ALAN_TURLERI>;
export type RezervasyonDurumu = Biri<typeof REZERVASYON_DURUMLARI>;
export type IletisimKanali = Biri<typeof ILETISIM_KANALLARI>;

export interface Customer {
  CustomerID: string;
  DisplayName: string;
  CustomerType: MusteriTipi;
  AcquisitionChannel: Biri<typeof EDINIM_KANALLARI>;
  CreatedAt: An;
  Status: Biri<typeof MUSTERI_DURUMLARI>;
  IsSynthetic: boolean;
}

export interface Space {
  SpaceID: string;
  SpaceName: string;
  SpaceType: AlanTuru;
  /** Aynı anda satılabilen birim: kabin, koltuk ya da oda sayısı */
  SellableUnits: number;
  /** Bir birimin alabildiği en çok kişi */
  MaxPeople: number;
  Active: boolean;
}

export interface Service {
  ServiceID: string;
  ServiceName: string;
  ServiceType: HizmetTuru;
  /** Hizmetin kullandığı alan; kafe ve üyelikte null */
  SpaceID: string | null;
  Unit: Biri<typeof BIRIMLER>;
  CurrentPrice: Kurus;
  Active: boolean;
}

export interface Booking {
  BookingID: string;
  CustomerID: string;
  /** Yalnız kafe alışverişinde null */
  SpaceID: string | null;
  MembershipID: string | null;
  Channel: Biri<typeof REZERVASYON_KANALLARI>;
  CreatedAt: An;
  StartAt: An;
  /** Yalnız kafe alışverişinde null */
  EndAt: An | null;
  /** Kafe alışverişinde 0 */
  UnitsReserved: number;
  Status: RezervasyonDurumu;
  CancelledAt: An | null;
  RefundAmount: Kurus;
  RefundedAt: An | null;
}

export interface BookingItem {
  BookingItemID: string;
  BookingID: string;
  ServiceID: string;
  Quantity: number;
  UnitPriceAtSale: Kurus;
  /** Satırın toplam indirimi; üyelikle karşılanan satırda tutarın tamamı */
  DiscountAmount: Kurus;
}

/** Kafe ürününün menü bilgisi; adı ve fiyatı Services'tadır */
export interface MenuItem {
  ServiceID: string;
  Category: Biri<typeof MENU_BOLUMLERI>;
  /** Bir porsiyonun yaklaşık enerjisi, kcal */
  Calories: number;
  /** Sütünü müşteri seçer */
  MilkChoice: boolean;
  /** Virgülle ayrılmış; bildirilen alerjen yoksa null */
  Allergens: string | null;
}

/** Sütlü içecek kaleminde seçilen süt; bir kalemdeki bütün bardaklar aynı sütledir */
export interface ItemMilk {
  BookingItemID: string;
  Milk: Biri<typeof SUTLER>;
}

export interface Membership {
  MembershipID: string;
  CustomerID: string;
  ServiceID: string;
  StartAt: Gun;
  EndAt: Gun;
  PaidAt: An;
  PricePaid: Kurus;
  Status: Biri<typeof UYELIK_DURUMLARI>;
  RenewedFromID: string | null;
  CancelledAt: An | null;
  RefundAmount: Kurus;
  RefundedAt: An | null;
}

export interface Interaction {
  InteractionID: string;
  CustomerID: string;
  InteractionDate: An;
  Channel: Biri<typeof ETKILESIM_KANALLARI>;
  InteractionType: Biri<typeof ETKILESIM_TURLERI>;
  Notes: string;
}

export interface Ticket {
  TicketID: string;
  CustomerID: string;
  BookingID: string | null;
  Category: Biri<typeof TALEP_KATEGORILERI>;
  Priority: Biri<typeof ONCELIKLER>;
  Status: Biri<typeof TALEP_DURUMLARI>;
  AssignedTo: string | null;
  CreatedAt: An;
  ResolvedAt: An | null;
}

/** Davranış (RFM) segmentleri; kuralları pano.ts'te */
export const RFM_ADLARI = [
  "Şampiyonlar", "Sadık müşteriler", "Potansiyel sadıklar", "Yeni müşteriler", "Umut vadeden",
  "İlgi bekliyor", "Uyumak üzere", "Uykuda", "Risk altında", "Kaybetmemeliyiz",
] as const;
/** Kampanyanın gittiği grup: müşteri tipi ya da davranış segmenti */
export type HedefSegment = MusteriTipi | Biri<typeof RFM_ADLARI>;

export interface Campaign {
  CampaignID: string;
  CampaignName: string;
  Channel: IletisimKanali;
  /** null: bütün müşteriler */
  TargetSegment: HedefSegment | null;
  StartDate: Gun;
  EndDate: Gun;
  Budget: Kurus;
}

export interface CampaignEvent {
  EventID: string;
  CampaignID: string;
  CustomerID: string;
  EventType: Biri<typeof KAMPANYA_OLAYLARI>;
  EventDate: An;
  /** Yalnız dönüşümde dolu: kampanyanın getirdiği rezervasyon */
  BookingID: string | null;
}

/** CRM'den gönderilen kampanya e-postası; aynı kampanya bir kişiye bir kez gider */
export interface CampaignEmail {
  EmailID: string;
  CampaignID: string;
  CustomerID: string;
  Subject: string;
  Body: string;
  /** Gönderen rol */
  SentBy: string;
  MailStatus: "bekliyor" | "gönderildi" | "hata";
  CreatedAt: An;
}

export interface Consent {
  ConsentID: string;
  CustomerID: string;
  Channel: IletisimKanali;
  PermissionStatus: Biri<typeof IZIN_DURUMLARI>;
  UpdatedAt: An;
}

export interface Veri {
  customers: Customer[];
  spaces: Space[];
  services: Service[];
  menuItems: MenuItem[];
  bookings: Booking[];
  bookingItems: BookingItem[];
  itemMilks: ItemMilk[];
  memberships: Membership[];
  interactions: Interaction[];
  tickets: Ticket[];
  campaigns: Campaign[];
  campaignEvents: CampaignEvent[];
  consents: Consent[];
}

/* ---- Siteden gelen kayıtlar (veritabanında; sentetik veride boş) ---- */

export const MESAJ_DURUMLARI = ["açık", "işlemde", "çözüldü"] as const;
export type MesajDurumu = Biri<typeof MESAJ_DURUMLARI>;

export interface Contact {
  CustomerID: string;
  Email: string;
  Phone: string;
  PrivacyNoticeAt: An;
}

export interface SiteBooking {
  BookingID: string;
  /** Ziyaretçiye verilen kod: BASE-XXXXXX */
  Code: string;
  PartySize: number;
}

export interface Message {
  MessageID: string;
  /** Aynı e-postayla rezervasyonu olan müşteri; yoksa null */
  CustomerID: string | null;
  FullName: string;
  Email: string;
  Subject: string;
  Body: string;
  Status: MesajDurumu;
  AssignedTo: string | null;
  MailStatus: "bekliyor" | "gönderildi" | "hata" | "kapalı";
  PrivacyNoticeAt: An;
  CreatedAt: An;
  ResolvedAt: An | null;
}

/** CRM'den müşteriye e-postayla gönderilen cevap */
export interface MessageReply {
  ReplyID: string;
  MessageID: string;
  Body: string;
  /** Cevabı yazan rol */
  SentBy: string;
  MailStatus: "bekliyor" | "gönderildi" | "hata";
  CreatedAt: An;
}

/** Kullanılan içecek hakkı */
export interface RewardRedemption {
  RedemptionID: string;
  CustomerID: string;
  ServiceID: string;
  RedeemedAt: An;
}

export interface CrmVerisi extends Veri {
  contacts: Contact[];
  siteBookings: SiteBooking[];
  messages: Message[];
  replies: MessageReply[];
  campaignEmails: CampaignEmail[];
  redemptions: RewardRedemption[];
}
