import { DONEM_BASI, DONEM_SONU, takvimGunu } from "../data/donem.ts";
import { besliPuan } from "./analitik.ts";
import { iadeyiDagit } from "./kpi.ts";
import { gunu, kalemTutari } from "./kurallar.ts";
import { RFM_ADLARI } from "./tipler.ts";
import type { Booking, CrmVerisi, Gun, Kurus, MusteriTipi, RezervasyonDurumu } from "./tipler.ts";
import { rezervasyonYildizi, YILDIZ_HAKKI } from "./yildiz.ts";

/* Pano hesapları. Ekranların düzeni ve tanımları Hafta 11 CRM panosundan gelir (Furkan, 2026-12-16/17);
   burada aynı tanımlar sitenin de yazdığı gerçek kayıtlara uygulanır. Para kuruş, tamsayı. */

const SAAT = 3_600_000;
const GUN = 24 * SAAT;

const takvim = takvimGunu();
/** Analizlerin "bugün"ü: takvimdeki gün. Örnek kayıtlar bittikten sonra onların son günü. */
export const PANO_BUGUN: Gun = takvim < DONEM_SONU ? takvim : DONEM_SONU;
export const PANO_BASI: Gun = DONEM_BASI;

/* ---------------- Tarih ---------------- */

export const gunMs = (g: Gun) => Date.parse(`${g}T00:00:00+03:00`);
const gunYaz = (ms: number) => new Date(ms + 3 * SAAT).toISOString().slice(0, 10);
export const gunEkle = (g: Gun, n: number): Gun => gunYaz(gunMs(g) + n * GUN + 12 * SAAT);
export const gunFarki = (a: Gun, b: Gun) => Math.round((gunMs(b) - gunMs(a)) / GUN);
/** Haftanın günü, pazar 0 */
export const haftaGunu = (g: Gun) => new Date(`${g}T12:00:00Z`).getUTCDay();
const pazartesi = (g: Gun) => gunEkle(g, -((haftaGunu(g) + 6) % 7));

export interface Donem {
  bas: Gun;
  bit: Gun;
  /** Gün sayısı, iki uç dahil */
  n: number;
  /** Hemen önceki aynı uzunluktaki dönem; veri başlangıcından önceye düşerse null */
  onceki: { bas: Gun; bit: Gun } | null;
}

export function donem(bas: Gun, bit: Gun): Donem {
  if (bas > bit) [bas, bit] = [bit, bas];
  const n = gunFarki(bas, bit) + 1;
  const ob = gunEkle(bas, -n);
  return { bas, bit, n, onceki: ob < PANO_BASI ? null : { bas: ob, bit: gunEkle(bas, -1) } };
}

export type DonemSecimi = "son7" | "son30" | "son90" | "ay" | "tum" | "ozel";
/** Hazır dönemler PANO_BUGUN'e göre. "Son … gün" düne kadardır: bitmemiş gün toplamı ve karşılaştırmayı düşük gösterir. */
export function hazirDonem(s: Exclude<DonemSecimi, "ozel">): [Gun, Gun] {
  if (s === "ay") return [`${PANO_BUGUN.slice(0, 7)}-01`, PANO_BUGUN];
  if (s === "tum") return [PANO_BASI, PANO_BUGUN];
  return [gunEkle(PANO_BUGUN, -{ son7: 7, son30: 30, son90: 90 }[s]), gunEkle(PANO_BUGUN, -1)];
}

/* ---------------- Satırlar ---------------- */

export type PanoSegmenti = "Öğrenci" | "Çalışan";
/** Öğrenci müşteri tipi öğrencidir; freelancer, topluluk ve ekip çalışan sayılır */
export const segmentAdi = (t: MusteriTipi): PanoSegmenti => (t === "öğrenci" ? "Öğrenci" : "Çalışan");

export const ALAN_ADI: Record<string, string> = {
  SP1: "PODS kabin",
  SP2: "FOCUS masa",
  SP5: "MEET oda (2 kişilik)",
  SP3: "MEET oda (4 kişilik)",
  SP4: "MEET oda (8 kişilik)",
  SP6: "MEET oda (12 kişilik)",
};
export const KAFE = "Kafe";
/** Doluluğu ölçülen alanlar: PODS kabinleri ve MEET odaları. FOCUS masaları koltuk koltuk satıldığı için ayrı izlenir. */
export const DOLULUK_ALANLARI = ["SP1", "SP5", "SP3", "SP4", "SP6"] as const;

