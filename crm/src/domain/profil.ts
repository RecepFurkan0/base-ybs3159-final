import { musteriSatirlari, rfmSatirlari, segmentAdi, type MusteriSatiri, type PanoSegmenti, type PanoVerisi, type RfmSatiri } from "./pano.ts";
import type { An, Contact, Customer, Kurus, Membership } from "./tipler.ts";

/* Müşteri profili: bir kişinin bütün kayıtları tek yerde. Rolün görmediği tablolar sunucudan boş gelir. */

export type OlayTuru = "rezervasyon" | "kafe" | "destek" | "mesaj" | "görüşme" | "üyelik" | "içecek";
export interface ProfilOlayi {
  id: string;
  an: An;
  tur: OlayTuru;
  baslik: string;
  ayrinti: string;
  /** Yalnız rezervasyon, kafe ve üyelikte; parayı görmeyen rolde ekranda yazılmaz */
  tutar: Kurus | null;
}

export interface Profil {
  musteri: Customer;
  segment: PanoSegmenti;
  iletisim: Contact | null;
  izinler: { kanal: string; izinli: boolean }[];
  uyelik: Membership | null;
  uyelikAdi: string | null;
  /** Ziyaret, harcama, yıldız ve içecek: Müşteriler listesiyle aynı hesap */
  ozet: MusteriSatiri;
  /** Bugün itibarıyla davranış segmenti; o güne kadar hiç gelmediyse null */
  rfm: RfmSatiri | null;
  acikTalep: number;
  /** En yeni önce */
  olaylar: ProfilOlayi[];
}

const ilkBuyuk = (s: string) => s.charAt(0).toLocaleUpperCase("tr-TR") + s.slice(1);

export function musteriProfili(v: PanoVerisi, id: string): Profil | null {
  const d = v.veri;
  const musteri = d.customers.find((c) => c.CustomerID === id);
  if (!musteri) return null;
  const hizmet = new Map(d.services.map((h) => [h.ServiceID, h.ServiceName]));
  const rez = v.rez.filter((r) => r.musteri === id);
  const uyelikler = d.memberships.filter((m) => m.CustomerID === id);
  const talepler = d.tickets.filter((t) => t.CustomerID === id);
  const mesajlar = d.messages.filter((m) => m.CustomerID === id);
  const icecekler = d.redemptions.filter((x) => x.CustomerID === id);
  const ozet = musteriSatirlari({ ...v, rez, veri: { ...d, customers: [{ ...musteri, Status: "aktif" }] } }, null)[0]!;
  const uyelik = uyelikler.find((m) => m.Status === "aktif") ?? null;

  const olaylar: ProfilOlayi[] = [
    ...rez.map((r): ProfilOlayi => ({ id: r.b.BookingID, an: r.b.StartAt, tur: r.alanId === null ? "kafe" : "rezervasyon", baslik: r.alanId === null ? "Kafe alışverişi" : r.alan, ayrinti: r.alanId === null ? "" : r.durum, tutar: r.tutar })),
    ...talepler.map((t): ProfilOlayi => ({ id: t.TicketID, an: t.CreatedAt, tur: "destek", baslik: `Destek: ${t.Category}`, ayrinti: ilkBuyuk(t.Status), tutar: null })),
    ...mesajlar.map((m): ProfilOlayi => ({ id: m.MessageID, an: m.CreatedAt, tur: "mesaj", baslik: `Site mesajı: ${m.Subject}`, ayrinti: ilkBuyuk(m.Status), tutar: null })),
    ...d.interactions.filter((x) => x.CustomerID === id).map((x): ProfilOlayi => ({ id: x.InteractionID, an: x.InteractionDate, tur: "görüşme", baslik: `${ilkBuyuk(x.InteractionType)}, ${x.Channel}`, ayrinti: x.Notes, tutar: null })),
    ...uyelikler.map((m): ProfilOlayi => ({ id: m.MembershipID, an: m.PaidAt, tur: "üyelik", baslik: `Üyelik: ${hizmet.get(m.ServiceID) ?? m.ServiceID}`, ayrinti: ilkBuyuk(m.Status), tutar: m.PricePaid })),
    ...icecekler.map((x): ProfilOlayi => ({ id: x.RedemptionID, an: x.RedeemedAt, tur: "içecek", baslik: `İkram: ${hizmet.get(x.ServiceID) ?? x.ServiceID}`, ayrinti: "", tutar: null })),
  ].sort((a, b) => Date.parse(b.an) - Date.parse(a.an));

  return {
    musteri,
    segment: segmentAdi(musteri.CustomerType),
    iletisim: d.contacts.find((c) => c.CustomerID === id) ?? null,
    izinler: d.consents.filter((c) => c.CustomerID === id).map((c) => ({ kanal: c.Channel, izinli: c.PermissionStatus === "izinli" })),
    uyelik,
    uyelikAdi: uyelik && (hizmet.get(uyelik.ServiceID) ?? uyelik.ServiceID),
    ozet,
    rfm: rfmSatirlari(v, null).find((x) => x.id === id) ?? null,
    acikTalep: talepler.filter((t) => t.Status === "açık" || t.Status === "işlemde").length + mesajlar.filter((m) => m.Status !== "çözüldü").length,
    olaylar,
  };
}
