import { ALANLAR, HIZMETLER, MENU } from "../src/data/katalog.ts";
import type { Booking, Customer, Veri } from "../src/domain/tipler.ts";

const an = (gun: string, saat: string) => `${gun}T${saat}:00+03:00`;

const musteri = (no: number, tip: Customer["CustomerType"], kanal: Customer["AcquisitionChannel"], gun: string): Customer => ({
  CustomerID: `C${no}`,
  DisplayName: `Müşteri ${String(no).padStart(4, "0")}`,
  CustomerType: tip,
  AcquisitionChannel: kanal,
  CreatedAt: an(gun, "10:00"),
  Status: "aktif",
  IsSynthetic: true,
});

const rezervasyon = (x: Pick<Booking, "BookingID" | "CustomerID" | "SpaceID" | "CreatedAt" | "StartAt" | "EndAt" | "Status"> & Partial<Booking>): Booking => ({
  MembershipID: null,
  Channel: "site",
  UnitsReserved: 1,
  CancelledAt: null,
  RefundAmount: 0,
  RefundedAt: null,
  ...x,
});

/** docs/kpi-sozlugu.md bölüm 6'daki elle kontrol örneği. Her çağrı yeni kopya verir. */
export const ornekVeri = (): Veri => ({
  spaces: structuredClone(ALANLAR),
  services: structuredClone(HIZMETLER),
  menuItems: structuredClone(MENU),
  customers: [
    musteri(1, "öğrenci", "kampüs", "2026-11-01"),
    musteri(2, "freelancer", "instagram", "2026-11-02"),
    musteri(3, "topluluk", "topluluk", "2026-10-05"),
    musteri(4, "öğrenci", "tavsiye", "2026-11-05"),
    musteri(5, "öğrenci", "site", "2026-11-15"),
  ],
  bookings: [
    rezervasyon({ BookingID: "B1", CustomerID: "C1", SpaceID: "SP2", CreatedAt: an("2026-11-02", "12:00"), StartAt: an("2026-11-03", "06:00"), EndAt: an("2026-11-04", "06:00"), Status: "tamamlandı" }),
    rezervasyon({ BookingID: "B2", CustomerID: "C1", SpaceID: "SP1", CreatedAt: an("2026-11-08", "12:00"), StartAt: an("2026-11-10", "10:00"), EndAt: an("2026-11-10", "15:00"), Status: "tamamlandı" }),
    rezervasyon({ BookingID: "B3", CustomerID: "C2", SpaceID: "SP1", CreatedAt: an("2026-11-10", "12:00"), StartAt: an("2026-11-12", "12:00"), EndAt: an("2026-11-12", "14:00"), Status: "iptal", CancelledAt: an("2026-11-11", "20:00") }),
    rezervasyon({ BookingID: "B4", CustomerID: "C3", SpaceID: "SP3", CreatedAt: an("2026-10-10", "12:00"), StartAt: an("2026-10-15", "18:00"), EndAt: an("2026-10-15", "19:00"), Status: "tamamlandı" }),
    rezervasyon({ BookingID: "B5", CustomerID: "C4", SpaceID: "SP1", CreatedAt: an("2026-11-17", "12:00"), StartAt: an("2026-11-18", "18:00"), EndAt: an("2026-11-18", "20:00"), Status: "no-show" }),
    rezervasyon({ BookingID: "B6", CustomerID: "C5", SpaceID: "SP2", CreatedAt: an("2026-11-19", "15:00"), StartAt: an("2026-11-20", "12:00"), EndAt: an("2026-11-20", "18:00"), Status: "tamamlandı", MembershipID: "M1" }),
  ],
  bookingItems: [
    { BookingItemID: "BI1", BookingID: "B1", ServiceID: "SV05", Quantity: 1, UnitPriceAtSale: 20000, DiscountAmount: 0 },
    { BookingItemID: "BI2", BookingID: "B2", ServiceID: "SV01", Quantity: 5, UnitPriceAtSale: 6000, DiscountAmount: 0 },
    { BookingItemID: "BI3", BookingID: "B3", ServiceID: "SV01", Quantity: 2, UnitPriceAtSale: 6000, DiscountAmount: 2000 },
    { BookingItemID: "BI4", BookingID: "B4", ServiceID: "SV06", Quantity: 1, UnitPriceAtSale: 20000, DiscountAmount: 5000 },
    { BookingItemID: "BI5", BookingID: "B5", ServiceID: "SV01", Quantity: 2, UnitPriceAtSale: 6000, DiscountAmount: 0 },
    { BookingItemID: "BI6", BookingID: "B6", ServiceID: "SV04", Quantity: 1, UnitPriceAtSale: 8000, DiscountAmount: 8000 },
  ],
  itemMilks: [],
  memberships: [
    { MembershipID: "M1", CustomerID: "C5", ServiceID: "SV16", StartAt: "2026-11-19", EndAt: "2026-12-18", PaidAt: an("2026-11-19", "14:00"), PricePaid: 120000, Status: "aktif", RenewedFromID: null, CancelledAt: null, RefundAmount: 0, RefundedAt: null },
  ],
  interactions: [
    { InteractionID: "I1", CustomerID: "C5", InteractionDate: an("2026-11-18", "11:00"), Channel: "telefon", InteractionType: "soru", Notes: "Üyelik koşullarını sordu." },
  ],
  tickets: [
    { TicketID: "T1", CustomerID: "C1", BookingID: "B2", Category: "gürültü", Priority: "orta", Status: "çözüldü", AssignedTo: "Çalışan 1", CreatedAt: an("2026-11-10", "15:00"), ResolvedAt: an("2026-11-10", "17:30") },
  ],
  campaigns: [
    { CampaignID: "K1", CampaignName: "Vize haftası", Channel: "instagram", TargetSegment: "öğrenci", StartDate: "2026-11-01", EndDate: "2026-11-15", Budget: 150000 },
  ],
  campaignEvents: [
    { EventID: "E1", CampaignID: "K1", CustomerID: "C1", EventType: "tıklama", EventDate: an("2026-11-02", "11:00"), BookingID: null },
    { EventID: "E2", CampaignID: "K1", CustomerID: "C1", EventType: "dönüşüm", EventDate: an("2026-11-02", "12:00"), BookingID: "B1" },
  ],
  consents: [
    { ConsentID: "R1", CustomerID: "C1", Channel: "instagram", PermissionStatus: "izinli", UpdatedAt: an("2026-11-01", "10:05") },
    { ConsentID: "R2", CustomerID: "C2", Channel: "e-posta", PermissionStatus: "izinsiz", UpdatedAt: an("2026-11-02", "10:05") },
  ],
});
