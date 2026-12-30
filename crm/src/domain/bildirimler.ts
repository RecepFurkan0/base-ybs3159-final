import { aralikAdi } from "./bicim.ts";
import type { An, CrmVerisi } from "./tipler.ts";

/* Çan panelindeki liste: gerçek kişilerin siteden yaptıkları. Sentetik kayıtlar bildirim üretmez.
   Liste her yüklemede kayıtlardan çıkar; ayrı bir bildirim tablosu yoktur. */

export interface BildirimKaydi {
  id: string;
  zaman: An;
  baslik: string;
  ayrinti: string;
  /** Tıklanınca açılan ekran */
  yol: "rezervasyonlar" | "destek" | "pazarlama";
  /** Birinin ilgilenmesini bekliyorsa ne beklediği */
  bekleyen: string | null;
}

const EN_COK = 30;

/** Rolün açabildiği ekranlara ait bildirimler, en yeni önce */
export function bildirimListesi(v: CrmVerisi, ekranlar: readonly string[]): BildirimKaydi[] {
  const l: BildirimKaydi[] = [];
  const kisi = new Map(v.customers.filter((c) => !c.IsSynthetic).map((c) => [c.CustomerID, c.DisplayName]));
  const alan = new Map(v.spaces.map((s) => [s.SpaceID, s.SpaceName]));
  const site = new Set(v.siteBookings.map((s) => s.BookingID));
  for (const b of v.bookings) {
    if (!site.has(b.BookingID)) continue;
    const ne = `${(b.SpaceID && alan.get(b.SpaceID)) || "Kafe"}, ${aralikAdi(b.StartAt, b.EndAt)}`;
    const ad = kisi.get(b.CustomerID) ?? "Müşteri";
    l.push({ id: b.BookingID, zaman: b.CreatedAt, yol: "rezervasyonlar", baslik: `${ad} rezervasyon yaptı`, ayrinti: ne, bekleyen: b.Status === "beklemede" ? "Onay bekliyor" : null });
    if (b.Status === "iptal" && b.CancelledAt) l.push({ id: `${b.BookingID}-iptal`, zaman: b.CancelledAt, yol: "rezervasyonlar", baslik: `${ad} adına rezervasyon iptal edildi`, ayrinti: ne, bekleyen: null });
  }
  for (const m of v.messages) l.push({ id: m.MessageID, zaman: m.CreatedAt, yol: "destek", baslik: `${m.FullName} mesaj yazdı`, ayrinti: m.Subject, bekleyen: m.Status === "açık" ? "Cevap bekliyor" : null });
  for (const c of v.consents) {
    const ad = kisi.get(c.CustomerID);
    if (ad === undefined || c.Channel !== "e-posta") continue;
    const izinli = c.PermissionStatus === "izinli";
    l.push({ id: `${c.ConsentID}-${c.PermissionStatus}`, zaman: c.UpdatedAt, yol: "pazarlama", baslik: izinli ? `${ad} kampanya listesine katıldı` : `${ad} kampanya listesinden çıktı`, ayrinti: izinli ? "Artık kampanya e-postası alabilir" : "Artık kampanya e-postası gitmez", bekleyen: null });
  }
  return l.filter((b) => ekranlar.includes(b.yol)).sort((a, b) => (a.zaman < b.zaman ? 1 : a.zaman > b.zaman ? -1 : 0)).slice(0, EN_COK);
}

/** `goruldu`: panel son açıldığında listedeki en yeni kaydın anı; hiç açılmadıysa null */
export const yeniMi = (b: BildirimKaydi, goruldu: An | null) => goruldu === null || b.zaman > goruldu;
