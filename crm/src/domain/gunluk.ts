import { gunu } from "./kurallar.ts";
import { dolulukBirimi, DOLULUK_ALANLARI, gunMs, type PanoVerisi, type RezSatiri } from "./pano.ts";
import type { Gun } from "./tipler.ts";

/* Günlük işleyiş hesapları: vardiya yöneticisinin panosu (rol panoları, Furkan 2026-12-17).
   Gün, BASE saatiyle (İstanbul) takvim günüdür. */

const SAAT = 3_600_000;

/** O gün başlayan alan rezervasyonları; iptal ve kafe alışverişi yok. Saate göre sıralı. */
export function gunGelisleri(v: PanoVerisi, gun: Gun): RezSatiri[] {
  return v.rez.filter((r) => r.tarih === gun && r.alanId !== null && r.b.Status !== "iptal").sort((a, b) => a.b.StartAt.localeCompare(b.b.StartAt));
}

export interface GunOzeti {
  /** İptal dışı alan rezervasyonu */
  gelis: number;
  /** Check-in yapmış, henüz çıkmamış */
  iceride: number;
  /** Onay bekleyen */
  beklemede: number;
  /** Gelen ya da gelecek farklı müşteri */
  musteri: number;
  /** O gün verilen ikram içecek */
  icecek: number;
}

export function gunOzeti(v: PanoVerisi, gun: Gun): GunOzeti {
  const l = gunGelisleri(v, gun);
  return {
    gelis: l.length,
    iceride: l.filter((r) => r.b.Status === "check-in").length,
    beklemede: l.filter((r) => r.b.Status === "beklemede").length,
    musteri: new Set(l.map((r) => r.musteri)).size,
    icecek: v.veri.redemptions.filter((x) => gunu(x.RedeemedAt) === gun).length,
  };
}

/** Günün her saatinde kabin ve odaların dolu payı (0–1). İptal yer tutmaz. */
export function gunlukDoluluk(v: PanoVerisi, gun: Gun): number[] {
  const birim = dolulukBirimi(v);
  const t0 = gunMs(gun);
  return Array.from({ length: 24 }, (_, h) => {
    const a = t0 + h * SAAT, b = a + SAAT;
    let dolu = 0;
    for (const r of v.rez) {
      const k = r.b;
      if (k.Status === "iptal" || k.EndAt === null || r.alanId === null || !(DOLULUK_ALANLARI as readonly string[]).includes(r.alanId)) continue;
      const s = Math.max(a, Date.parse(k.StartAt)), e = Math.min(b, Date.parse(k.EndAt));
      if (e <= s) continue;
      dolu += ((e - s) / SAAT) * k.UnitsReserved;
    }
    return birim === 0 ? 0 : dolu / birim;
  });
}

/** Pano açılınca gösterilen gün: bugün rezervasyon varsa bugün, yoksa örnek verinin son günü */
export function varsayilanGun(v: PanoVerisi, bugun: Gun, sonGun: Gun): Gun {
  return v.rez.some((r) => r.tarih === bugun && r.alanId !== null && r.b.Status !== "iptal") ? bugun : sonGun;
}