export type PanoDurumu = "Beklemede" | "Onaylandı" | "Tamamlandı" | "İptal" | "Gelmedi";
export const DURUM_ADI: Record<RezervasyonDurumu, PanoDurumu> = {
  beklemede: "Beklemede", "onaylandı": "Onaylandı", "check-in": "Tamamlandı", "tamamlandı": "Tamamlandı", iptal: "İptal", "no-show": "Gelmedi",
};
const gelindi = (d: RezervasyonDurumu) => d === "check-in" || d === "tamamlandı";

export interface RezSatiri {
  b: Booking;
  musteri: string;
  ad: string;
  segment: PanoSegmenti;
  /** Başlangıç günü ve saati (BASE saati) */
  tarih: Gun;
  saat: number;
  /** Süre, saat; kafe alışverişinde 0 */
  sure: number;
  alanId: string | null;
  alan: string;
  durum: PanoDurumu;
  /** Kalemler, indirim düşülmüş; iade düşülmüş */
  tutar: Kurus;
  /** Tutarın kafe ürünlerinden gelen kısmı; masada ya da odada alınanlar dahil */
  kafeTutar: Kurus;
  site: boolean;
}

export interface TalepSatiri {
  id: string;
  tarih: Gun;
  kaynak: "Site formu" | "Kayıt";
  ad: string;
  segment: PanoSegmenti | null;
  kategori: string;
  konu: string;
  oncelik: "Yüksek" | "Orta" | "Düşük" | null;
  durum: "Açık" | "İşlemde" | "Çözüldü";
  sorumlu: string | null;
  /** Çözüldüyse açılıştan çözüme geçen saat */
  cozumSaat: number | null;
}

export interface PanoVerisi {
  veri: CrmVerisi;
  rez: RezSatiri[];
  talepler: TalepSatiri[];
  segment: Map<string, PanoSegmenti>;
  /** Kalem başına gelir: indirim ve kaleme düşen iade payı çıkarılmış. Toplamı rezervasyonların tutarına eşittir. */
  kalemNet: Map<string, Kurus>;
}

const KATEGORI: Record<string, string> = { "gürültü": "Gürültü ve ortam", internet: "Wi-Fi ve teknik", rezervasyon: "Rezervasyon", temizlik: "Temizlik", "diğer": "Diğer" };
const ONCELIK = { "yüksek": "Yüksek", orta: "Orta", "düşük": "Düşük" } as const;
const TALEP_DURUMU = { "açık": "Açık", "işlemde": "İşlemde", "çözüldü": "Çözüldü", "kapandı": "Çözüldü" } as const;
const saatFarki = (a: string, b: string | null) => (b === null ? null : Math.round(((Date.parse(b) - Date.parse(a)) / SAAT) * 10) / 10);

