import { gunu } from "./kurallar.ts";
import { gunSayisi, type Filtre, type KpiVerisi } from "./kpi.ts";
import { EDINIM_KANALLARI } from "./tipler.ts";
import type { Customer, Gun, Kurus } from "./tipler.ts";

/* Analitik ekranının hesapları (gereksinimler AN-1, AN-2, AN-3). */

const icinde = (g: Gun, bas: Gun, bit: Gun) => g >= bas && g <= bit;

/**
 * Müşteri başına net gelir: kullanım gelirleri + üyelik ödemeleri − dönemde yapılan iadeler.
 * Genel Bakış'taki net gelirle aynı kural (sözlük 2.1); toplamı ona eşittir.
 */
export function musteriGeliri(v: KpiVerisi, bas: Gun, bit: Gun): Map<string, Kurus> {
  const m = new Map<string, Kurus>();
  const ekle = (id: string, x: Kurus) => x !== 0 && m.set(id, (m.get(id) ?? 0) + x);
  const topla = (g: Map<string, Kurus>) => [...g.values()].reduce((t, x) => t + x, 0);
  for (const k of v.kullanimlar) {
    if (icinde(k.gun, bas, bit)) ekle(k.b.CustomerID, topla(k.gelir));
    if (k.iadeGunu !== null && icinde(k.iadeGunu, bas, bit)) ekle(k.b.CustomerID, -topla(k.iade));
  }
  for (const u of v.veri.memberships) {
    if (icinde(gunu(u.PaidAt), bas, bit)) ekle(u.CustomerID, u.PricePaid);
    if (u.RefundedAt !== null && icinde(gunu(u.RefundedAt), bas, bit)) ekle(u.CustomerID, -u.RefundAmount);
  }
  return m;
}

// ---- AN-1: davranıştan hesaplanan segmentler (RFM) ----
export const SEGMENTLER = ["yeni", "sadık", "düzenli", "kaybedilmek üzere", "kaybedildi", "henüz gelmedi"] as const;
export type Segment = (typeof SEGMENTLER)[number];

export const SEGMENT_KURALI: Record<Segment, string> = {
  yeni: "İlk ücretli kullanımı son 30 günde",
  "sadık": "Son 30 günde geldi ve son 90 günde en az 6 ücretli kullanım",
  "düzenli": "Son 30 günde geldi, sadık eşiğinin altında",
  "kaybedilmek üzere": "Son ücretli kullanımı 31–90 gün önce",
  kaybedildi: "Son ücretli kullanımı 90 günden eski",
  "henüz gelmedi": "Kaydı var, hiç ücretli kullanımı yok",
};

export interface MusteriOzeti {
  musteri: Customer;
  segment: Segment;
  sonGelis: Gun | null;
  /** Son ücretli kullanımdan bugüne geçen gün */
  gecenGun: number | null;
  /** Son 90 gündeki ücretli kullanım */
  siklik: number;
  /** Bütün kayıtlardaki net harcama */
  harcama: Kurus;
}

/** Her müşteri tek bir segmentte: kurallar SEGMENTLER sırasıyla denenir, ilk uyan kazanır */
export function segmentle(v: KpiVerisi, bugun: Gun, veriBasi: Gun): MusteriOzeti[] {
  const son = new Map<string, Gun>();
  const siklik = new Map<string, number>();
  for (const k of v.kullanimlar) {
    if (!k.ucretli || k.gun > bugun) continue;
    const id = k.b.CustomerID;
    if ((son.get(id) ?? "") < k.gun) son.set(id, k.gun);
    if (gunSayisi(k.gun, bugun) <= 90) siklik.set(id, (siklik.get(id) ?? 0) + 1);
  }
  const harcama = musteriGeliri(v, veriBasi, bugun);
  return v.veri.customers.map((musteri) => {
    const id = musteri.CustomerID;
    const sonGelis = son.get(id) ?? null;
    const gecenGun = sonGelis === null ? null : gunSayisi(sonGelis, bugun) - 1;
    const ilk = v.ilkUcretli.get(id);
    const n = siklik.get(id) ?? 0;
    const segment: Segment =
      gecenGun === null ? "henüz gelmedi"
      : ilk !== undefined && gunSayisi(ilk, bugun) <= 30 ? "yeni"
      : gecenGun < 30 && n >= 6 ? "sadık"
      : gecenGun < 30 ? "düzenli"
      : gecenGun <= 90 ? "kaybedilmek üzere"
      : "kaybedildi";
    return { musteri, segment, sonGelis, gecenGun, siklik: n, harcama: harcama.get(id) ?? 0 };
  });
}

