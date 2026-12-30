import type { Booking, Membership, RewardRedemption, Ticket, Veri } from "../domain/tipler.ts";
import { ikramlar } from "./ikram.ts";
import { SEED } from "./uretici.ts";

/* Sentetik veri DONEM_SONU'na kadar bir kez, sabit tohumla üretilir. Bu dosya onu verilen anda ikiye böler:
   o ana kadar yaşananlar veritabanına yazılır, kalanlar sıraya girer. Vakti gelen olayı sunucu işler
   (backend/lib/akis.js), böylece CRM'in tarihi kendiliğinden ilerler ve elle yapılan değişiklikler korunur. */

/** Üretilen kayıtlar ve onlardan türeyen ikram içecekler */
export type AkisVerisi = Veri & { redemptions: RewardRedemption[] };

export interface AkisOlayi {
  Sira: number;
  Zaman: string;
  Tablo: keyof AkisVerisi;
  Kimlik: string;
  /** Olaydan önceki durum; null ise kayıt bu olayla doğar */
  Onceki: string | null;
  /** Kaydın olaydan sonraki hali */
  Satir: Record<string, unknown>;
}

const DK = 60_000;
const SAAT = 60 * DK;
const GUN = 24 * SAAT;
const ms = (an: string) => Date.parse(an);
const yaz = (t: number) => `${new Date(t + 3 * SAAT).toISOString().slice(0, 19)}+03:00`;
/** Kimlikten türeyen sabit sayı: aynı kayıt her zaman aynı seçimi alır */
const karma = (id: string) => [...id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** Bir kaydın hayatındaki an ve o andan sonraki hali, zaman sırasıyla */
type Evre = [an: number, satir: object];

function rezervasyonEvreleri(b: Booking): Evre[] {
  const kayit = ms(b.CreatedAt), bas = ms(b.StartAt), bit = b.EndAt === null ? bas : ms(b.EndAt);
  const bos = { CancelledAt: null, RefundAmount: 0, RefundedAt: null };
  const son: Evre[] = [];
  // Siteden gelen rezervasyon bir süre onay bekler
  const onay = kayit + (1 + (karma(b.BookingID) % 5)) * SAAT;
  const ust = b.CancelledAt === null ? bas : ms(b.CancelledAt);
  if (b.Channel === "kapıdan") son.push([kayit, { ...b, ...bos, Status: b.EndAt === null ? "tamamlandı" : "check-in" }]);
  else if (b.Channel === "site" && onay < ust) son.push([kayit, { ...b, ...bos, Status: "beklemede" }], [onay, { ...b, ...bos, Status: "onaylandı" }]);
  else son.push([kayit, { ...b, ...bos, Status: "onaylandı" }]);

  const iadesiz = { ...b, RefundAmount: 0, RefundedAt: null };
  if (b.Status === "iptal") son.push([ms(b.CancelledAt!), iadesiz]);
  else if (b.Status === "no-show") son.push([bit, iadesiz]);
  else if (b.Status === "tamamlandı" && b.EndAt !== null) {
    if (b.Channel !== "kapıdan") son.push([bas, { ...iadesiz, Status: "check-in" }]);
    son.push([bit, iadesiz]);
  } else if (b.Status === "check-in" && b.Channel !== "kapıdan") son.push([bas, iadesiz]);
  if (b.RefundedAt !== null) son.push([ms(b.RefundedAt), b]);
  return son;
}

function uyelikEvreleri(m: Membership): Evre[] {
  const son: Evre[] = [[ms(m.PaidAt), { ...m, Status: "aktif", CancelledAt: null, RefundAmount: 0, RefundedAt: null }]];
  if (m.CancelledAt !== null) {
    son.push([ms(m.CancelledAt), { ...m, RefundAmount: 0, RefundedAt: null }]);
    if (m.RefundedAt !== null) son.push([ms(m.RefundedAt), m]);
  } else son.push([ms(`${m.EndAt}T00:00:00+03:00`) + GUN, { ...m, Status: "sona erdi" }]);
  return son;
}

function talepEvreleri(t: Ticket, simdi: number): Evre[] {
  const acilis = ms(t.CreatedAt), k = karma(t.TicketID);
  const kisi = t.AssignedTo ?? `Çalışan ${1 + (k % 4)}`;
  let cozum = t.ResolvedAt === null ? Infinity : ms(t.ResolvedAt);
  // Bölme anında ekranda açık talep de olsun: son üç haftanın bir kısmı ilerideki günlerde çözülür
  const bekleyen = acilis <= simdi && simdi - acilis < 21 * GUN && k % 100 < 35;
  if (bekleyen) cozum = simdi + (1 + (k % 12)) * GUN;
  // Bekleyenlerin bir kısmına henüz kimse bakmamıştır
  const ilgi = bekleyen && k % 100 < 12 ? cozum - 12 * SAAT : acilis + (2 + (k % 22)) * SAAT;
  const son: Evre[] = [[acilis, { ...t, Status: "açık", AssignedTo: null, ResolvedAt: null }]];
  if (ilgi < cozum) son.push([ilgi, { ...t, Status: "işlemde", AssignedTo: kisi, ResolvedAt: null }]);
  if (cozum !== Infinity) {
    const cozuldu = { ...t, AssignedTo: kisi, ResolvedAt: yaz(cozum) };
    son.push([cozum, { ...cozuldu, Status: "çözüldü" }], [cozum + 7 * GUN, { ...cozuldu, Status: "kapandı" }]);
  }
  return son;
}

export function akisaBol(uretilen: Veri, an: string): { simdiki: AkisVerisi; akis: AkisOlayi[] } {
  const veri: AkisVerisi = { ...uretilen, redemptions: ikramlar(uretilen.bookings, SEED) };
  const simdi = ms(an);
  const rezervasyon = new Map(veri.bookings.map((b) => [b.BookingID, ms(b.CreatedAt)]));
  const tek = (alan: string) => (x: object): Evre[] => [[ms((x as Record<string, string>)[alan]!), x]];
  const kalemAni = new Map(veri.bookingItems.map((x) => [x.BookingItemID, rezervasyon.get(x.BookingID)!]));
  const evreler: Partial<Record<keyof AkisVerisi, (x: never) => Evre[]>> = {
    customers: tek("CreatedAt"),
    consents: tek("UpdatedAt"),
    interactions: tek("InteractionDate"),
    campaignEvents: tek("EventDate"),
    bookingItems: (x: Veri["bookingItems"][number]) => [[rezervasyon.get(x.BookingID)!, x]],
    itemMilks: (x: Veri["itemMilks"][number]) => [[kalemAni.get(x.BookingItemID)!, x]],
    bookings: rezervasyonEvreleri,
    memberships: uyelikEvreleri,
    tickets: (t: Ticket) => talepEvreleri(t, simdi),
    redemptions: tek("RedeemedAt"),
  };
  // Alan, hizmet, menü ve kampanya planı baştan bellidir; sıraya girmez
  const simdiki = { ...veri } as Record<keyof AkisVerisi, object[]>;
  const akis: (Omit<AkisOlayi, "Sira" | "Zaman"> & { t: number })[] = [];
  for (const [Tablo, evre] of Object.entries(evreler) as [keyof AkisVerisi, (x: object) => Evre[]][]) {
    simdiki[Tablo] = [];
    for (const kayit of veri[Tablo]) {
      const Kimlik = Object.values(kayit)[0] as string;
      let onceki: object | null = null;
      let yasanan: object | null = null;
      for (const [t, satir] of evre(kayit)) {
        if (t <= simdi) yasanan = satir;
        else akis.push({ t, Tablo, Kimlik, Onceki: onceki === null ? null : ((onceki as { Status?: string }).Status ?? ""), Satir: satir as Record<string, unknown> });
        onceki = satir;
      }
      if (yasanan) simdiki[Tablo].push(yasanan);
    }
  }
  akis.sort((a, b) => a.t - b.t);
  return { simdiki: simdiki as unknown as AkisVerisi, akis: akis.map(({ t, ...o }, i) => ({ Sira: i + 1, Zaman: yaz(t), ...o })) };
}