/** Kayıtları bir kez birleştirir; filtre değişince yeniden kurulmaz. */
export function panoVerisi(veri: CrmVerisi): PanoVerisi {
  const segment = new Map(veri.customers.map((c) => [c.CustomerID, segmentAdi(c.CustomerType)]));
  const ad = new Map(veri.customers.map((c) => [c.CustomerID, c.DisplayName]));
  const site = new Set(veri.siteBookings.map((s) => s.BookingID));
  const kafeHizmeti = new Set(veri.services.filter((h) => h.ServiceType === "kafe").map((h) => h.ServiceID));
  const kalemler = new Map<string, CrmVerisi["bookingItems"]>();
  for (const k of veri.bookingItems) {
    const l = kalemler.get(k.BookingID);
    if (l) l.push(k);
    else kalemler.set(k.BookingID, [k]);
  }
  const kalemNet = new Map<string, Kurus>();

  const rez = veri.bookings.map((b): RezSatiri => {
    const tarih = gunu(b.StartAt);
    const liste = kalemler.get(b.BookingID) ?? [];
    const tutarlar = liste.map(kalemTutari);
    const iade = iadeyiDagit(b.RefundAmount, tutarlar);
    const tutar = tutarlar.reduce((t, x) => t + x, 0) - b.RefundAmount;
    let kafeTutar = 0;
    liste.forEach((k, i) => {
      const net = tutarlar[i]! - iade[i]!;
      kalemNet.set(k.BookingItemID, net);
      if (kafeHizmeti.has(k.ServiceID)) kafeTutar += net;
    });
    return {
      b,
      musteri: b.CustomerID,
      ad: ad.get(b.CustomerID) ?? b.CustomerID,
      segment: segment.get(b.CustomerID) ?? "Çalışan",
      tarih,
      saat: Math.floor((Date.parse(b.StartAt) - gunMs(tarih)) / SAAT),
      sure: b.EndAt === null ? 0 : (Date.parse(b.EndAt) - Date.parse(b.StartAt)) / SAAT,
      alanId: b.SpaceID,
      alan: b.SpaceID === null ? KAFE : (ALAN_ADI[b.SpaceID] ?? b.SpaceID),
      durum: DURUM_ADI[b.Status],
      tutar,
      kafeTutar: b.SpaceID === null ? tutar : kafeTutar,
      site: site.has(b.BookingID),
    };
  });

  const talepler: TalepSatiri[] = [
    ...veri.tickets.map((t): TalepSatiri => ({
      id: t.TicketID,
      tarih: gunu(t.CreatedAt),
      kaynak: "Kayıt",
      ad: ad.get(t.CustomerID) ?? t.CustomerID,
      segment: segment.get(t.CustomerID) ?? null,
      kategori: KATEGORI[t.Category] ?? t.Category,
      konu: KATEGORI[t.Category] ?? t.Category,
      oncelik: ONCELIK[t.Priority],
      durum: TALEP_DURUMU[t.Status],
      sorumlu: t.AssignedTo,
      cozumSaat: TALEP_DURUMU[t.Status] === "Çözüldü" ? saatFarki(t.CreatedAt, t.ResolvedAt) : null,
    })),
    ...veri.messages.map((m): TalepSatiri => ({
      id: m.MessageID,
      tarih: gunu(m.CreatedAt),
      kaynak: "Site formu",
      ad: m.FullName,
      segment: m.CustomerID ? (segment.get(m.CustomerID) ?? null) : null,
      kategori: "Site mesajı",
      konu: m.Subject,
      oncelik: null,
      durum: TALEP_DURUMU[m.Status],
      sorumlu: m.AssignedTo,
      cozumSaat: m.Status === "çözüldü" ? saatFarki(m.CreatedAt, m.ResolvedAt) : null,
    })),
  ];
  return { veri, rez, talepler, segment, kalemNet };
}

export interface PanoFiltresi {
  bas: Gun;
  bit: Gun;
  segment: PanoSegmenti | null;
}
const segUyar = (s: PanoSegmenti | null, x: PanoSegmenti | null) => s === null || x === s;
const icinde = (g: Gun, a: Gun, b: Gun) => g >= a && g <= b;

/* ---------------- Genel bakış ---------------- */

export interface OzetDegeri {
  gelir: Kurus;
  /** 0–1 */
  doluluk: number;
  aktif: number;
  /** 0–1; aktif yoksa null */
  tekrar: number | null;
}
export interface Ozet {
  d: Donem;
  simdi: OzetDegeri;
  onceki: OzetDegeri | null;
}

/** Ziyaret: müşterinin gelip alan kullanması ya da kafeden alışveriş yapması. Gelir, aktif müşteri, müşteri listesi,
    RFM, geri dönme tablosu ve kafe ekranı bu tek tanımı kullanır (Furkan, 2026-12-22: her veri tutarlı olmalı). */
export const ziyaret = (r: RezSatiri) => gelindi(r.b.Status);

export interface MusteriSayilari {
  kayitli: number;
  /** En az bir ziyareti olan */
  gelen: number;
  gelmeyen: number;
  /** Kayıtlıların içinde arşivde olan */
  arsiv: number;
}
/** Bütün geçmişte kayıtlı müşteri = gelen + henüz gelmeyen */
export function musteriSayilari(v: PanoVerisi, seg: PanoSegmenti | null): MusteriSayilari {
  const l = v.veri.customers.filter((c) => segUyar(seg, segmentAdi(c.CustomerType)));
  const gelenler = new Set(v.rez.filter(ziyaret).map((r) => r.musteri));
  const gelen = l.filter((c) => gelenler.has(c.CustomerID)).length;
  return { kayitli: l.length, gelen, gelmeyen: l.length - gelen, arsiv: l.filter((c) => c.Status === "arşiv").length };
}

