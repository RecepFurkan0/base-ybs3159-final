import { gunEkle, gunMs, haftaGunu, PANO_BASI, PANO_BUGUN, type PanoVerisi } from "./pano.ts";
import type { Gun } from "./tipler.ts";

/* Talep tahmini (Furkan, 2026-12-17): önümüzdeki 7 günün saat saat doluluğu ve vardiya önerisi.
   Yöntem bilerek basit ve açıklanabilir: bir günün bir saati için tahmin, son 8 haftada aynı gün ve
   aynı saatte dolu olan birimlerin ortalamasıdır (mevsimsel naif ortalama). Ayrıca o güne şimdiden
   alınmış rezervasyon varsa tahmin onun altına inmez. Yöntem, son 4 haftanın her günü yalnız o günden
   önceki kayıtlarla tahmin edilerek sınanır; isabet "geçen haftanın aynısı" yöntemiyle kıyaslanır. */

const SAAT = 3_600_000;
const GUN = 24 * SAAT;

export const GRUPLAR = ["FOCUS", "PODS", "MEET"] as const;
export type Grup = (typeof GRUPLAR)[number];
export const GRUP_ADI: Record<Grup, string> = { FOCUS: "FOCUS masaları", PODS: "PODS kabinleri", MEET: "MEET odaları" };
const ALAN_GRUBU: Record<string, Grup> = { SP2: "FOCUS", SP1: "PODS", SP5: "MEET", SP3: "MEET", SP4: "MEET", SP6: "MEET" };

/** Matriste bir günün satırı: 3 grubun dolu birimi ve içerideki kişi, her biri 24 saat */
const KISI = 3;
const GENISLIK = 4 * 24;

export const GUN_ADLARI = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

/** Gün dilimleri, sitedeki rezervasyon dilimleriyle aynı */
export const DILIMLER = [
  { ad: "Gece", bas: 0 },
  { ad: "Sabah", bas: 6 },
  { ad: "Öğleden sonra", bas: 12 },
  { ad: "Akşam", bas: 18 },
] as const;

/** Varsayım: bir personel aynı anda en çok 20 kişiye hizmet verir; açık her dilimde en az 1 personel. */
export const KISI_BASINA_PERSONEL = 20;
export const personel = (kisi: number) => Math.max(1, Math.ceil(kisi / KISI_BASINA_PERSONEL));

export const HAFTA = 8;
export const SINAMA_GUNU = 28;

export interface Doluluk {
  /** Grup başına 24 saatlik dolu birim */
  birim: Record<Grup, number[]>;
  /** 24 saatlik içerideki kişi (MEET odası kapasitesiyle sayılır) */
  kisi: number[];
}

export interface Matris {
  bas: Gun;
  gunler: number;
  /** gün × GENISLIK */
  d: Float64Array;
  kapasite: Record<Grup, number>;
}

const gunNo = (bas: Gun, g: Gun) => Math.round((gunMs(g) - gunMs(bas)) / GUN);

/** Bütün kayıtların saat saat doluluğu. İptaller yer tutmaz; gelmeyenler (no-show) yeri yine tutmuştur. */
export function dolulukMatrisi(v: PanoVerisi): Matris {
  const bas = PANO_BASI;
  const t0 = gunMs(bas);
  let son = PANO_BUGUN;
  for (const r of v.rez) if (r.b.EndAt && r.tarih > son) son = r.tarih;
  const gunler = gunNo(bas, son) + 2;
  const d = new Float64Array(gunler * GENISLIK);
  const kisiBasi = new Map(v.veri.spaces.map((s) => [s.SpaceID, s.MaxPeople]));
  for (const r of v.rez) {
    const b = r.b;
    const grup = r.alanId === null ? undefined : ALAN_GRUBU[r.alanId];
    if (b.Status === "iptal" || b.EndAt === null || grup === undefined) continue;
    const s = Date.parse(b.StartAt), e = Date.parse(b.EndAt);
    const gi = GRUPLAR.indexOf(grup);
    const kisi = b.UnitsReserved * (kisiBasi.get(r.alanId!) ?? 1);
    for (let t = Math.floor((s - t0) / SAAT) * SAAT + t0; t < e; t += SAAT) {
      const pay = (Math.min(e, t + SAAT) - Math.max(s, t)) / SAAT;
      const gun = Math.floor((t - t0) / GUN), saat = Math.floor(((t - t0) % GUN) / SAAT);
      if (pay <= 0 || gun < 0 || gun >= gunler) continue;
      d[gun * GENISLIK + gi * 24 + saat]! += b.UnitsReserved * pay;
      d[gun * GENISLIK + KISI * 24 + saat]! += kisi * pay;
    }
  }
  const kapasite = { FOCUS: 0, PODS: 0, MEET: 0 };
  for (const s of v.veri.spaces) { const g = ALAN_GRUBU[s.SpaceID]; if (g) kapasite[g] += s.SellableUnits; }
  return { bas, gunler, d, kapasite };
}

