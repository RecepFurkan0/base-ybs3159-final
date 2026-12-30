import type {
  Booking, BookingItem, Campaign, CampaignEvent, Consent, Customer, Interaction, ItemMilk, Membership, MusteriTipi, Ticket, Veri,
} from "../domain/tipler.ts";
import { ILETISIM_KANALLARI } from "../domain/tipler.ts";
import { DONEM_BASI, DONEM_SONU } from "./donem.ts";
import { ALANLAR, HIZMETLER, MENU } from "./katalog.ts";
import { Rastgele } from "./rastgele.ts";

/* Sentetik veri üreticisi. Önce müşterinin davranışı seçilir, işlemler o davranıştan doğar.
   Davranış kayda yazılmaz: analiz ekranları onu kullanım geçmişinden bulmalıdır.
   Hedefler ve gerçekleşen değerler: docs/veri-profili.md */

export const SEED = 20261214;
export { DONEM_BASI, DONEM_SONU };
/* Ölçek: Bandırma'da ilk yılındaki bir çalışma kafesi. Furkan'ın "abartı veri kullanma" kararıyla 2.000 müşteriden indirildi (2026-12-22). */
const MUSTERI_SAYISI = 1000;
const ETKILESIM_SAYISI = 400;
const TALEP_SAYISI = 180;

export const DAVRANISLAR = ["yalnız ilgi", "tek seferlik", "ara sıra", "düzenli", "üye", "pasifleşen"] as const;
export type Davranis = (typeof DAVRANISLAR)[number];

// ---- Zaman: 1 Ocak 2026 00:00'dan (Türkiye saati) bu yana geçen dakika ----
const T0 = Date.parse(`${DONEM_BASI}T00:00:00+03:00`);
const GUN = 1440;
const SAAT = 60;
const an = (dk: number) => `${new Date(T0 + (dk + 180) * 60_000).toISOString().slice(0, 19)}+03:00`;
const gun = (g: number) => an(g * GUN).slice(0, 10);
const gunNo = (tarih: string) => Math.round((Date.parse(`${tarih}T00:00:00+03:00`) - T0) / 86_400_000);
const SON_GUN = gunNo(DONEM_SONU);
/** Üretimin bittiği an: son gün 12:00. Sonrasındaki rezervasyonlar henüz yaşanmamıştır. */
const SIMDI = SON_GUN * GUN + 12 * SAAT;
export const VERI_ANI = an(SIMDI);
const haftaninGunu = (g: number) => (g + 4) % 7; // 0 = pazar; 1 Ocak 2026 perşembe
const arasinda = (g: number, bas: string, bit: string) => g >= gunNo(bas) && g <= gunNo(bit);

// ---- Varsayımlar: talep örüntüsü ----
const SINAVLAR = [["2026-01-05", "2026-01-18"], ["2026-03-30", "2026-04-12"], ["2026-05-25", "2026-06-14"], ["2026-11-09", "2026-11-22"], ["2027-01-04", "2027-01-17"]] as const;
const TATILLER = [["2026-01-26", "2026-02-08", 0.5], ["2026-06-15", "2026-06-30", 0.6], ["2026-07-01", "2026-08-31", 0.35], ["2026-09-01", "2026-09-13", 0.6], ["2027-01-25", "2027-02-07", 0.5]] as const;
const sinavda = (g: number) => SINAVLAR.some(([a, b]) => arasinda(g, a, b));

function talep(g: number, tip: MusteriTipi): number {
  const haftaSonu = [0, 6].includes(haftaninGunu(g));
  if (tip === "freelancer" || tip === "ekip") return (haftaSonu ? (tip === "ekip" ? 0.5 : 0.8) : 1.1) * (arasinda(g, "2026-08-01", "2026-08-31") ? 0.8 : 1);
  const tatil = TATILLER.find(([a, b]) => arasinda(g, a, b))?.[2] ?? 1;
  return tatil * (sinavda(g) ? 1.7 : 1) * (haftaSonu ? 0.85 : 1.05);
}