/** Bir alanın dönem içinde dolu kaldığı birim-saat; iptal edilenler yer tutmaz. */
function doluSaat(rez: readonly RezSatiri[], bas: Gun, bit: Gun): number {
  const t0 = gunMs(bas), t1 = gunMs(bit) + GUN;
  let toplam = 0;
  for (const r of rez) {
    const b = r.b;
    if (b.Status === "iptal" || b.EndAt === null || r.alanId === null || !(DOLULUK_ALANLARI as readonly string[]).includes(r.alanId)) continue;
    const s = Math.max(t0, Date.parse(b.StartAt)), e = Math.min(t1, Date.parse(b.EndAt));
    if (e <= s) continue;
    toplam += ((e - s) / SAAT) * b.UnitsReserved;
  }
  return toplam;
}

export function dolulukBirimi(v: PanoVerisi): number {
  return v.veri.spaces.filter((s) => (DOLULUK_ALANLARI as readonly string[]).includes(s.SpaceID)).reduce((n, s) => n + s.SellableUnits, 0);
}

function ozetDegeri(v: PanoVerisi, bas: Gun, bit: Gun, seg: PanoSegmenti | null): OzetDegeri {
  const rez = v.rez.filter((r) => segUyar(seg, r.segment));
  const donemde = rez.filter((r) => icinde(r.tarih, bas, bit));
  const kisi = new Map<string, number>();
  for (const r of donemde) if (ziyaret(r)) kisi.set(r.musteri, (kisi.get(r.musteri) ?? 0) + 1);
  const birim = dolulukBirimi(v);
  return {
    gelir: donemde.filter(ziyaret).reduce((t, r) => t + r.tutar, 0),
    doluluk: birim === 0 ? 0 : doluSaat(rez, bas, bit) / (birim * 24 * (gunFarki(bas, bit) + 1)),
    aktif: kisi.size,
    tekrar: kisi.size === 0 ? null : [...kisi.values()].filter((n) => n >= 2).length / kisi.size,
  };
}

export function ozet(v: PanoVerisi, f: PanoFiltresi): Ozet {
  const d = donem(f.bas, f.bit);
  return { d, simdi: ozetDegeri(v, d.bas, d.bit, f.segment), onceki: d.onceki && ozetDegeri(v, d.onceki.bas, d.onceki.bit, f.segment) };
}

/** İlk ziyareti dönemde olan müşteri; ilk ziyaret bütün geçmişte aranır */
export function yeniMusteriSayisi(v: PanoVerisi, f: PanoFiltresi): number {
  const ilk = new Map<string, Gun>();
  for (const r of v.rez) if (ziyaret(r) && segUyar(f.segment, r.segment) && r.tarih < (ilk.get(r.musteri) ?? "9999")) ilk.set(r.musteri, r.tarih);
  return [...ilk.values()].filter((g) => icinde(g, f.bas, f.bit)).length;
}

/** Takvimdeki bugün ve bu hafta (pazartesi–pazar) başlayan, iptal edilmemiş alan rezervasyonları */
export function yakinRezervasyonlar(v: PanoVerisi, bugun: Gun, seg: PanoSegmenti | null): { bugun: number; hafta: number } {
  const bas = gunEkle(bugun, -((haftaGunu(bugun) + 6) % 7)), bit = gunEkle(bas, 6);
  const l = v.rez.filter((r) => r.alanId !== null && r.b.Status !== "iptal" && segUyar(seg, r.segment) && icinde(r.tarih, bas, bit));
  return { bugun: l.filter((r) => r.tarih === bugun).length, hafta: l.length };
}

export type TrendBirimi = "gun" | "hafta" | "ay";
export interface TrendNoktasi {
  /** Aralığın ilk günü (hafta pazartesi, ay 1'i) */
  anahtar: Gun;
  /** Dönemin içinde kalan kısmı */
  bas: Gun;
  bit: Gun;
  gelir: Kurus;
  /** Aralığın bir kısmı dönemin dışında */
  kismi: boolean;
}
/** Seçim yoksa 45 güne kadar günlük, daha uzunsa haftalık */
export const varsayilanTrend = (f: PanoFiltresi): TrendBirimi => (donem(f.bas, f.bit).n > 45 ? "hafta" : "gun");