/** Kayıtlardaki doluluk; matrisin dışındaki gün boş */
export function gercek(m: Matris, g: Gun): Doluluk {
  const i = gunNo(m.bas, g);
  const al = (k: number) => Array.from({ length: 24 }, (_, h) => (i < 0 || i >= m.gunler ? 0 : m.d[i * GENISLIK + k * 24 + h]!));
  return { birim: { FOCUS: al(0), PODS: al(1), MEET: al(2) }, kisi: al(KISI) };
}

const topla = (a: Doluluk, b: Doluluk, k = 1): Doluluk => ({
  birim: { FOCUS: a.birim.FOCUS.map((x, h) => x + k * b.birim.FOCUS[h]!), PODS: a.birim.PODS.map((x, h) => x + k * b.birim.PODS[h]!), MEET: a.birim.MEET.map((x, h) => x + k * b.birim.MEET[h]!) },
  kisi: a.kisi.map((x, h) => x + k * b.kisi[h]!),
});
const bos = (): Doluluk => ({ birim: { FOCUS: Array(24).fill(0), PODS: Array(24).fill(0), MEET: Array(24).fill(0) }, kisi: Array(24).fill(0) });

/** Son `hafta` haftanın aynı gününün ortalaması; kayıtların başından önceki haftalar sayılmaz. */
export function haftalikOrtalama(m: Matris, g: Gun, hafta = HAFTA): Doluluk {
  let t = bos(), n = 0;
  for (let k = 1; k <= hafta; k++) {
    const o = gunEkle(g, -7 * k);
    if (o < m.bas) break;
    if (o >= PANO_BUGUN) continue; // bugün henüz bitmedi, ortalamayı düşürür
    t = topla(t, gercek(m, o));
    n++;
  }
  if (n === 0) return t;
  return topla(bos(), t, 1 / n);
}

/** Tahmin: haftalık ortalama, şimdiden alınmış rezervasyonun altına inmez. */
export function tahminEt(m: Matris, g: Gun): Doluluk {
  const o = haftalikOrtalama(m, g);
  if (g <= PANO_BUGUN) return o;
  const k = gercek(m, g);
  const ust = (a: number[], b: number[]) => a.map((x, h) => Math.max(x, b[h]!));
  return { birim: { FOCUS: ust(o.birim.FOCUS, k.birim.FOCUS), PODS: ust(o.birim.PODS, k.birim.PODS), MEET: ust(o.birim.MEET, k.birim.MEET) }, kisi: ust(o.kisi, k.kisi) };
}

export interface TahminGunu {
  gun: Gun;
  ad: string;
  t: Doluluk;
  /** Şimdiden alınmış rezervasyon */
  kesin: Doluluk;
  /** Dilim başına en kalabalık saatteki beklenen kişi ve önerilen personel */
  dilimler: { ad: string; kisi: number; personel: number }[];
}

export function haftaTahmini(m: Matris, bas: Gun = gunEkle(PANO_BUGUN, 1), n = 7): TahminGunu[] {
  return Array.from({ length: n }, (_, i) => {
    const gun = gunEkle(bas, i);
    const t = tahminEt(m, gun);
    return {
      gun, ad: GUN_ADLARI[haftaGunu(gun)]!, t, kesin: gercek(m, gun),
      dilimler: DILIMLER.map((d) => {
        const kisi = Math.round(Math.max(...t.kisi.slice(d.bas, d.bas + 6)));
        return { ad: d.ad, kisi, personel: personel(kisi) };
      }),
    };
  });
}