export interface SegmentSatiri {
  segment: Segment;
  kisi: number;
  /** Segmentteki müşterilerin ortalama net harcaması */
  ortalama: Kurus;
}
export function segmentOzeti(ozetler: readonly MusteriOzeti[]): SegmentSatiri[] {
  return SEGMENTLER.map((segment) => {
    const l = ozetler.filter((o) => o.segment === segment);
    return { segment, kisi: l.length, ortalama: l.length === 0 ? 0 : Math.round(l.reduce((t, o) => t + o.harcama, 0) / l.length) };
  });
}

// ---- AN-2: aylık geri dönüş (kohort) ----
export interface KohortSatiri {
  /** İlk ziyaretin ayı: "2026-03" */
  ay: string;
  kisi: number;
  /** i. eleman: ilk aydan i ay sonra yeniden gelenlerin payı. null: o ay henüz yaşanmadı */
  oranlar: (number | null)[];
}
const ayFarki = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));

export function kohortlar(v: KpiVerisi, veriBasi: Gun, bugun: Gun): KohortSatiri[] {
  const sonAy = bugun.slice(0, 7);
  const aylarKisi = new Map<string, Set<string>[]>();
  const ilkAy = new Map<string, string>();
  // Ziyaret tanımı panodakiyle aynıdır (pano.ts `ziyaret`): kohortların toplamı gelen müşteri sayısına eşittir
  const ilk = new Map<string, Gun>();
  for (const k of v.kullanimlar) if (k.bitti && (ilk.get(k.b.CustomerID) ?? "9999") > k.gun) ilk.set(k.b.CustomerID, k.gun);
  for (const [id, g] of ilk) {
    if (g < veriBasi || g > bugun) continue;
    const ay = g.slice(0, 7);
    ilkAy.set(id, ay);
    if (!aylarKisi.has(ay)) aylarKisi.set(ay, Array.from({ length: ayFarki(ay, sonAy) + 1 }, () => new Set<string>()));
  }
  for (const k of v.kullanimlar) {
    const ay = ilkAy.get(k.b.CustomerID);
    if (!k.bitti || ay === undefined || k.gun > bugun) continue;
    aylarKisi.get(ay)![ayFarki(ay, k.gun.slice(0, 7))]?.add(k.b.CustomerID);
  }
  const enUzun = ayFarki(veriBasi.slice(0, 7), sonAy) + 1;
  return [...aylarKisi.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ay, kumeler]) => {
      const kisi = kumeler[0]!.size;
      return { ay, kisi, oranlar: Array.from({ length: enUzun }, (_, i) => (i < kumeler.length ? kumeler[i]!.size / kisi : null)) };
    });
}

/** n ay sonra geri dönenlerin payı; o ayı yaşamış kohortların müşteri sayısıyla ağırlıklı. Yaşayan yoksa null. */
export function geriDonusOrtalamasi(l: readonly KohortSatiri[], n: number): number | null {
  const yasayan = l.filter((x) => (x.oranlar[n] ?? null) !== null);
  const kisi = yasayan.reduce((t, x) => t + x.kisi, 0);
  return kisi === 0 ? null : yasayan.reduce((t, x) => t + x.oranlar[n]! * x.kisi, 0) / kisi;
}