export function gelirTrendi(v: PanoVerisi, f: PanoFiltresi, birim: TrendBirimi): TrendNoktasi[] {
  const d = donem(f.bas, f.bit);
  const ilk = (g: Gun) => (birim === "ay" ? `${g.slice(0, 7)}-01` : birim === "hafta" ? pazartesi(g) : g);
  const sonrakiAy = (g: Gun) => (g.slice(5, 7) === "12" ? `${Number(g.slice(0, 4)) + 1}-01-01` : `${g.slice(0, 4)}-${String(Number(g.slice(5, 7)) + 1).padStart(2, "0")}-01`);
  const sonraki = (g: Gun) => (birim === "ay" ? sonrakiAy(g) : gunEkle(g, birim === "hafta" ? 7 : 1));
  const toplam = new Map<Gun, Kurus>();
  for (const r of v.rez) if (ziyaret(r) && icinde(r.tarih, d.bas, d.bit) && segUyar(f.segment, r.segment)) toplam.set(ilk(r.tarih), (toplam.get(ilk(r.tarih)) ?? 0) + r.tutar);
  const l: TrendNoktasi[] = [];
  for (let a = ilk(d.bas); a <= d.bit; a = sonraki(a)) {
    const son = gunEkle(sonraki(a), -1);
    const bas = a < d.bas ? d.bas : a, bit = son > d.bit ? d.bit : son;
    l.push({ anahtar: a, bas, bit, gelir: toplam.get(a) ?? 0, kismi: bas !== a || bit !== son });
  }
  return l;
}

/** Aylık trend için verinin bütün ayları; her ay tam ayın geliri. Seçili döneme değen aylar `secili`. */
export function aylikGelir(v: PanoVerisi, f: PanoFiltresi): { anahtar: Gun; gelir: Kurus; secili: boolean }[] {
  return gelirTrendi(v, { ...f, bas: PANO_BASI, bit: PANO_BUGUN }, "ay").map((n) => ({
    anahtar: n.anahtar,
    gelir: n.gelir,
    secili: n.anahtar <= f.bit && n.bit >= f.bas,
  }));
}

/** Gelirin kaynağı: her alanın kendi ücreti ve Kafe. Kafe, masada ve odada alınan ürünleri de kapsar; toplam `ozet().gelir`e eşittir. */
export function alanGeliri(v: PanoVerisi, f: PanoFiltresi): { alan: string; gelir: Kurus }[] {
  const t = new Map<string, Kurus>();
  const ekle = (alan: string, x: Kurus) => t.set(alan, (t.get(alan) ?? 0) + x);
  for (const r of v.rez) {
    if (!ziyaret(r) || !icinde(r.tarih, f.bas, f.bit) || !segUyar(f.segment, r.segment)) continue;
    if (r.alanId !== null) ekle(r.alan, r.tutar - r.kafeTutar);
    if (r.alanId === null || r.kafeTutar !== 0) ekle(KAFE, r.kafeTutar);
  }
  return [...t].map(([alan, gelir]) => ({ alan, gelir })).sort((a, b) => b.gelir - a.gelir);
}

/** Günün her saatinde kabin ve odaların ortalama doluluğu (0–1) */
export function saatlikDolulukOrani(v: PanoVerisi, f: PanoFiltresi): number[] {
  const d = donem(f.bas, f.bit);
  const dolu = new Array<number>(24).fill(0);
  const t0 = gunMs(d.bas), t1 = gunMs(d.bit) + GUN;
  for (const r of v.rez) {
    const b = r.b;
    if (b.Status === "iptal" || b.EndAt === null || r.alanId === null || !(DOLULUK_ALANLARI as readonly string[]).includes(r.alanId) || !segUyar(f.segment, r.segment)) continue;
    for (let t = Math.max(t0, Date.parse(b.StartAt)); t < Math.min(t1, Date.parse(b.EndAt)); t += SAAT) {
      const h = Math.floor(((t - t0) % GUN) / SAAT);
      dolu[h]! += b.UnitsReserved;
    }
  }
  const payda = dolulukBirimi(v) * d.n;
  return dolu.map((n) => (payda === 0 ? 0 : n / payda));
}

/* ---------------- Müşteriler ve yıldızlar ---------------- */

export interface MusteriSatiri {
  id: string;
  ad: string;
  segment: PanoSegmenti;
  site: boolean;
  arsiv: boolean;
  yildiz: number;
  /** Sıradaki içecek için biriken: 0–4 */
  ilerleme: number;
  kazanilan: number;
  kullanilan: number;
  bekleyen: number;
  ziyaret: number;
  sonZiyaret: Gun | null;
  harcama: Kurus;
}