/** 0–1: sapmaların toplamı ÷ gerçekleşenin toplamı, 1'den çıkarılmış (WAPE tabanlı isabet). Gerçekleşen yoksa null. */
export function isabet(tahmin: readonly number[], gerceklesen: readonly number[]): number | null {
  const g = gerceklesen.reduce((a, b) => a + b, 0);
  if (g === 0) return null;
  const sapma = tahmin.reduce((a, t, i) => a + Math.abs(t - gerceklesen[i]!), 0);
  return Math.max(0, 1 - sapma / g);
}

export interface SinamaGunu {
  gun: Gun;
  /** Günün ortalama doluluğu, 0–1 */
  gercek: number;
  tahmin: number;
  naif: number;
}
export interface Sinama {
  grup: Grup;
  gunler: SinamaGunu[];
  /** Dilim (6 saat) düzeyinde isabet: vardiya kararı bu düzeyde verilir */
  isabet: number | null;
  /** Geçen haftanın aynı günü tahmin sayılsaydı */
  naifIsabet: number | null;
}

/** Son SINAMA_GUNU günün her biri, yalnız kendinden önceki kayıtlarla tahmin edilir. */
export function sina(m: Matris, grup: Grup, bit: Gun = gunEkle(PANO_BUGUN, -1), n = SINAMA_GUNU): Sinama {
  const t: number[] = [], g: number[] = [], nf: number[] = [];
  const gunler: SinamaGunu[] = [];
  const kap = m.kapasite[grup] * 24 || 1;
  for (let i = n - 1; i >= 0; i--) {
    const gun = gunEkle(bit, -i);
    const tt = haftalikOrtalama(m, gun).birim[grup], gg = gercek(m, gun).birim[grup], nn = gercek(m, gunEkle(gun, -7)).birim[grup];
    const dilim = (x: number[]) => DILIMLER.map((d) => x.slice(d.bas, d.bas + 6).reduce((a, b) => a + b, 0));
    t.push(...dilim(tt)); g.push(...dilim(gg)); nf.push(...dilim(nn));
    const top = (x: number[]) => x.reduce((a, b) => a + b, 0) / kap;
    gunler.push({ gun, gercek: top(gg), tahmin: top(tt), naif: top(nn) });
  }
  return { grup, gunler, isabet: isabet(t, g), naifIsabet: isabet(nf, g) };
}

/** Gün ve saat başına doluluk oranı, 0–1 */
export const oran = (m: Matris, grup: Grup, x: number) => (m.kapasite[grup] === 0 ? 0 : x / m.kapasite[grup]);

/** Hafta içinde en yoğun ve en sakin dilim; gece hariç sakin dilim kampanya önerisi için */
export function enYogun(m: Matris, h: readonly TahminGunu[], grup: Grup) {
  let en = { gun: h[0]!, saat: 0, oran: -1 };
  for (const d of h) d.t.birim[grup].forEach((x, s) => { const o = oran(m, grup, x); if (o > en.oran) en = { gun: d, saat: s, oran: o }; });
  return en;
}
export function enSakinDilim(m: Matris, h: readonly TahminGunu[], grup: Grup) {
  let en = { gun: h[0]!, dilim: DILIMLER[1] as (typeof DILIMLER)[number], oran: Infinity };
  for (const d of h) for (const dl of DILIMLER.slice(1)) {
    const o = oran(m, grup, d.t.birim[grup].slice(dl.bas, dl.bas + 6).reduce((a, b) => a + b, 0) / 6);
    if (o < en.oran) en = { gun: d, dilim: dl, oran: o };
  }
  return en;
}

/** Haftanın ortalama doluluğu, 0–1 */
export function ortalamaOran(m: Matris, gunler: readonly Doluluk[], grup: Grup) {
  if (gunler.length === 0 || m.kapasite[grup] === 0) return 0;
  return gunler.reduce((a, d) => a + d.birim[grup].reduce((x, y) => x + y, 0), 0) / (m.kapasite[grup] * 24 * gunler.length);
}
