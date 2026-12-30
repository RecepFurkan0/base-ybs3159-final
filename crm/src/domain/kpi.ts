import { gunu, kalemTutari } from "./kurallar.ts";
import { ALAN_TURLERI, HIZMET_TURLERI } from "./tipler.ts";
import type { AlanTuru, Booking, Gun, HizmetTuru, Kurus, MusteriTipi, Veri } from "./tipler.ts";

/* KPI hesapları. Tanımlar docs/kpi-sozlugu.md dosyasındadır; kod ile belge çelişirse belge geçerlidir. */

export interface Filtre {
  bas: Gun;
  /** Dahil */
  bit: Gun;
  segment: MusteriTipi | null;
  hizmet: HizmetTuru | null;
}

interface Kullanim {
  b: Booking;
  gun: Gun;
  tip: MusteriTipi;
  turler: Set<HizmetTuru>;
  /** Hizmet türüne göre kalem tutarı ve düşülecek iade; yalnız gelire giren kullanımda dolu */
  gelir: Map<HizmetTuru, Kurus>;
  iade: Map<HizmetTuru, Kurus>;
  iadeGunu: Gun | null;
  bitti: boolean;
  ucretli: boolean;
}

/** Kayıtların bir kez birleştirilmiş hali; filtre değişince yeniden kurulmaz. */
export interface KpiVerisi {
  veri: Veri;
  kullanimlar: Kullanim[];
  tipler: Map<string, MusteriTipi>;
  /** Müşterinin bütün geçmişindeki ilk ücretli kullanımın günü */
  ilkUcretli: Map<string, Gun>;
}

export interface Oran {
  pay: number;
  payda: number;
}
/** Payda sıfırsa null: "Hesaplanamaz" */
export const oran = ({ pay, payda }: Oran): number | null => (payda === 0 ? null : pay / payda);

export interface Doluluk extends Oran {
  alan: AlanTuru;
}
export interface Kpi {
  kullanimGeliri: Kurus;
  uyelikGeliri: Kurus;
  iade: Kurus;
  netGelir: Kurus;
  kullanim: number;
  aktif: number;
  yeni: number;
  tekrar: Oran;
  musteriBasi: Oran;
  /** null: seçilen hizmet türünde doluluk uygulanmaz (kafe) */
  doluluk: Doluluk[] | null;
  iptal: number;
  noShow: number;
  rezervasyon: number;
}

/** İadeyi kalemlere tutarları oranında böler; yuvarlamadan artan kuruş en yüksek tutarlı kaleme yazılır. */
export function iadeyiDagit(iade: Kurus, tutarlar: readonly Kurus[]): Kurus[] {
  const toplam = tutarlar.reduce((t, x) => t + x, 0);
  if (toplam === 0) return tutarlar.map(() => 0);
  const paylar = tutarlar.map((x) => Math.floor((iade * x) / toplam));
  const enYuksek = tutarlar.indexOf(Math.max(...tutarlar));
  paylar[enYuksek]! += iade - paylar.reduce((t, x) => t + x, 0);
  return paylar;
}

export function kpiVerisi(veri: Veri): KpiVerisi {
  const tipler = new Map(veri.customers.map((c) => [c.CustomerID, c.CustomerType]));
  const turu = new Map(veri.services.map((s) => [s.ServiceID, s.ServiceType]));
  const kalemler = new Map<string, Veri["bookingItems"]>();
  for (const k of veri.bookingItems) {
    const l = kalemler.get(k.BookingID);
    if (l) l.push(k);
    else kalemler.set(k.BookingID, [k]);
  }
  const ilkUcretli = new Map<string, Gun>();
  const kullanimlar = veri.bookings.map((b): Kullanim => {
    const liste = kalemler.get(b.BookingID) ?? [];
    const tutarlar = liste.map(kalemTutari);
    const bitti = b.Status === "check-in" || b.Status === "tamamlandı";
    const ucretli = bitti && (b.MembershipID !== null || tutarlar.some((t) => t > 0));
    const gun = gunu(b.StartAt);
    const gelir = new Map<HizmetTuru, Kurus>();
    const iade = new Map<HizmetTuru, Kurus>();
    if (bitti) {
      const paylar = iadeyiDagit(b.RefundAmount, tutarlar);
      liste.forEach((k, i) => {
        const tur = turu.get(k.ServiceID)!;
        gelir.set(tur, (gelir.get(tur) ?? 0) + tutarlar[i]!);
        iade.set(tur, (iade.get(tur) ?? 0) + paylar[i]!);
      });
    }
    if (ucretli) {
      const onceki = ilkUcretli.get(b.CustomerID);
      if (onceki === undefined || gun < onceki) ilkUcretli.set(b.CustomerID, gun);
    }
    return {
      b, gun, tip: tipler.get(b.CustomerID)!, turler: new Set(liste.map((k) => turu.get(k.ServiceID)!)),
      gelir, iade, iadeGunu: b.RefundedAt === null ? null : gunu(b.RefundedAt), bitti, ucretli,
    };
  });
  return { veri, kullanimlar, tipler, ilkUcretli };
}

