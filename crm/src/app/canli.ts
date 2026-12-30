import { useSyncExternalStore } from "react";
import { aralikAdi } from "../domain/bicim";
import type { CrmVerisi } from "../domain/tipler";

/* Siteden gelen kayıtların menü rozetleri ve "yeni geldi" bildirimleri.
   Veri sağlayıcı her yüklemede durumu günceller; menü ve bildirim alanı buradan okur. */

export interface Bildirim {
  id: string;
  metin: string;
  /** Tıklanınca açılan ekran */
  yol: string;
}
interface Durum {
  /** Onay bekleyen site rezervasyonu */
  rezervasyon: number;
  /** Açık ya da işlemde site mesajı */
  destek: number;
  bildirimler: Bildirim[];
  /** Son yüklenen kayıtlar; çan panelinin listesi bundan çıkar */
  veri: CrmVerisi | null;
}

const BILDIRIM_SURESI = 12_000;
let durum: Durum = { rezervasyon: 0, destek: 0, bildirimler: [], veri: null };
let bilinen: { rez: Set<string>; mesaj: Set<string> } | null = null;
const dinleyenler = new Set<() => void>();
const yay = (d: Durum) => {
  durum = d;
  for (const f of dinleyenler) f();
};

/** Yeni yüklenen veriyle rozetleri günceller; ilk yüklemeden sonra gelen kayıtlar için bildirim ekler. */
export function veriGeldi(v: CrmVerisi) {
  const site = new Map(v.siteBookings.map((s) => [s.BookingID, s]));
  const rez = new Set(site.keys());
  const mesaj = new Set(v.messages.map((m) => m.MessageID));
  const yeni: Bildirim[] = [];
  if (bilinen) {
    const alan = new Map(v.spaces.map((s) => [s.SpaceID, s.SpaceName]));
    for (const b of v.bookings) {
      if (!rez.has(b.BookingID) || bilinen.rez.has(b.BookingID)) continue;
      yeni.push({ id: b.BookingID, yol: "rezervasyonlar", metin: `Yeni rezervasyon talebi: ${site.get(b.BookingID)!.Code}, ${b.SpaceID ? alan.get(b.SpaceID) : "Kafe"}, ${aralikAdi(b.StartAt, b.EndAt)}` });
    }
    for (const m of v.messages) if (!bilinen.mesaj.has(m.MessageID)) yeni.push({ id: m.MessageID, yol: "destek", metin: `Yeni mesaj: “${m.Subject}”, ${m.FullName}` });
  }
  bilinen = { rez, mesaj };
  // Bildirim tablodaki düğmelerin üstünü kapatmasın diye bir süre sonra kendiliğinden kapanır
  for (const b of yeni) window.setTimeout(() => bildirimiKapat(b.id), BILDIRIM_SURESI);
  yay({
    rezervasyon: v.bookings.filter((b) => rez.has(b.BookingID) && b.Status === "beklemede").length,
    destek: v.messages.filter((m) => m.Status !== "çözüldü").length,
    bildirimler: [...yeni, ...durum.bildirimler].slice(0, 4),
    veri: v,
  });
}

export const bildirimiKapat = (id: string) => yay({ ...durum, bildirimler: durum.bildirimler.filter((b) => b.id !== id) });

export const useCanli = () =>
  useSyncExternalStore(
    (f) => { dinleyenler.add(f); return () => dinleyenler.delete(f); },
    () => durum,
  );
