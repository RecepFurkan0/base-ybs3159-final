import type { Booking, RezervasyonDurumu, Space } from "./tipler.ts";

/* Canlı Kat Planı: rezervasyonları tek tek kabin, koltuk ve odalara yerleştirir.
   Kayıtlarda hangi kabin ya da odanın verildiği yazmaz, yalnız kaç birim tutulduğu yazar.
   Bu yüzden yer numaraları temsilidir: aynı veri her zaman aynı yerleşimi verir ve
   hiçbir an kapasite aşılmaz (alanın satılabilir birimi o an tutulan birimden azsa yerleşim de taşar). */

const SAAT = 3_600_000;
/** Plan üstünde birim birim çizilen alanlar: PODS, FOCUS ve MEET (2, 4, 8, 12 kişilik) */
export const BIRIMLI_ALANLAR = ["SP1", "SP2", "SP5", "SP3", "SP4", "SP6"] as const;

export type BirimDurumu = "dolu" | "bekliyor";
export const birimDurumu = (d: RezervasyonDurumu): BirimDurumu | null =>
  d === "beklemede" ? "bekliyor" : d === "onaylandı" || d === "check-in" || d === "tamamlandı" ? "dolu" : null;

interface Aralik { b: Booking; bas: number; bit: number }
export interface Yerlesim {
  /** BookingID -> o rezervasyonun tuttuğu birim numaraları (0'dan başlar) */
  birimler: Map<string, number[]>;
  /** Yer bulunamayan rezervasyonlar: kapasiteyi aşan kayıt varsa burada görünür */
  tasan: string[];
}

/** Basit ve sabit karışım: aynı kimlik her zaman aynı başlangıç birimini verir, kayıtlar plana yayılır. */
function karistir(metin: string, n: number): number {
  let h = 2166136261;
  for (const c of metin) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  return h % n;
}

/**
 * Her alanda rezervasyonları başlangıç sırasıyla gezer ve o an boş olan birimlere koyar.
 * Grup aynı masada yan yana oturabiliyorsa yan yana konur. İptal edilenler yer tutmaz.
 */
export function yerlestir(bookings: readonly Booking[], spaces: readonly Space[]): Yerlesim {
  const birimler = new Map<string, number[]>();
  const tasan: string[] = [];
  for (const alan of spaces) {
    const n = alan.SellableUnits;
    const sira: Aralik[] = bookings
      .filter((b) => b.SpaceID === alan.SpaceID && b.EndAt !== null && b.UnitsReserved > 0 && b.Status !== "iptal")
      .map((b) => ({ b, bas: Date.parse(b.StartAt), bit: Date.parse(b.EndAt!) }))
      .sort((x, y) => x.bas - y.bas || (x.b.CreatedAt < y.b.CreatedAt ? -1 : x.b.CreatedAt > y.b.CreatedAt ? 1 : 0) || (x.b.BookingID < y.b.BookingID ? -1 : 1));
    const bosaliyor = new Array<number>(n).fill(-Infinity);
    for (const { b, bas, bit } of sira) {
      const ilk = karistir(b.BookingID, n);
      const bos = (u: number) => bosaliyor[u]! <= bas;
      const gerek = Math.min(b.UnitsReserved, n);
      let secilen: number[] = [];
      for (let k = 0; k < n && secilen.length === 0; k++) {
        const u = (ilk + k) % n;
        if (u + gerek > n) continue;
        const dizi = Array.from({ length: gerek }, (_, i) => u + i);
        if (dizi.every(bos)) secilen = dizi;
      }
      if (secilen.length === 0) {
        for (let k = 0; k < n && secilen.length < gerek; k++) if (bos((ilk + k) % n)) secilen.push((ilk + k) % n);
      }
      if (secilen.length < b.UnitsReserved) tasan.push(b.BookingID);
      for (const u of secilen) bosaliyor[u] = bit;
      birimler.set(b.BookingID, secilen.sort((x, y) => x - y));
    }
  }
  return { birimler, tasan };
}