// ---- AN-3: kanal performansı (hizmet ve alan için kpi.ts) ----
export interface KanalPerformansi {
  kanal: Customer["AcquisitionChannel"];
  /** Dönemde ücretli kullanımı olan müşteri */
  aktif: number;
  netGelir: Kurus;
}
export function kanalPerformansi(v: KpiVerisi, f: Filtre): KanalPerformansi[] {
  const kanal = new Map(v.veri.customers.map((c) => [c.CustomerID, c.AcquisitionChannel]));
  const gelir = musteriGeliri(v, f.bas, f.bit);
  const aktif = new Set(v.kullanimlar.filter((k) => k.ucretli && icinde(k.gun, f.bas, f.bit)).map((k) => k.b.CustomerID));
  return EDINIM_KANALLARI.map((k) => ({
    kanal: k,
    aktif: [...aktif].filter((id) => kanal.get(id) === k).length,
    netGelir: [...gelir].filter(([id]) => kanal.get(id) === k).reduce((t, [, x]) => t + x, 0),
  }));
}

// ---- RFM puanları: yenilik (R), sıklık (F), harcama (M) ----
/** 1–5 arası beşli dilim puanı: değerden küçük olanların payına göre; eşit değerler aynı puanı alır. Büyük değer iyi kabul edilir. */
export function besliPuan(sirali: readonly number[], x: number): number {
  let kucuk = 0;
  while (kucuk < sirali.length && sirali[kucuk]! < x) kucuk++;
  return Math.min(5, Math.floor((kucuk * 5) / sirali.length) + 1);
}

export interface RfmMusteri {
  musteri: Customer;
  r: number;
  f: number;
  m: number;
  /** Son ücretli kullanımdan bugüne geçen gün */
  gecenGun: number;
  /** Bütün kayıtlardaki ücretli kullanım */
  kullanim: number;
  harcama: Kurus;
}

/** Ücretli kullanımı olan her müşteriye R, F, M puanı verir; puanlar müşteriler arasındaki beşli dilimlerdir. */
export function rfmPuanlari(v: KpiVerisi, bugun: Gun, veriBasi: Gun): RfmMusteri[] {
  const kullanim = new Map<string, number>();
  for (const k of v.kullanimlar) if (k.ucretli && k.gun <= bugun) kullanim.set(k.b.CustomerID, (kullanim.get(k.b.CustomerID) ?? 0) + 1);
  const ham = segmentle(v, bugun, veriBasi)
    .filter((o) => o.gecenGun !== null)
    .map((o) => ({ musteri: o.musteri, gecenGun: o.gecenGun!, kullanim: kullanim.get(o.musteri.CustomerID) ?? 0, harcama: o.harcama }));
  const sirala = (l: number[]) => l.sort((a, b) => a - b);
  const R = sirala(ham.map((h) => -h.gecenGun));
  const F = sirala(ham.map((h) => h.kullanim));
  const M = sirala(ham.map((h) => h.harcama));
  return ham.map((h) => ({ ...h, r: besliPuan(R, -h.gecenGun), f: besliPuan(F, h.kullanim), m: besliPuan(M, h.harcama) }));
}

export interface RfmHucresi {
  r: number;
  f: number;
  kisi: number;
  /** Hücredeki müşterilerin ortalama net harcaması */
  ortalama: Kurus;
}
/** R (sütun) × F (satır) ızgarası: 25 hücre, F 5'ten 1'e, R 1'den 5'e */
export function rfmIzgarasi(l: readonly RfmMusteri[]): RfmHucresi[] {
  const hucreler: RfmHucresi[] = [];
  for (let f = 5; f >= 1; f--) {
    for (let r = 1; r <= 5; r++) {
      const h = l.filter((x) => x.r === r && x.f === f);
      hucreler.push({ r, f, kisi: h.length, ortalama: h.length === 0 ? 0 : Math.round(h.reduce((t, x) => t + x.harcama, 0) / h.length) });
    }
  }
  return hucreler;
}