// ---- Gün hesapları ----
const GUN_MS = 86_400_000;
const gunMs = (g: Gun) => Date.parse(`${g}T00:00:00+03:00`);
export const gunEkle = (g: Gun, n: number): Gun => new Date(Date.parse(`${g}T00:00:00Z`) + n * GUN_MS).toISOString().slice(0, 10);
export const gunSayisi = (bas: Gun, bit: Gun) => Math.round((gunMs(bit) - gunMs(bas)) / GUN_MS) + 1;

/** Hemen önceki eşit uzunluktaki dönem; verinin başlangıcından önceye taşıyorsa null. */
export function oncekiDonem(f: Filtre, veriBasi: Gun): Filtre | null {
  const bit = gunEkle(f.bas, -1);
  const bas = gunEkle(f.bas, -gunSayisi(f.bas, f.bit));
  return bas < veriBasi ? null : { ...f, bas, bit };
}

/** Dönemi takvim aylarına böler; ayın tamamını kapsamayan parça "kısmi"dir. */
export function aylar(f: Filtre): { ay: string; kismi: boolean; filtre: Filtre }[] {
  const sonuc = [];
  for (let bas = f.bas; bas <= f.bit; ) {
    const [yil, ayNo] = bas.split("-").map(Number) as [number, number];
    const aySonu = new Date(Date.UTC(yil, ayNo, 0)).toISOString().slice(0, 10);
    const bit = aySonu < f.bit ? aySonu : f.bit;
    sonuc.push({ ay: bas.slice(0, 7), kismi: !bas.endsWith("-01") || bit !== aySonu, filtre: { ...f, bas, bit } });
    bas = gunEkle(aySonu, 1);
  }
  return sonuc;
}

// ---- Filtre kuralları (sözlük bölüm 3) ----
const icinde = (g: Gun, f: Filtre) => g >= f.bas && g <= f.bit;
const segmentte = (tip: MusteriTipi | undefined, f: Filtre) => f.segment === null || tip === f.segment;
const turde = (k: Kullanim, f: Filtre) => f.hizmet === null || (f.hizmet === "üyelik" ? k.b.MembershipID !== null : k.turler.has(f.hizmet));
const turToplami = (m: Map<HizmetTuru, Kurus>, hizmet: HizmetTuru | null) =>
  hizmet === null ? [...m.values()].reduce((t, x) => t + x, 0) : (m.get(hizmet) ?? 0);

const HIZMETIN_ALANI: Record<HizmetTuru, readonly AlanTuru[] | null> = {
  "sessiz çalışma": ["sessiz çalışma masası"],
  "görüşme kabini": ["görüşme kabini"],
  "toplantı odası": ["toplantı odası"],
  kafe: null,
  "üyelik": ALAN_TURLERI,
};

function doluluk(v: KpiVerisi, f: Filtre): Doluluk[] | null {
  const turler = f.hizmet === null ? ALAN_TURLERI : HIZMETIN_ALANI[f.hizmet];
  if (turler === null) return null;
  const alanTuru = new Map(v.veri.spaces.map((s) => [s.SpaceID, s.SpaceType]));
  const bas = gunMs(f.bas);
  const son = gunMs(f.bit) + GUN_MS;
  const dolu = new Map<AlanTuru, number>();
  for (const k of v.kullanimlar) {
    const { b } = k;
    if (b.SpaceID === null || b.EndAt === null || b.Status === "iptal" || b.Status === "beklemede") continue;
    if (!segmentte(k.tip, f) || !turde(k, f)) continue;
    const a = Math.max(bas, Date.parse(b.StartAt));
    const z = Math.min(son, Date.parse(b.EndAt));
    if (z <= a) continue;
    const tur = alanTuru.get(b.SpaceID)!;
    dolu.set(tur, (dolu.get(tur) ?? 0) + b.UnitsReserved * (z - a));
  }
  return turler.map((alan) => ({
    alan,
    pay: (dolu.get(alan) ?? 0) / 3_600_000,
    payda: v.veri.spaces.filter((s) => s.SpaceType === alan && s.Active).reduce((t, s) => t + s.SellableUnits, 0) * 24 * gunSayisi(f.bas, f.bit),
  }));
}

/** Dönemde ücretli kullanımı olan müşteriler ve kullanım sayıları */
function ucretliMusteriler(v: KpiVerisi, f: Filtre): Map<string, number> {
  const m = new Map<string, number>();
  for (const k of v.kullanimlar) {
    if (k.ucretli && icinde(k.gun, f) && segmentte(k.tip, f) && turde(k, f)) m.set(k.b.CustomerID, (m.get(k.b.CustomerID) ?? 0) + 1);
  }
  return m;
}