export function musteriSatirlari(v: PanoVerisi, seg: PanoSegmenti | null, arsivli = false): MusteriSatiri[] {
  const yildiz = new Map<string, number>(), ziyaretSayisi = new Map<string, number>(), son = new Map<string, Gun>(), harcama = new Map<string, Kurus>();
  for (const r of v.rez) {
    const n = rezervasyonYildizi(r.b);
    if (n > 0) yildiz.set(r.musteri, (yildiz.get(r.musteri) ?? 0) + n);
    if (ziyaret(r)) {
      harcama.set(r.musteri, (harcama.get(r.musteri) ?? 0) + r.tutar);
      ziyaretSayisi.set(r.musteri, (ziyaretSayisi.get(r.musteri) ?? 0) + 1);
      if ((son.get(r.musteri) ?? "") < r.tarih) son.set(r.musteri, r.tarih);
    }
  }
  const kullanilan = new Map<string, number>();
  for (const x of v.veri.redemptions) kullanilan.set(x.CustomerID, (kullanilan.get(x.CustomerID) ?? 0) + 1);
  return v.veri.customers
    .filter((c) => (arsivli || c.Status === "aktif") && segUyar(seg, segmentAdi(c.CustomerType)))
    .map((c) => {
      const y = yildiz.get(c.CustomerID) ?? 0, kazanilan = Math.floor(y / YILDIZ_HAKKI), k = kullanilan.get(c.CustomerID) ?? 0;
      return {
        id: c.CustomerID, ad: c.DisplayName, segment: segmentAdi(c.CustomerType), site: !c.IsSynthetic && c.AcquisitionChannel === "site", arsiv: c.Status === "arşiv",
        yildiz: y, ilerleme: y % YILDIZ_HAKKI, kazanilan, kullanilan: k, bekleyen: Math.max(0, kazanilan - k),
        ziyaret: ziyaretSayisi.get(c.CustomerID) ?? 0, sonZiyaret: son.get(c.CustomerID) ?? null, harcama: harcama.get(c.CustomerID) ?? 0,
      };
    });
}

export function yildizOzeti(l: readonly MusteriSatiri[]) {
  const top = (f: (m: MusteriSatiri) => number) => l.reduce((t, m) => t + f(m), 0);
  return { musteri: l.length, yildiz: top((m) => m.yildiz), bekleyen: top((m) => m.bekleyen), kullanilan: top((m) => m.kullanilan) };
}

/* ---------------- Rezervasyonlar ---------------- */

/** Dönemde başlayan alan rezervasyonları; kafe alışverişi rezervasyon sayılmaz */
export const donemRezervasyonlari = (v: PanoVerisi, f: PanoFiltresi) =>
  v.rez.filter((r) => r.alanId !== null && icinde(r.tarih, f.bas, f.bit) && segUyar(f.segment, r.segment));

export function rezervasyonOzeti(l: readonly RezSatiri[]) {
  const n = (d: PanoDurumu) => l.filter((r) => r.durum === d).length;
  return { toplam: l.length, beklemede: n("Beklemede"), onaylandi: n("Onaylandı"), tamamlandi: n("Tamamlandı"), iptal: n("İptal"), gelmedi: n("Gelmedi"), iptalOrani: l.length === 0 ? null : n("İptal") / l.length };
}

/* ---------------- Pazarlama ---------------- */

export interface KampanyaSonucu {
  id: string;
  ad: string;
  kanal: string;
  hedef: string;
  bas: Gun;
  bit: Gun;
  rezervasyon: number;
  yeniMusteri: number;
  maliyet: Kurus;
  gelir: Kurus;
  net: Kurus;
  /** (gelir − maliyet) ÷ maliyet; maliyet 0 ise null */
  roi: number | null;
  /** Maliyet ÷ yeni müşteri */
  yeniBasi: Kurus | null;
}