export interface BirimAni { b: Booking; durum: BirimDurumu }
export interface Anlik {
  /** SpaceID -> birim birim o anki rezervasyon; boş birim null */
  alanlar: Map<string, (BirimAni | null)[]>;
}

/** Bir günün rezervasyonları: o günle kesişen, iptal edilmemiş alan kullanımları */
export function gununKayitlari(bookings: readonly Booking[], gun: string): Booking[] {
  const bas = gunBasi(gun), bit = bas + 24 * SAAT;
  return bookings.filter((b) => b.SpaceID !== null && b.EndAt !== null && birimDurumu(b.Status) !== null && Date.parse(b.StartAt) < bit && Date.parse(b.EndAt) > bas);
}

export const gunBasi = (gun: string) => Date.parse(`${gun}T00:00:00+03:00`);

/** Verilen anda (ms) plan: hangi birimde kim var. `kayitlar` o günün kayıtlarıdır. */
export function anlik(kayitlar: readonly Booking[], spaces: readonly Space[], yerlesim: Yerlesim, t: number): Anlik {
  const alanlar = new Map<string, (BirimAni | null)[]>(spaces.map((s) => [s.SpaceID, new Array<BirimAni | null>(s.SellableUnits).fill(null)]));
  for (const b of kayitlar) {
    const durum = birimDurumu(b.Status);
    if (durum === null || Date.parse(b.StartAt) > t || Date.parse(b.EndAt!) <= t) continue;
    const liste = alanlar.get(b.SpaceID!);
    if (!liste) continue;
    for (const u of yerlesim.birimler.get(b.BookingID) ?? []) if (u < liste.length) liste[u] = { b, durum };
  }
  return { alanlar };
}

/** Günün 24 saatinin her birinde dolu ya da onay bekleyen birim sayısı (saat başındaki an) */
export function saatlikDoluluk(kayitlar: readonly Booking[], gun: string): number[] {
  const bas = gunBasi(gun);
  return Array.from({ length: 24 }, (_, h) => {
    const t = bas + h * SAAT;
    let n = 0;
    for (const b of kayitlar) if (Date.parse(b.StartAt) <= t && Date.parse(b.EndAt!) > t) n += b.UnitsReserved;
    return n;
  });
}

/**
 * Planın en canlı göründüğü an: kabin, masa ve odaların her birinin doluluk oranı toplandığında en yüksek saat.
 * Yalnız koltuk saatine bakılsaydı 100 koltuk 17 odayı bastırırdı. Boş veride null.
 */
export function enYogunAn(bookings: readonly Booking[], spaces: readonly Space[]): { gun: string; saat: number } | null {
  const kapasite = new Map(spaces.map((s) => [s.SpaceID, s.SellableUnits]));
  const gunler = new Map<string, Booking[]>();
  for (const b of bookings) {
    if (b.SpaceID === null || !kapasite.has(b.SpaceID) || b.EndAt === null || birimDurumu(b.Status) === null) continue;
    for (let t = Date.parse(b.StartAt); t < Date.parse(b.EndAt); t += 24 * SAAT) {
      const g = new Date(t + 3 * SAAT).toISOString().slice(0, 10);
      const l = gunler.get(g) ?? [];
      if (l.at(-1) !== b) l.push(b);
      gunler.set(g, l);
    }
  }
  let en: { gun: string; saat: number; puan: number } | null = null;
  for (const [gun, l] of gunler) {
    const bas = gunBasi(gun);
    for (let h = 0; h < 24; h++) {
      const t = bas + h * SAAT;
      const dolu = new Map<string, number>();
      for (const b of l) if (Date.parse(b.StartAt) <= t && t < Date.parse(b.EndAt!)) dolu.set(b.SpaceID!, (dolu.get(b.SpaceID!) ?? 0) + b.UnitsReserved);
      let puan = 0;
      for (const [id, n] of dolu) puan += Math.min(1, n / kapasite.get(id)!);
      if (en === null || puan > en.puan || (puan === en.puan && gun > en.gun)) en = { gun, saat: h, puan };
    }
  }
  return en && { gun: en.gun, saat: en.saat };
}