type Dilim = 0 | 6 | 12 | 18;
const DILIMLER: Record<MusteriTipi, readonly (readonly [Dilim, number])[]> = {
  "öğrenci": [[0, 7], [6, 18], [12, 40], [18, 35]],
  freelancer: [[0, 3], [6, 40], [12, 43], [18, 14]],
  topluluk: [[0, 1], [6, 12], [12, 45], [18, 42]],
  ekip: [[0, 2], [6, 35], [12, 45], [18, 18]],
};
/** SV04 FOCUS masa, SV05 FOCUS tam gün, SV01 PODS kabin, SV02/06/07/08 MEET 2/4/8/12 kişilik oda */
type Secim = "SV01" | "SV02" | "SV04" | "SV05" | "SV06" | "SV07" | "SV08" | "kafe";
const TERCIHLER: Record<MusteriTipi, readonly (readonly [Secim, number])[]> = {
  "öğrenci": [["SV04", 48], ["SV05", 5], ["SV01", 18], ["SV02", 8], ["SV06", 10], ["SV07", 3], ["kafe", 7]],
  freelancer: [["SV04", 38], ["SV05", 10], ["SV01", 30], ["SV02", 8], ["SV06", 6], ["kafe", 10]],
  topluluk: [["SV04", 30], ["SV02", 4], ["SV06", 20], ["SV07", 22], ["SV08", 12], ["kafe", 10]],
  ekip: [["SV04", 24], ["SV01", 7], ["SV02", 10], ["SV06", 30], ["SV07", 20], ["SV08", 4], ["kafe", 8]],
};
const ODALAR: readonly string[] = ["SV01", "SV02", "SV06", "SV07", "SV08"];
/** Saatlik alanda kişi sayısı: kabinde 1, odada oda büyüklüğüne göre */
const ODA_KISI: Record<string, readonly [number, number]> = { SV01: [1, 1], SV02: [1, 2], SV06: [2, 4], SV07: [4, 8], SV08: [8, 12] };
const KAFE = [["SV10", 30], ["SV11", 24], ["SV12", 14], ["SV13", 22], ["SV14", 10], ["SV15", 16]] as const;
/* KAFE ne tür bir şey alındığını seçer; hangi ürün olduğu aşağıdaki paylarla, ayrı bir rastgele diziden gelir.
   Böylece menü büyüyünce rezervasyonlar değişmez. */
const CESITLER: Record<string, readonly (readonly [string, number])[]> = {
  SV10: [["SV10", 48], ["SV20", 24], ["SV26", 18], ["SV19", 10]],
  SV11: [["SV11", 48], ["SV21", 17], ["SV22", 11], ["SV23", 10], ["SV24", 7], ["SV25", 7]],
  SV12: [["SV12", 44], ["SV27", 24], ["SV28", 17], ["SV29", 15]],
  SV13: [["SV13", 1]],
  SV14: [["SV14", 32], ["SV34", 32], ["SV35", 24], ["SV36", 12]],
  SV15: [["SV15", 24], ["SV37", 20], ["SV39", 16], ["SV38", 14], ["SV31", 9], ["SV30", 6], ["SV33", 6], ["SV32", 5]],
};
/** Haziran–eylülde sıcak kahvelerin bir kısmı soğuk içeceğe döner */
const YAZIN_SOGUK = 0.22;
const KAHVE_EKSTRALARI = [["SV40", 26], ["SV41", 24], ["SV42", 17], ["SV44", 17], ["SV43", 10], ["SV45", 6]] as const;
/** Üründe istenebilen ekstralar; listede olmayan ürüne ekstra eklenmez */
const EKSTRALAR: Record<string, readonly (readonly [string, number])[]> = {
  ...Object.fromEntries(["SV10", "SV11", "SV12", "SV20", "SV21", "SV22", "SV23", "SV24", "SV27", "SV28"].map((h) => [h, KAHVE_EKSTRALARI])),
  SV25: [["SV40", 70], ["SV45", 30]], SV13: [["SV47", 1]], SV32: [["SV47", 1]], SV33: [["SV47", 1]], SV38: [["SV46", 80], ["SV45", 20]], SV37: [["SV45", 1]],
};
const EKSTRA_ORANI: Record<string, number> = { SV13: 0.05, SV38: 0.35, SV37: 0.12 };
const SUT_PAYLARI = [["Tam yağlı süt", 44], ["Laktozsuz süt", 18], ["Yulaf sütü", 14], ["Yağsız süt", 9], ["Badem sütü", 6], ["Protein süt", 6], ["Hindistan cevizi sütü", 3]] as const;
const SUTLU = new Set(MENU.filter((m) => m.MilkChoice).map((m) => m.ServiceID));
const UYELIK_HIZMETI: Record<MusteriTipi, string> = { "öğrenci": "SV16", freelancer: "SV17", topluluk: "SV18", ekip: "SV18" };

const FIYAT = new Map(HIZMETLER.map((h) => [h.ServiceID, h.CurrentPrice]));
const ALAN = new Map(HIZMETLER.map((h) => [h.ServiceID, h.SpaceID]));
/** 1 Temmuz'da fiyatlar artmıştır; önceki satışlar eski fiyatla durur. 5 TL'ye, 30 TL'den ucuz ekstralar 1 TL'ye yuvarlanır. */
const ZAM_GUNU = gunNo("2026-07-01");
const yuvarla = (kurus: number, adim: number) => Math.round(kurus / adim) * adim;
const fiyat = (hizmet: string, g: number) => (g >= ZAM_GUNU ? FIYAT.get(hizmet)! : yuvarla(FIYAT.get(hizmet)! * 0.9, FIYAT.get(hizmet)! < 3000 ? 100 : 500));