/** Gelir: kampanyanın dönüşüm olarak kaydettiği ve gelinen rezervasyonların tutarı. Filtrelerden bağımsız, kampanyanın bütün dönemi. */
export function kampanyaSonuclari(v: PanoVerisi): KampanyaSonucu[] {
  const rez = new Map(v.rez.map((r) => [r.b.BookingID, r]));
  const ilk = new Map<string, string>();
  for (const r of [...v.rez].filter(ziyaret).sort((a, b) => (a.b.StartAt < b.b.StartAt ? -1 : 1))) if (!ilk.has(r.musteri)) ilk.set(r.musteri, r.b.BookingID);
  // Panelden oluşturulan, henüz olayı olmayan kampanyanın sonucu yoktur (bkz. planlananKampanyalar)
  const olayli = new Set(v.veri.campaignEvents.map((e) => e.CampaignID));
  return v.veri.campaigns.filter((c) => olayli.has(c.CampaignID)).map((c) => {
    const donusen = [...new Set(v.veri.campaignEvents.filter((e) => e.CampaignID === c.CampaignID && e.EventType === "dönüşüm" && e.BookingID).map((e) => e.BookingID!))]
      .map((id) => rez.get(id))
      .filter((r): r is RezSatiri => r !== undefined && ziyaret(r));
    const gelir = donusen.reduce((t, r) => t + r.tutar, 0);
    const yeni = new Set(donusen.filter((r) => ilk.get(r.musteri) === r.b.BookingID).map((r) => r.musteri)).size;
    return {
      id: c.CampaignID, ad: c.CampaignName, kanal: c.Channel, hedef: c.TargetSegment ?? "Herkes", bas: c.StartDate, bit: c.EndDate,
      rezervasyon: donusen.length, yeniMusteri: yeni, maliyet: c.Budget, gelir, net: gelir - c.Budget,
      roi: c.Budget === 0 ? null : (gelir - c.Budget) / c.Budget, yeniBasi: yeni === 0 ? null : Math.round(c.Budget / yeni),
    };
  });
}

/* ---------------- Destek ---------------- */

export function destekOzeti(v: PanoVerisi, f: PanoFiltresi) {
  const t = v.talepler.filter((x) => segUyar(f.segment, x.segment));
  const acik = t.filter((x) => x.durum !== "Çözüldü");
  const donemde = t.filter((x) => icinde(x.tarih, f.bas, f.bit));
  const cozulen = donemde.filter((x) => x.cozumSaat !== null);
  return {
    acik: acik.length,
    acikYuksek: acik.filter((x) => x.oncelik === "Yüksek").length,
    acikSite: acik.filter((x) => x.kaynak === "Site formu").length,
    yeni: donemde.length,
    ortCozum: cozulen.length === 0 ? null : cozulen.reduce((s, x) => s + x.cozumSaat!, 0) / cozulen.length,
  };
}

export function destekKategorileri(v: PanoVerisi, f: PanoFiltresi) {
  const m = new Map<string, { acik: number; islemde: number; cozuldu: number }>();
  for (const x of v.talepler) {
    if (!icinde(x.tarih, f.bas, f.bit) || !segUyar(f.segment, x.segment)) continue;
    const s = m.get(x.kategori) ?? { acik: 0, islemde: 0, cozuldu: 0 };
    if (x.durum === "Açık") s.acik++;
    else if (x.durum === "İşlemde") s.islemde++;
    else s.cozuldu++;
    m.set(x.kategori, s);
  }
  return [...m].map(([kategori, s]) => ({ kategori, ...s, toplam: s.acik + s.islemde + s.cozuldu })).sort((a, b) => b.toplam - a.toplam);
}

/* ---------------- Analitik: RFM ---------------- */

export const RFM_SEGMENTLERI = RFM_ADLARI;
export type RfmSegmenti = (typeof RFM_SEGMENTLERI)[number];

/** R × F haritasındaki bölge */
export function rfmSegmenti(r: number, f: number): RfmSegmenti {
  if (r >= 5 && f >= 4) return "Şampiyonlar";
  if (r >= 3 && f >= 4) return "Sadık müşteriler";
  if (r <= 2 && f >= 5) return "Kaybetmemeliyiz";
  if (r <= 2 && f >= 3) return "Risk altında";
  if (r <= 2) return "Uykuda";
  if (r === 3 && f === 3) return "İlgi bekliyor";
  if (r === 3) return "Uyumak üzere";
  if (f === 1 && r === 5) return "Yeni müşteriler";
  if (f === 1) return "Umut vadeden";
  return "Potansiyel sadıklar";
}

