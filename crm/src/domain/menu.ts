import { donem, ziyaret, type PanoFiltresi, type PanoVerisi } from "./pano.ts";
import { MENU_BOLUMLERI, type Kurus, type MenuItem } from "./tipler.ts";

/* Kafe satışları: hangi ürün, süt ve ekstra ne kadar satıldı. Yalnız gelinen ziyaretlerin kalemleri sayılır
   (check-in ya da tamamlandı); ürün geliri indirim ve kaleme düşen iade payı çıkarılmış tutardır. Toplamı Genel Bakış'taki Kafe gelirine eşittir. */

export type MenuBolumu = MenuItem["Category"];
export const EKSTRA: MenuBolumu = "Ekstralar";

export interface UrunSatisi {
  id: string;
  ad: string;
  bolum: MenuBolumu;
  kalori: number;
  fiyat: Kurus;
  adet: number;
  gelir: Kurus;
  /** Önceki eş dönemde satılan; önceki dönem yoksa null */
  oncekiAdet: number | null;
}

export interface KafeSatisi {
  /** Ekstralar hariç, en çok satandan en aza; satılmayan ürün de listededir */
  urunler: UrunSatisi[];
  ekstralar: UrunSatisi[];
  bolumler: { bolum: MenuBolumu; adet: number; gelir: Kurus }[];
  sutler: { sut: string; adet: number }[];
  /** Ekstralar hariç satılan ürün */
  adet: number;
  oncekiAdet: number | null;
  /** Ekstralar dahil */
  gelir: Kurus;
  oncekiGelir: Kurus | null;
  /** Gelinen ziyaret ve içinde kafe ürünü olanlar */
  ziyaret: number;
  kafeli: number;
}

interface Toplam { adet: Map<string, number>; gelir: Map<string, Kurus>; sut: Map<string, number>; ziyaret: number; kafeli: number }

function topla(v: PanoVerisi, bas: string, bit: string, segment: PanoFiltresi["segment"]): Toplam {
  const menude = new Set(v.veri.menuItems.map((m) => m.ServiceID));
  const sutu = new Map(v.veri.itemMilks.map((x) => [x.BookingItemID, x.Milk as string]));
  const gelinen = new Set(v.rez.filter((r) => ziyaret(r) && r.tarih >= bas && r.tarih <= bit && (segment === null || r.segment === segment)).map((r) => r.b.BookingID));
  const t: Toplam = { adet: new Map(), gelir: new Map(), sut: new Map(), ziyaret: gelinen.size, kafeli: 0 };
  const ekle = (m: Map<string, number>, a: string, n: number) => m.set(a, (m.get(a) ?? 0) + n);
  const kafeli = new Set<string>();
  for (const k of v.veri.bookingItems) {
    if (!menude.has(k.ServiceID) || !gelinen.has(k.BookingID)) continue;
    kafeli.add(k.BookingID);
    ekle(t.adet, k.ServiceID, k.Quantity);
    ekle(t.gelir, k.ServiceID, v.kalemNet.get(k.BookingItemID) ?? 0);
    const sut = sutu.get(k.BookingItemID);
    if (sut) ekle(t.sut, sut, k.Quantity);
  }
  t.kafeli = kafeli.size;
  return t;
}

export function kafeSatisi(v: PanoVerisi, f: PanoFiltresi): KafeSatisi {
  const d = donem(f.bas, f.bit);
  const s = topla(v, d.bas, d.bit, f.segment);
  const o = d.onceki && topla(v, d.onceki.bas, d.onceki.bit, f.segment);
  const hizmet = new Map(v.veri.services.map((h) => [h.ServiceID, h]));
  const hepsi = v.veri.menuItems.flatMap((m): UrunSatisi[] => {
    const h = hizmet.get(m.ServiceID);
    if (!h) return [];
    return [{
      id: m.ServiceID, ad: h.ServiceName, bolum: m.Category, kalori: m.Calories, fiyat: h.CurrentPrice,
      adet: s.adet.get(m.ServiceID) ?? 0, gelir: s.gelir.get(m.ServiceID) ?? 0, oncekiAdet: o && (o.adet.get(m.ServiceID) ?? 0),
    }];
  }).sort((a, b) => b.adet - a.adet || b.gelir - a.gelir || a.ad.localeCompare(b.ad, "tr"));
  const urunler = hepsi.filter((u) => u.bolum !== EKSTRA);
  const topAdet = (l: UrunSatisi[]) => l.reduce((t, u) => t + u.adet, 0);
  const topGelir = (l: UrunSatisi[]) => l.reduce((t, u) => t + u.gelir, 0);
  return {
    urunler,
    ekstralar: hepsi.filter((u) => u.bolum === EKSTRA),
    bolumler: MENU_BOLUMLERI.map((bolum) => { const l = hepsi.filter((u) => u.bolum === bolum); return { bolum, adet: topAdet(l), gelir: topGelir(l) }; }),
    sutler: [...s.sut].map(([sut, adet]) => ({ sut, adet })).sort((a, b) => b.adet - a.adet),
    adet: topAdet(urunler),
    oncekiAdet: o && urunler.reduce((t, u) => t + u.oncekiAdet!, 0),
    gelir: topGelir(hepsi),
    oncekiGelir: o && [...o.gelir.values()].reduce((t, x) => t + x, 0),
    ziyaret: s.ziyaret,
    kafeli: s.kafeli,
  };
}