interface TaslakKalem { hizmet: string; miktar: number; fiyat: number; indirim: number }
interface TaslakRezervasyon extends Omit<Booking, "BookingID" | "CreatedAt" | "StartAt" | "EndAt" | "CancelledAt" | "RefundedAt" | "CustomerID"> {
  kisi: Kisi; kayit: number; bas: number; bit: number | null; iptal: number | null; iade: number | null; kalemler: TaslakKalem[];
}
interface TaslakUyelik { id: string; bas: number; son: number; odeme: number; iptal: number | null }
interface Kisi { id: string; tip: MusteriTipi; davranis: Davranis; kayit: number; kapidan: boolean; uyelikler: TaslakUyelik[] }

export function uret(seed = SEED): { veri: Veri; davranis: Map<string, Davranis> } {
  // ---- Müşteriler ----
  const rm = new Rastgele(seed, "müşteri");
  const AYLIK_KAYIT = [70, 56, 66, 66, 60, 48, 38, 40, 76, 84, 68, 60, 44] as const; // Ocak 2026 – Ocak 2027
  const ayBasi = (ay: number) => gunNo(`${2026 + Math.floor(ay / 12)}-${String((ay % 12) + 1).padStart(2, "0")}-01`);
  const kisiler: Kisi[] = Array.from({ length: MUSTERI_SAYISI }, () => {
    const ay = rm.agirlikli(AYLIK_KAYIT.map((a, i) => [i, a] as const));
    const g = rm.tam(ayBasi(ay), Math.min(SON_GUN, ayBasi(ay + 1)) - 1);
    const davranis = rm.agirlikli<Davranis>([["yalnız ilgi", 11], ["tek seferlik", 23], ["ara sıra", 28], ["düzenli", 15], ["üye", 14], ["pasifleşen", 9]]);
    const kapidan = davranis !== "yalnız ilgi" && rm.olasi(0.14);
    const tip = rm.agirlikli<MusteriTipi>([["öğrenci", 54], ["freelancer", 23], ["topluluk", 8], ["ekip", 15]]);
    // Kapıdan gelen müşterinin kaydı ilk ziyaretinde açılır
    const kayit = g * GUN + (kapidan ? rm.sec([6, 12, 18]) * SAAT : rm.tam(9 * SAAT, 22 * SAAT));
    return { id: "", tip, davranis, kayit, kapidan, uyelikler: [] };
  }).sort((a, b) => a.kayit - b.kayit);
  kisiler.forEach((k, i) => { k.id = `C${String(i + 1).padStart(4, "0")}`; });

  const customers = kisiler.map((k, i): Customer => ({
    CustomerID: k.id,
    DisplayName: `Müşteri ${String(i + 1).padStart(4, "0")}`,
    CustomerType: k.tip,
    AcquisitionChannel: k.kapidan ? "kapıdan" : rm.agirlikli([["instagram", 34], ["kampüs", k.tip === "öğrenci" || k.tip === "topluluk" ? 30 : 6], ["tavsiye", 24], ["site", 14], ["topluluk", 8]]),
    CreatedAt: an(k.kayit),
    Status: "aktif",
    IsSynthetic: true,
  }));

  // ---- Üyelikler ----
  const ru = new Rastgele(seed, "üyelik");
  const memberships: Membership[] = [];
  const birAySonra = (g: number) => {
    const t = new Date(`${gun(g)}T00:00:00Z`);
    t.setUTCMonth(t.getUTCMonth() + 1);
    return gunNo(t.toISOString().slice(0, 10));
  };
  for (const k of kisiler) {
    if (k.davranis !== "üye") continue;
    let bas = Math.floor(k.kayit / GUN) + ru.tam(3, 25);
    let onceki: string | null = null;
    while (bas < SON_GUN) {
      const son = birAySonra(bas) - 1;
      const odeme = bas * GUN + ru.tam(0, 11) * 5;
      const hizmet = UYELIK_HIZMETI[k.tip];
      const tutar = fiyat(hizmet, bas);
      const iptalAni = bas * GUN + ru.tam(5, 20) * GUN + ru.tam(9, 20) * SAAT;
      const iadeAni = iptalAni + ru.tam(1, 3) * GUN;
      const iptal = ru.olasi(0.05) && iadeAni <= SIMDI;
      const id = `M${String(memberships.length + 1).padStart(4, "0")}`;
      memberships.push({
        MembershipID: id, CustomerID: k.id, ServiceID: hizmet, StartAt: gun(bas), EndAt: gun(son), PaidAt: an(odeme), PricePaid: tutar,
        Status: iptal ? "iptal" : son >= SON_GUN ? "aktif" : "sona erdi",
        RenewedFromID: onceki, CancelledAt: iptal ? an(iptalAni) : null,
        RefundAmount: iptal ? tutar / 2 : 0, RefundedAt: iptal ? an(iadeAni) : null,
      });
      k.uyelikler.push({ id, bas, son, odeme, iptal: iptal ? iptalAni : null });
      if (iptal || !ru.olasi(0.74)) break;
      onceki = id;
      bas = son + 1 + (ru.olasi(0.15) ? ru.tam(2, 12) : 0);
    }
  }

  // ---- Rezervasyonlar ----
  const rz = new Rastgele(seed, "rezervasyon");
  const doluluk = new Map(ALANLAR.map((a) => [a.SpaceID, new Uint8Array((SON_GUN + 3) * 24)]));
  const SINIR = new Map(ALANLAR.map((a) => [a.SpaceID, a.SellableUnits]));
  const bosMu = (alan: string, bas: number, saat: number, birim: number) => {
    const d = doluluk.get(alan)!;
    for (let s = bas / SAAT; s < bas / SAAT + saat; s++) if (d[s]! + birim > SINIR.get(alan)!) return false;
    return true;
  };
  const doldur = (alan: string, bas: number, saat: number, birim: number) => {
    const d = doluluk.get(alan)!;
    for (let s = bas / SAAT; s < bas / SAAT + saat; s++) d[s]! += birim;
  };
  const taslaklar: TaslakRezervasyon[] = [];
  const kafeKalemleri = (g: number, kisi: number): TaslakKalem[] => {
    const hizmetler = new Set(Array.from({ length: rz.agirlikli([[1, 62], [2, 38]]) }, () => rz.agirlikli(KAFE)));
    return menudenSec([...hizmetler].map((h) => [h, Math.max(1, Math.round(kisi * (0.5 + rz.sayi() * 0.5)))]), g);
  };
  const rn = new Rastgele(seed, "menü");
  /** Ürün türlerini menüdeki ürünlere çevirir ve ekstraları ekler; aynı ürün tek kalemde toplanır */
  const menudenSec = (secimler: [string, number][], g: number): TaslakKalem[] => {
    const adet = new Map<string, number>();
    const ekle = (h: string, n: number) => adet.set(h, (adet.get(h) ?? 0) + n);
    const ay = Number(gun(g).slice(5, 7));
    const yaz = ay >= 6 && ay <= 9;
    for (const [tur, n] of secimler) {
      const urun = rn.agirlikli(CESITLER[yaz && (tur === "SV10" || tur === "SV11") && rn.olasi(YAZIN_SOGUK) ? "SV12" : tur]!);
      ekle(urun, n);
      if (EKSTRALAR[urun] && rn.olasi(EKSTRA_ORANI[urun] ?? 0.2)) ekle(rn.agirlikli(EKSTRALAR[urun]), rn.tam(1, n));
    }
    return [...adet].map(([h, miktar]) => ({ hizmet: h, miktar, fiyat: fiyat(h, g), indirim: 0 }));
  };

  function kafeAlisverisi(k: Kisi, zaman: number, dolu: Set<number>): void {
    if (zaman > SIMDI || zaman < k.kayit) return;
    const g = Math.floor(zaman / GUN);
    taslaklar.push({ kisi: k, SpaceID: null, MembershipID: null, Channel: "kapıdan", kayit: zaman, bas: zaman, bit: null, UnitsReserved: 0, Status: "tamamlandı", iptal: null, RefundAmount: 0, iade: null, kalemler: kafeKalemleri(g, 1) });
    dolu.add(g);
  }

  /** Bir ziyareti yerleştirir; yer yoksa aynı günün başka dilimini dener, o da doluysa ziyaret olmaz. */
  function ziyaret(k: Kisi, g: number, ilk: boolean, dolu: Set<number>): void {
    if (dolu.has(g) || g > SON_GUN) return;
    const uyelik = k.uyelikler.find((u) => u.bas <= g && g <= u.son && (u.iptal === null || g * GUN + 18 * SAAT < u.iptal));
    const kapidanIlk = ilk && k.kapidan;
    let hizmet: string = rz.agirlikli(TERCIHLER[k.tip]);
    // Üyelik yalnız FOCUS masasının dilimini karşılar
    if (uyelik && rz.olasi(0.93)) hizmet = "SV04";
    else if (ilk && rz.olasi(0.28)) hizmet = "SV03";
    if (kapidanIlk && ["SV02", "SV06", "SV07", "SV08"].includes(hizmet)) hizmet = "SV04";
    if (hizmet === "SV05" && (g >= SON_GUN || dolu.has(g + 1))) hizmet = "SV04";

    let bas = 0, saat = 0, birim = 0, miktar = 1, kisi = 1;
    const dilimler = DILIMLER[k.tip].map(([d, a]) => [d, d === 0 && sinavda(g) ? a * 2 : a] as const);
    let ilkDilim: number = kapidanIlk ? (k.kayit % GUN) / SAAT : rz.agirlikli(dilimler);

    if (hizmet === "kafe") {
      kafeAlisverisi(k, kapidanIlk ? k.kayit : g * GUN + ilkDilim * SAAT + rz.tam(0, 359), dolu);
      return;
    }
    if (ODALAR.includes(hizmet)) {
      // PODS kabini ve MEET odası saatle tutulur
      const alan = ALAN.get(hizmet)!;
      saat = hizmet === "SV01" ? rz.agirlikli([[1, 55], [2, 35], [3, 10]]) : rz.agirlikli([[1, 34], [2, 46], [3, 20]]);
      const uygun = Array.from({ length: 13 }, (_, i) => (8 + i) * SAAT + g * GUN).filter((b) => b > k.kayit && bosMu(alan, b, saat, 1));
      if (uygun.length === 0) return;
      bas = rz.sec(uygun); birim = 1; miktar = saat;
      const [enAz, enCok] = ODA_KISI[hizmet]!;
      kisi = rz.tam(enAz, enCok);
    } else {
      const alan = ALAN.get(hizmet)!;
      const tamGun = hizmet === "SV05";
      saat = tamGun ? 24 : 6;
      birim = alan === "SP2" && hizmet === "SV04" && (k.tip === "topluluk" || k.tip === "ekip") ? rz.tam(2, 4) : 1;
      if (tamGun && !kapidanIlk) ilkDilim = 6;
      const sira = kapidanIlk || tamGun ? [ilkDilim] : [ilkDilim, 12, 18, 6];
      const yer = sira.map((d) => g * GUN + d * SAAT).find((b) => (kapidanIlk ? b >= k.kayit : b > k.kayit) && bosMu(alan, b, saat, birim));
      if (yer === undefined) {
        // Yer bulamayan kapı müşterisi kahvesini alıp çıkar
        if (kapidanIlk) kafeAlisverisi(k, k.kayit, dolu);
        return;
      }
      bas = yer; miktar = birim; kisi = birim;
    }

    let kanal: Booking["Channel"] = "kapıdan";
    if (!kapidanIlk) kanal = birim === 1 && miktar === 1 && rz.olasi(0.34) && bas <= SIMDI ? "kapıdan" : rz.agirlikli([["site", 78], ["telefon", 22]]);
    // Üyelikten karşılanan yer, üyelik ödendikten sonra ayrılır
    const karsilar = uyelik && hizmet === "SV04" && uyelik.odeme <= bas;
    const kayit = kanal === "kapıdan" ? bas : Math.min(SIMDI, Math.max(k.kayit, karsilar ? uyelik.odeme : 0, bas - rz.agirlikli([[rz.tam(60, GUN), 45], [rz.tam(GUN, 4 * GUN), 38], [rz.tam(4 * GUN, 10 * GUN), 17]])));

    let durum: Booking["Status"] = "tamamlandı";
    let iptal: number | null = null;
    const bit = bas + saat * SAAT;
    const riskli = k.davranis === "pasifleşen" || k.davranis === "tek seferlik" ? 1.35 : k.davranis === "üye" ? 0.7 : 1;
    if (kanal !== "kapıdan") {
      const r = rz.sayi();
      const iptalUst = Math.min(SIMDI, bas);
      if (r < 0.068 * riskli && iptalUst > kayit) { durum = "iptal"; iptal = rz.tam(kayit, iptalUst); }
      else if (r < 0.125 * riskli && bit <= SIMDI) durum = "no-show";
    }
    if (durum === "tamamlandı" && bit > SIMDI) durum = bas <= SIMDI ? "check-in" : rz.olasi(0.35) ? "beklemede" : "onaylandı";

    // Yer, ayırtıldığı günün fiyatıyla satılır; kafe ürünü ziyaret günü alınır
    const birimFiyat = fiyat(hizmet, Math.floor(kayit / GUN));
    const indirim = karsilar ? miktar * birimFiyat : !uyelik && hizmet !== "SV03" && rz.olasi(0.06) ? Math.round((miktar * birimFiyat) / 1000) * 100 : 0;
    const kalemler: TaslakKalem[] = [{ hizmet, miktar, fiyat: birimFiyat, indirim }];
    if (rz.olasi(hizmet === "SV03" ? 0.3 : karsilar ? 0.42 : 0.55)) kalemler.push(...kafeKalemleri(g, Math.min(kisi, 6)));

    // İade: şikâyet sonrası kısmi iade ya da ön ödemeli iptalin iadesi
    const toplam = kalemler.reduce((t, x) => t + x.miktar * x.fiyat - x.indirim, 0);
    let iadeTutari = 0;
    let iade: number | null = null;
    if (toplam > 0 && ((durum === "tamamlandı" && rz.olasi(0.015)) || (durum === "iptal" && rz.olasi(0.3)))) {
      iade = (iptal ?? bit) + rz.tam(2 * SAAT, 3 * GUN);
      iadeTutari = durum === "iptal" ? toplam : Math.round((toplam * rz.tam(2, 5)) / 1000) * 100;
      if (iade > SIMDI || iadeTutari === 0) { iade = null; iadeTutari = 0; }
    }

    if (durum !== "iptal") doldur(ALAN.get(hizmet)!, bas, saat, birim);
    dolu.add(g);
    if (saat === 24) dolu.add(g + 1);
    taslaklar.push({ kisi: k, SpaceID: ALAN.get(hizmet)!, MembershipID: karsilar ? uyelik.id : null, Channel: kanal, kayit, bas, bit, UnitsReserved: birim, Status: durum, iptal, RefundAmount: iadeTutari, iade, kalemler });
  }

  for (const k of kisiler) {
    if (k.davranis === "yalnız ilgi") continue;
    const dolu = new Set<number>();
    const g0 = Math.floor(k.kayit / GUN);
    const ilkGun = k.kapidan ? g0 : g0 + rz.agirlikli([[rz.tam(0, 3), 55], [rz.tam(4, 12), 35], [rz.tam(13, 24), 10]]);
    ziyaret(k, ilkGun, true, dolu);
    if (k.davranis === "tek seferlik") continue;
    // Düzenli gelenlerin de bir kısmı zamanla bırakır (mezuniyet, taşınma, iş değişikliği)
    const birakir = k.davranis !== "üye" && rz.olasi(0.45);
    const birakma = k.davranis === "pasifleşen" ? ilkGun + rz.tam(50, 110) : birakir ? ilkGun + rz.tam(90, 270) : SON_GUN;
    const sadakat = 0.6 + rz.sayi() * 0.8;
    for (let g = ilkGun + 1; g <= Math.min(SON_GUN, birakma); g++) {
      const uye = k.uyelikler.some((u) => u.bas <= g && g <= u.son);
      const aylik = k.davranis === "ara sıra" ? 0.95 : k.davranis === "düzenli" ? 3.6 : k.davranis === "pasifleşen" ? 3.8 : uye ? 6.8 : 1;
      if (rz.olasi((aylik * sadakat * talep(g, k.tip)) / 30)) ziyaret(k, g, false, dolu);
    }
  }
  taslaklar.sort((a, b) => a.bas - b.bas || a.kayit - b.kayit || (a.kisi.id < b.kisi.id ? -1 : 1));

  const bookings: Booking[] = [];
  const bookingItems: BookingItem[] = [];
  const itemMilks: ItemMilk[] = [];
  const rs = new Rastgele(seed, "süt");
  for (const t of taslaklar) {
    const BookingID = `B${String(bookings.length + 1).padStart(5, "0")}`;
    bookings.push({
      BookingID, CustomerID: t.kisi.id, SpaceID: t.SpaceID, MembershipID: t.MembershipID, Channel: t.Channel,
      CreatedAt: an(t.kayit), StartAt: an(t.bas), EndAt: t.bit === null ? null : an(t.bit), UnitsReserved: t.UnitsReserved, Status: t.Status,
      CancelledAt: t.iptal === null ? null : an(t.iptal), RefundAmount: t.RefundAmount, RefundedAt: t.iade === null ? null : an(t.iade),
    });
    for (const x of t.kalemler) {
      const BookingItemID = `BI${String(bookingItems.length + 1).padStart(5, "0")}`;
      if (SUTLU.has(x.hizmet)) itemMilks.push({ BookingItemID, Milk: rs.agirlikli(SUT_PAYLARI) });
      bookingItems.push({ BookingItemID, BookingID, ServiceID: x.hizmet, Quantity: x.miktar, UnitPriceAtSale: x.fiyat, DiscountAmount: x.indirim });
    }
  }

  // ---- Destek talepleri: çoğu gerçek bir ziyaretten doğar ----
  const rt = new Rastgele(seed, "talep");
  const bitenler = taslaklar.flatMap((t, i) => (t.Status === "tamamlandı" && t.SpaceID !== null ? [{ t, id: bookings[i]!.BookingID }] : []));
  const talepler = Array.from({ length: TALEP_SAYISI }, () => {
    const { t, id } = rt.sec(bitenler);
    const bagli = rt.olasi(0.8);
    const aksam = t.bas % GUN >= 18 * SAAT;
    const kategori = rt.agirlikli<Ticket["Category"]>([["gürültü", aksam ? 40 : 26], ["internet", 28], ["rezervasyon", 20], ["temizlik", 14], ["diğer", 8]]);
    const oncelik = rt.agirlikli<Ticket["Priority"]>(kategori === "internet" ? [["yüksek", 45], ["orta", 40], ["düşük", 15]] : [["yüksek", 15], ["orta", 50], ["düşük", 35]]);
    const acilis = bagli ? rt.tam(t.bas + 10, t.bit!) : Math.min(SIMDI, t.bit! + rt.tam(SAAT, 5 * GUN));
    const ust = oncelik === "yüksek" ? 10 : oncelik === "orta" ? 40 : 90;
    const sure = Math.round(SAAT * (0.5 + ust * rt.sayi() ** 2) * (rt.olasi(0.12) ? 12 : 1));
    // Son üç haftanın taleplerinden bir kısmı hâlâ çözülmemiştir
    const bekliyor = SIMDI - acilis < 21 * GUN && rt.olasi(0.35);
    return { kisi: t.kisi.id, rez: bagli ? id : null, kategori, oncelik, acilis, cozum: bekliyor ? Infinity : acilis + sure };
  }).sort((a, b) => a.acilis - b.acilis);
  const tickets = talepler.map((x, i): Ticket => {
    const cozuldu = x.cozum <= SIMDI;
    const yeni = SIMDI - x.acilis < GUN;
    const durum: Ticket["Status"] = cozuldu ? (SIMDI - x.cozum > 7 * GUN ? "kapandı" : "çözüldü") : yeni || rt.olasi(0.35) ? "açık" : "işlemde";
    return {
      TicketID: `T${String(i + 1).padStart(4, "0")}`, CustomerID: x.kisi, BookingID: x.rez, Category: x.kategori, Priority: x.oncelik, Status: durum,
      AssignedTo: durum === "açık" && rt.olasi(0.6) ? null : `Çalışan ${rt.tam(1, 4)}`, CreatedAt: an(x.acilis), ResolvedAt: cozuldu ? an(x.cozum) : null,
    };
  });

  // ---- Etkileşimler ----
  const re = new Rastgele(seed, "etkileşim");
  const NOTLAR: Record<Interaction["InteractionType"], readonly string[]> = {
    soru: ["Üyelik koşullarını sordu.", "MEET odası fiyatını sordu.", "Gece saatlerinde açık olup olmadığını sordu.", "Grup rezervasyonu için bilgi istedi."],
    "geri bildirim": ["FOCUS alanının sessizliğinden memnun olduğunu söyledi.", "Priz sayısının artmasını istedi.", "Akşam saatlerini kalabalık buldu."],
    bilgilendirme: ["Rezervasyon saati hatırlatıldı.", "Üyelik bitiş tarihi bildirildi.", "Topluluk paketi bilgisi paylaşıldı."],
    not: ["Pencere kenarını tercih ediyor.", "Genelde ekip arkadaşıyla geliyor.", "Fatura bilgisi istedi."],
  };
  const interactions = Array.from({ length: ETKILESIM_SAYISI }, () => {
    const ilgili = kisiler.filter((k) => k.davranis === "yalnız ilgi");
    const k = re.olasi(0.18) ? re.sec(ilgili) : re.sec(kisiler);
    const tur = k.davranis === "yalnız ilgi" ? "soru" : re.agirlikli<Interaction["InteractionType"]>([["soru", 36], ["geri bildirim", 24], ["bilgilendirme", 24], ["not", 16]]);
    const ust = Math.min(SIMDI, k.kayit + (k.davranis === "yalnız ilgi" ? 20 : 150) * GUN);
    return { k, tur, zaman: re.tam(k.kayit, ust), kanal: re.agirlikli<Interaction["Channel"]>([["yüz yüze", k.davranis === "yalnız ilgi" ? 0 : 34], ["telefon", 22], ["e-posta", 16], ["instagram", 28]]) };
  }).sort((a, b) => a.zaman - b.zaman).map((x, i): Interaction => ({
    InteractionID: `I${String(i + 1).padStart(4, "0")}`, CustomerID: x.k.id, InteractionDate: an(x.zaman), Channel: x.kanal, InteractionType: x.tur, Notes: re.sec(NOTLAR[x.tur]),
  }));

  // ---- İzinler ve kampanyalar ----
  const ri = new Rastgele(seed, "izin");
  const IZIN_ORANI = { "e-posta": 0.62, sms: 0.4, instagram: 0.52 } as const;
  const izinli = new Set<string>();
  const consents = kisiler.flatMap((k) => ILETISIM_KANALLARI.map((kanal): Consent => {
    const verdi = ri.olasi(IZIN_ORANI[kanal]);
    if (verdi) izinli.add(`${k.id}|${kanal}`);
    return { ConsentID: `R${k.id.slice(1)}-${ILETISIM_KANALLARI.indexOf(kanal) + 1}`, CustomerID: k.id, Channel: kanal, PermissionStatus: verdi ? "izinli" : "izinsiz", UpdatedAt: an(k.kayit) };
  }));

  const kampanya = (no: number, ad: string, kanal: Campaign["Channel"], hedef: MusteriTipi | null, bas: string, bit: string, butceTl: number): Campaign => ({
    CampaignID: `K${no}`, CampaignName: ad, Channel: kanal, TargetSegment: hedef, StartDate: bas, EndDate: bit, Budget: butceTl * 100,
  });
  const campaigns: Campaign[] = [
    kampanya(1, "Bahar dönemi açılışı", "instagram", "öğrenci", "2026-02-09", "2026-02-28", 600),
    kampanya(2, "Bahar vize haftası", "e-posta", "öğrenci", "2026-03-23", "2026-04-12", 300),
    kampanya(3, "Topluluk buluşmaları", "e-posta", "topluluk", "2026-05-01", "2026-05-31", 400),
    kampanya(4, "Yazın çalışma masan", "instagram", "freelancer", "2026-07-01", "2026-08-15", 900),
    kampanya(5, "Yeni dönem tanışma haftası", "instagram", null, "2026-09-14", "2026-10-11", 1500),
    kampanya(6, "Güz vize haftası", "sms", "öğrenci", "2026-11-02", "2026-11-22", 750),
    kampanya(7, "Güz final haftası", "e-posta", "öğrenci", "2026-12-14", "2027-01-17", 500),
  ];
  const rk = new Rastgele(seed, "kampanya");
  const musteriRez = new Map<string, number[]>();
  taslaklar.forEach((t, i) => { const l = musteriRez.get(t.kisi.id); if (l) l.push(i); else musteriRez.set(t.kisi.id, [i]); });
  const olaylar: (Omit<CampaignEvent, "EventID" | "EventDate"> & { zaman: number })[] = [];
  for (const c of campaigns) {
    const bas = gunNo(c.StartDate) * GUN;
    const son = (gunNo(c.EndDate) + 1) * GUN - 1;
    for (const k of kisiler) {
      if ((c.TargetSegment !== null && c.TargetSegment !== k.tip) || !izinli.has(`${k.id}|${c.Channel}`)) continue;
      const enErken = Math.max(bas, k.kayit);
      if (enErken >= son || !rk.olasi(0.72)) continue;
      const ekle = (EventType: CampaignEvent["EventType"], zaman: number, BookingID: string | null = null) => olaylar.push({ CampaignID: c.CampaignID, CustomerID: k.id, EventType, BookingID, zaman });
      const goruldu = rk.tam(enErken, Math.floor((enErken + son) / 2));
      ekle("görüntüleme", goruldu);
      if (!rk.olasi(0.42)) continue;
      const tiklandi = Math.min(son, goruldu + rk.tam(1, 3 * SAAT));
      ekle("tıklama", tiklandi);
      if (rk.olasi(0.25)) ekle("tıklama", Math.min(son, tiklandi + rk.tam(SAAT, 2 * GUN)));
      if (!rk.olasi(0.45)) continue;
      const basvurdu = Math.min(son, tiklandi + rk.tam(2, 90));
      ekle("başvuru", basvurdu);
      // Dönüşüm: başvurudan sonra, kampanya bitmeden yapılan ve iptal edilmeyen ilk rezervasyon
      const donusum = (musteriRez.get(k.id) ?? []).filter((i) => taslaklar[i]!.kayit > basvurdu && taslaklar[i]!.kayit <= son && taslaklar[i]!.Status !== "iptal").sort((a, b) => taslaklar[a]!.kayit - taslaklar[b]!.kayit)[0];
      if (donusum !== undefined) ekle("dönüşüm", taslaklar[donusum]!.kayit, bookings[donusum]!.BookingID);
    }
  }
  const campaignEvents = olaylar.sort((a, b) => a.zaman - b.zaman).map(({ zaman, ...o }, i): CampaignEvent => ({ EventID: `E${String(i + 1).padStart(5, "0")}`, ...o, EventDate: an(zaman) }));

  return {
    veri: { customers, spaces: structuredClone(ALANLAR), services: structuredClone(HIZMETLER), menuItems: structuredClone(MENU), bookings, bookingItems, itemMilks, memberships, interactions, tickets, campaigns, campaignEvents, consents },
    davranis: new Map(kisiler.map((k) => [k.id, k.davranis])),
  };
}