/** Pasifleşme riski olan segmentler ve önerilen aksiyon */
export const RISK_AKSIYONU: Partial<Record<RfmSegmenti, string>> = {
  Kaybetmemeliyiz: "Kişisel arama; 1 ücretsiz MEET odası saati teklif et",
  "Risk altında": "İzinli kanaldan geri dönüş kampanyası; yıldız bakiyesini hatırlat",
  "Uyumak üzere": "Kurucu üyelik ya da topluluk paketini hatırlat; öğrenciyse sınav dönemi paketi",
};

/** R: son ziyaretten bu yana gün (≤7: 5, ≤14: 4, ≤30: 3, ≤60: 2, daha eski: 1) */
export const rPuani = (gun: number) => (gun <= 7 ? 5 : gun <= 14 ? 4 : gun <= 30 ? 3 : gun <= 60 ? 2 : 1);

export interface RfmSatiri {
  id: string;
  ad: string;
  segment: PanoSegmenti;
  sonZiyaret: Gun;
  gunOnce: number;
  ziyaret: number;
  saat: number;
  harcama: Kurus;
  r: number;
  f: number;
  m: number;
  rfm: RfmSegmenti;
}

/** PANO_BUGUN itibarıyla en az bir gelinen ziyareti olan müşteriler. F ziyaret sayısı, M harcama; ikisi müşteriler arasındaki sıraya göre 1–5. */
export function rfmSatirlari(v: PanoVerisi, seg: PanoSegmenti | null, bugun: Gun = PANO_BUGUN): RfmSatiri[] {
  const t = new Map<string, { son: Gun; ziyaret: number; saat: number; harcama: Kurus }>();
  for (const r of v.rez) {
    if (!ziyaret(r) || r.tarih > bugun || !segUyar(seg, r.segment)) continue;
    const x = t.get(r.musteri) ?? { son: "", ziyaret: 0, saat: 0, harcama: 0 };
    x.harcama += r.tutar;
    x.ziyaret++;
    x.saat += r.sure;
    if (x.son < r.tarih) x.son = r.tarih;
    t.set(r.musteri, x);
  }
  const ham = [...t];
  const F = ham.map(([, x]) => x.ziyaret).sort((a, b) => a - b);
  const M = ham.map(([, x]) => x.harcama).sort((a, b) => a - b);
  const ad = new Map(v.veri.customers.map((c) => [c.CustomerID, c.DisplayName]));
  return ham.map(([id, x]) => {
    const gunOnce = gunFarki(x.son, bugun), r = rPuani(gunOnce), f = besliPuan(F, x.ziyaret);
    return { id, ad: ad.get(id) ?? id, segment: v.segment.get(id) ?? "Çalışan", sonZiyaret: x.son, gunOnce, ziyaret: x.ziyaret, saat: Math.round(x.saat), harcama: x.harcama, r, f, m: besliPuan(M, x.harcama), rfm: rfmSegmenti(r, f) };
  });
}

export function rfmHaritasi(l: readonly RfmSatiri[]) {
  const out: { r: number; f: number; musteri: number; segment: RfmSegmenti }[] = [];
  for (let f = 5; f >= 1; f--) for (let r = 1; r <= 5; r++) out.push({ r, f, musteri: l.filter((x) => x.r === r && x.f === f).length, segment: rfmSegmenti(r, f) });
  return out;
}

export function rfmSegmentOzeti(l: readonly RfmSatiri[]) {
  return RFM_SEGMENTLERI.map((segment) => {
    const s = l.filter((x) => x.rfm === segment);
    return {
      segment,
      musteri: s.length,
      pay: l.length === 0 ? 0 : s.length / l.length,
      ortHarcama: s.length === 0 ? 0 : Math.round(s.reduce((t, x) => t + x.harcama, 0) / s.length),
      ortGun: s.length === 0 ? 0 : Math.round(s.reduce((t, x) => t + x.gunOnce, 0) / s.length),
    };
  }).filter((s) => s.musteri > 0).sort((a, b) => b.musteri - a.musteri);
}

export function riskOzeti(l: readonly RfmSatiri[]) {
  const r = l.filter((x) => RISK_AKSIYONU[x.rfm]);
  return {
    musteri: r.length,
    pay: l.length === 0 ? null : r.length / l.length,
    ogrenciPay: r.length === 0 ? null : r.filter((x) => x.segment === "Öğrenci").length / r.length,
    ortGun: r.length === 0 ? null : Math.round(r.reduce((t, x) => t + x.gunOnce, 0) / r.length),
    harcama: r.reduce((t, x) => t + x.harcama, 0),
  };
}