export function hesapla(v: KpiVerisi, f: Filtre): Kpi {
  let kullanimGeliri = 0, uyelikGeliri = 0, iade = 0, kullanim = 0, iptal = 0, noShow = 0, rezervasyon = 0;
  for (const k of v.kullanimlar) {
    if (!segmentte(k.tip, f)) continue;
    if (k.iadeGunu !== null && icinde(k.iadeGunu, f)) iade += turToplami(k.iade, f.hizmet);
    if (!icinde(k.gun, f)) continue;
    kullanimGeliri += turToplami(k.gelir, f.hizmet);
    if (!turde(k, f)) continue;
    if (k.bitti && (k.b.Channel !== "kapıdan" || k.ucretli)) kullanim++;
    if (k.b.Channel !== "kapıdan") {
      rezervasyon++;
      if (k.b.Status === "iptal") iptal++;
      if (k.b.Status === "no-show") noShow++;
    }
  }
  if (f.hizmet === null || f.hizmet === "üyelik") {
    for (const m of v.veri.memberships) {
      if (!segmentte(v.tipler.get(m.CustomerID), f)) continue;
      if (icinde(gunu(m.PaidAt), f)) uyelikGeliri += m.PricePaid;
      if (m.RefundedAt !== null && icinde(gunu(m.RefundedAt), f)) iade += m.RefundAmount;
    }
  }
  const netGelir = kullanimGeliri + uyelikGeliri - iade;
  const musteriler = ucretliMusteriler(v, f);
  const aktif = musteriler.size;
  return {
    kullanimGeliri, uyelikGeliri, iade, netGelir, kullanim, aktif,
    yeni: [...musteriler.keys()].filter((id) => icinde(v.ilkUcretli.get(id)!, f)).length,
    tekrar: { pay: [...musteriler.values()].filter((n) => n >= 2).length, payda: aktif },
    musteriBasi: { pay: netGelir, payda: aktif },
    doluluk: doluluk(v, f), iptal, noShow, rezervasyon,
  };
}

// ---- Grafikler (sözlük bölüm 4) ----
export interface AySatiri {
  ay: string;
  kismi: boolean;
  netGelir: Kurus;
  yeni: number;
  tekrarGelen: number;
}
export function aylikDagilim(v: KpiVerisi, f: Filtre): AySatiri[] {
  return aylar(f).map(({ ay, kismi, filtre }) => {
    const musteriler = [...ucretliMusteriler(v, filtre).keys()];
    const yeni = musteriler.filter((id) => v.ilkUcretli.get(id)!.startsWith(ay)).length;
    return { ay, kismi, netGelir: hesapla(v, filtre).netGelir, yeni, tekrarGelen: musteriler.length - yeni };
  });
}

export interface HizmetSatiri {
  hizmet: HizmetTuru;
  /** Üyelikte null: üyelerin ziyaretleri kendi hizmet türünde sayılır */
  kullanim: number | null;
  netGelir: Kurus;
}
export function hizmetDagilimi(v: KpiVerisi, f: Filtre): HizmetSatiri[] {
  return HIZMET_TURLERI.filter((h) => f.hizmet === null || f.hizmet === h).map((hizmet) => {
    const k = hesapla(v, { ...f, hizmet });
    return { hizmet, kullanim: hizmet === "üyelik" && f.hizmet === null ? null : k.kullanim, netGelir: k.netGelir };
  });
}

export interface Huni {
  ilgi: number;
  ziyaret: number;
  ucretli: number;
  tekrar: number;
}
export function edinimHunisi(v: KpiVerisi, f: Filtre): Huni {
  const izlenen = new Set(v.veri.customers.filter((c) => icinde(gunu(c.CreatedAt), f) && segmentte(c.CustomerType, f)).map((c) => c.CustomerID));
  const ziyaret = new Set<string>();
  const ucretli = new Map<string, number>();
  for (const k of v.kullanimlar) {
    const id = k.b.CustomerID;
    if (!k.bitti || k.gun > f.bit || !izlenen.has(id) || !turde(k, f)) continue;
    ziyaret.add(id);
    if (k.ucretli) ucretli.set(id, (ucretli.get(id) ?? 0) + 1);
  }
  return { ilgi: izlenen.size, ziyaret: ziyaret.size, ucretli: ucretli.size, tekrar: [...ucretli.values()].filter((n) => n >= 2).length };
}

/** KPI kartlarındaki küçük grafik: dönemin bittiği ay dahil son `n` takvim ayı, aynı segment ve hizmet filtresiyle. */
export function sonAylar(v: KpiVerisi, f: Filtre, n: number, veriBasi: Gun): { ay: string; kismi: boolean; kpi: Kpi }[] {
  const [yil, ayNo] = f.bit.split("-").map(Number) as [number, number];
  const sonuc = [];
  for (let i = n - 1; i >= 0; i--) {
    const bas = new Date(Date.UTC(yil, ayNo - 1 - i, 1)).toISOString().slice(0, 10);
    const aySonu = new Date(Date.UTC(yil, ayNo - i, 0)).toISOString().slice(0, 10);
    if (aySonu < veriBasi) continue;
    const bit = aySonu < f.bit ? aySonu : f.bit;
    sonuc.push({ ay: bas.slice(0, 7), kismi: bit !== aySonu, kpi: hesapla(v, { ...f, bas: bas < veriBasi ? veriBasi : bas, bit }) });
  }
  return sonuc;
}
