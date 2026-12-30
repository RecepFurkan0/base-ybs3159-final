import { RFM_ADLARI } from "./tipler.ts";
import type { Booking, BookingItem, Veri } from "./tipler.ts";

/* Veri kalitesi denetimi (İstem 06). Üreticiden bağımsızdır: beklenen değerler, listeler ve tarihler
   docs/ altındaki yazılı kurallardan buraya yeniden yazılmıştır. kurallar.ts, katalog.ts, uretici.ts ve
   tipler.ts içindeki değer listeleri bilerek kullanılmaz; aynı hata iki yerde birden gizlenmesin. */

export type Sonuc = "PASS" | "FAIL" | "NOT RUN";
export interface Sorun { kayit: string; aciklama: string }
export interface DenetimSonucu {
  no: number;
  ad: string;
  sonuc: Sonuc;
  /** Veride görülen değer ya da NOT RUN nedeni */
  gorulen: string;
  /** Beklenen kural, yaklaşık hedeflerde kabul aralığıyla */
  beklenen: string;
  sorunlar: Sorun[];
  /** Yazılı kuralı açıkça bozmayan ama karar ya da dikkat isteyen bulgular */
  gozlemler: string[];
}

type Tablo = keyof Veri;
type Satir = Record<string, unknown>;

// ---- Yazılı kurallardan sabitler ----
const DONEM_BASI = "2026-01-01"; // kitapçık, İstem 05
const DONEM_SONU = "2027-01-31";
const VERI_ANI = "2027-01-31T12:00:00+03:00"; // kpi-sozlugu 1
const UYELIK_SON_GUNU = "2027-03-02"; // Ocak sonunda başlayan bir aylık dönem bile bunu aşamaz
const ZAM_GUNU = "2026-07-01"; // veri-profili, üretimdeki varsayımlar
/** Zamdan önce "yaklaşık %10 ucuz": 5 TL yuvarlama payıyla katalog fiyatının 0,85–0,95 katı */
const ESKI_FIYAT = [0.85, 0.95] as const;
const SINAVLAR = [["2026-01-05", "2026-01-18"], ["2026-03-30", "2026-04-12"], ["2026-05-25", "2026-06-14"], ["2026-11-09", "2026-11-22"], ["2027-01-04", "2027-01-17"]] as const;
const TANISMA = "SV03";

/** Kitapçıktaki hizmet kataloğu: alan, birim, fiyat (TL) */
const KATALOG: Record<string, readonly [string | null, string, number]> = {
  SV01: ["SP1", "saat", 60], SV02: ["SP5", "saat", 120], SV03: ["SP2", "dilim", 0], SV04: ["SP2", "dilim", 80],
  SV05: ["SP2", "tam gün", 200], SV06: ["SP3", "saat", 200], SV07: ["SP4", "saat", 320], SV08: ["SP6", "saat", 450],
  SV10: [null, "adet", 85], SV11: [null, "adet", 125], SV12: [null, "adet", 140],
  SV13: [null, "adet", 40], SV14: [null, "adet", 185], SV15: [null, "adet", 70], SV16: [null, "ay", 1200],
  SV17: [null, "ay", 1900], SV18: [null, "ay", 3000],
  // Kafe menüsü ve ekstralar (22.12.2026)
  SV19: [null, "adet", 80], SV20: [null, "adet", 100], SV21: [null, "adet", 120], SV22: [null, "adet", 125], SV23: [null, "adet", 145],
  SV24: [null, "adet", 150], SV25: [null, "adet", 130], SV26: [null, "adet", 80], SV27: [null, "adet", 110], SV28: [null, "adet", 130],
  SV29: [null, "adet", 105], SV30: [null, "adet", 75], SV31: [null, "adet", 65], SV32: [null, "adet", 110], SV33: [null, "adet", 125],
  SV34: [null, "adet", 150], SV35: [null, "adet", 60], SV36: [null, "adet", 140], SV37: [null, "adet", 100], SV38: [null, "adet", 110],
  SV39: [null, "adet", 170], SV40: [null, "adet", 25], SV41: [null, "adet", 35], SV42: [null, "adet", 20], SV43: [null, "adet", 20],
  SV44: [null, "adet", 20], SV45: [null, "adet", 20], SV46: [null, "adet", 40], SV47: [null, "adet", 15],
};
/** veri-modeli 3, Spaces: satılabilir birim ve birim başına en çok kişi */
const KAPASITE: Record<string, readonly [number, number]> = { SP1: [8, 1], SP2: [100, 1], SP3: [8, 4], SP4: [4, 8], SP5: [4, 2], SP6: [1, 12] };

// ---- Şema: veri-modeli 2 ve 3 ----
type Tip = "metin" | "mantik" | "tam" | "an" | "gun";
interface Alan { tip: Tip; bos?: true; fk?: Tablo; degerler?: readonly string[] }
const metin: Alan = { tip: "metin" }, tam: Alan = { tip: "tam" }, an: Alan = { tip: "an" }, gun: Alan = { tip: "gun" }, mantik: Alan = { tip: "mantik" };
const anBos: Alan = { tip: "an", bos: true };
const fk = (tablo: Tablo): Alan => ({ tip: "metin", fk: tablo });
const fkBos = (tablo: Tablo): Alan => ({ tip: "metin", fk: tablo, bos: true });
const biri = (...degerler: string[]): Alan => ({ tip: "metin", degerler });
const MUSTERI_TIPI = ["öğrenci", "freelancer", "topluluk", "ekip"];

const SEMA: Record<Tablo, { ad: string; pk: string; alanlar: Record<string, Alan> }> = {
  customers: { ad: "Customers", pk: "CustomerID", alanlar: {
    CustomerID: metin, DisplayName: metin, CustomerType: biri(...MUSTERI_TIPI),
    AcquisitionChannel: biri("instagram", "kampüs", "tavsiye", "site", "topluluk", "kapıdan"), CreatedAt: an, Status: biri("aktif", "arşiv"), IsSynthetic: mantik } },
  spaces: { ad: "Spaces", pk: "SpaceID", alanlar: {
    SpaceID: metin, SpaceName: metin, SpaceType: biri("sessiz çalışma masası", "görüşme kabini", "toplantı odası"), SellableUnits: tam, MaxPeople: tam, Active: mantik } },
  services: { ad: "Services", pk: "ServiceID", alanlar: {
    ServiceID: metin, ServiceName: metin, ServiceType: biri("sessiz çalışma", "görüşme kabini", "toplantı odası", "kafe", "üyelik"),
    SpaceID: fkBos("spaces"), Unit: biri("dilim", "tam gün", "saat", "adet", "ay"), CurrentPrice: tam, Active: mantik } },
  menuItems: { ad: "MenuItems", pk: "ServiceID", alanlar: {
    ServiceID: fk("services"), Category: biri("Klasik kahveler", "Soğuk içecekler", "Atıştırmalıklar", "Tuzlular", "Tatlılar", "Ekstralar"),
    Calories: tam, MilkChoice: mantik, Allergens: { tip: "metin", bos: true } } },
  bookings: { ad: "Bookings", pk: "BookingID", alanlar: {
    BookingID: metin, CustomerID: fk("customers"), SpaceID: fkBos("spaces"), MembershipID: fkBos("memberships"), Channel: biri("site", "telefon", "kapıdan"),
    CreatedAt: an, StartAt: an, EndAt: anBos, UnitsReserved: tam, Status: biri("beklemede", "onaylandı", "check-in", "tamamlandı", "iptal", "no-show"),
    CancelledAt: anBos, RefundAmount: tam, RefundedAt: anBos } },
  bookingItems: { ad: "BookingItems", pk: "BookingItemID", alanlar: {
    BookingItemID: metin, BookingID: fk("bookings"), ServiceID: fk("services"), Quantity: tam, UnitPriceAtSale: tam, DiscountAmount: tam } },
  itemMilks: { ad: "ItemMilks", pk: "BookingItemID", alanlar: {
    BookingItemID: fk("bookingItems"), Milk: biri("Tam yağlı süt", "Yağsız süt", "Laktozsuz süt", "Protein süt", "Yulaf sütü", "Badem sütü", "Hindistan cevizi sütü") } },
  memberships: { ad: "Memberships", pk: "MembershipID", alanlar: {
    MembershipID: metin, CustomerID: fk("customers"), ServiceID: fk("services"), StartAt: gun, EndAt: gun, PaidAt: an, PricePaid: tam,
    Status: biri("aktif", "sona erdi", "iptal"), RenewedFromID: fkBos("memberships"), CancelledAt: anBos, RefundAmount: tam, RefundedAt: anBos } },
  interactions: { ad: "Interactions", pk: "InteractionID", alanlar: {
    InteractionID: metin, CustomerID: fk("customers"), InteractionDate: an, Channel: biri("yüz yüze", "telefon", "e-posta", "instagram"),
    InteractionType: biri("soru", "geri bildirim", "bilgilendirme", "not"), Notes: metin } },
  tickets: { ad: "Tickets", pk: "TicketID", alanlar: {
    TicketID: metin, CustomerID: fk("customers"), BookingID: fkBos("bookings"), Category: biri("gürültü", "internet", "rezervasyon", "temizlik", "diğer"),
    Priority: biri("düşük", "orta", "yüksek"), Status: biri("açık", "işlemde", "çözüldü", "kapandı"), AssignedTo: { tip: "metin", bos: true }, CreatedAt: an, ResolvedAt: anBos } },
  campaigns: { ad: "Campaigns", pk: "CampaignID", alanlar: {
    CampaignID: metin, CampaignName: metin, Channel: biri("e-posta", "sms", "instagram"), TargetSegment: { tip: "metin", bos: true, degerler: [...MUSTERI_TIPI, ...RFM_ADLARI] },
    StartDate: gun, EndDate: gun, Budget: tam } },
  campaignEvents: { ad: "CampaignEvents", pk: "EventID", alanlar: {
    EventID: metin, CampaignID: fk("campaigns"), CustomerID: fk("customers"), EventType: biri("görüntüleme", "tıklama", "başvuru", "dönüşüm"), EventDate: an, BookingID: fkBos("bookings") } },
  consents: { ad: "Consents", pk: "ConsentID", alanlar: {
    ConsentID: metin, CustomerID: fk("customers"), Channel: biri("e-posta", "sms", "instagram"), PermissionStatus: biri("izinli", "izinsiz"), UpdatedAt: an } },
};
const TABLOLAR = Object.keys(SEMA) as Tablo[];
/** Sütlü içecek satılmadıysa ItemMilks boş olabilir; seçimin eksikliği 6. kontrolde yakalanır */
const DOLU_TABLOLAR = TABLOLAR.filter((t) => t !== "itemMilks");

// ---- Yardımcılar ----
const SAAT = 3_600_000;
const GUN_MS = 24 * SAAT;
const ms = (t: string | null | undefined) => (typeof t === "string" ? Date.parse(t) : NaN);
const gunu = (t: string) => t.slice(0, 10);
const gunMs = (g: string) => Date.parse(`${g}T00:00:00+03:00`);
// Biçimleyici bir kez kurulur; her satırda yeniden kurmak denetimi belirgin yavaşlatır
const TAM = new Intl.NumberFormat("tr-TR");
const PARA = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const ONDALIK = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const sayi = (n: number) => TAM.format(n);
const tl = (kurus: number) => `${PARA.format(kurus / 100)} TL`;
const yuzde = (pay: number, payda: number) => `%${ONDALIK.format((pay / payda) * 100)}`;
const bosDeger = (d: unknown) => d === null || d === undefined || (typeof d === "string" && d.trim() === "");

function tipeUyar(d: unknown, tip: Tip): boolean {
  if (tip === "mantik") return typeof d === "boolean";
  if (tip === "tam") return Number.isSafeInteger(d);
  if (typeof d !== "string") return false;
  if (tip === "metin") return true;
  // Takvimde olmayan günü de yakalar: 30 Şubat geri yazılınca değişir
  if (tip === "gun") return /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+03:00$/.test(d) && !Number.isNaN(ms(d)) && new Date(ms(d) + 3 * SAAT).toISOString().slice(0, 19) === d.slice(0, 19);
}

function grupla<T>(liste: readonly T[], anahtar: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of liste) {
    const a = anahtar(x);
    const l = m.get(a);
    if (l) l.push(x);
    else m.set(a, [x]);
  }
  return m;
}

const kalemTutari = (k: BookingItem) => k.Quantity * k.UnitPriceAtSale - k.DiscountAmount;
/** check-in ya da tamamlandı: kpi-sozlugu 1 */
const geldi = (b: Booking) => b.Status === "check-in" || b.Status === "tamamlandı";

class Baglam {
  readonly veri: Veri;
  readonly musteri; readonly rezervasyon; readonly uyelik; readonly hizmet; readonly kampanya; readonly kalemler;
  constructor(veri: Veri) {
    this.veri = veri;
    this.musteri = new Map(veri.customers.map((x) => [x.CustomerID, x]));
    this.rezervasyon = new Map(veri.bookings.map((x) => [x.BookingID, x]));
    this.uyelik = new Map(veri.memberships.map((x) => [x.MembershipID, x]));
    this.hizmet = new Map(veri.services.map((x) => [x.ServiceID, x]));
    this.kampanya = new Map(veri.campaigns.map((x) => [x.CampaignID, x]));
    this.kalemler = grupla(veri.bookingItems, (x) => x.BookingID);
  }
  toplam(b: Booking): number {
    return (this.kalemler.get(b.BookingID) ?? []).reduce((t, k) => t + kalemTutari(k), 0);
  }
  satirlar(t: Tablo): Satir[] {
    return this.veri[t] as unknown as Satir[];
  }
}

interface Cikti { gorulen: string; sorunlar: Sorun[]; gozlemler?: string[] }
interface Kontrol {
  no: number;
  ad: string;
  beklenen: string;
  /** Boşsa kontrolün bakacak kaydı yoktur: NOT RUN */
  gerekli: readonly Tablo[];
  calistir: (b: Baglam) => Cikti;
}

/** Sorunları toplar. ile() koşulu tutmayan kaydı yazar; NaN karşılaştırması da tutmamış sayılır. */
function toplayici() {
  const sorunlar: Sorun[] = [];
  return { sorunlar, kural: (tutuyor: boolean, kayit: string, aciklama: string) => { if (!tutuyor) sorunlar.push({ kayit, aciklama }); } };
}
const aralikta = (d: number, [a, b]: readonly [number, number]) => d >= a && d <= b;

// ---- 18 kontrol ----
const KONTROLLER: readonly Kontrol[] = [
  {
    no: 1, ad: "Müşteri sayısı", beklenen: "Tam 1.000 müşteri", gerekli: [],
    calistir: ({ veri }) => {
      const { sorunlar, kural } = toplayici();
      const n = veri.customers.length;
      kural(n === 1000, "Customers", `${sayi(n)} müşteri var, 1.000 olmalı`);
      return { gorulen: `${sayi(n)} müşteri`, sorunlar };
    },
  },
  {
    no: 2, ad: "Kullanım ve rezervasyon hacmi", beklenen: "Yaklaşık 9.000: 8.100–9.900 (±%10). Yanında tam 400 etkileşim, 180 destek talebi, 7 kampanya", gerekli: [],
    calistir: ({ veri }) => {
      const { sorunlar, kural } = toplayici();
      const n = veri.bookings.length;
      kural(aralikta(n, [8100, 9900]), "Bookings", `${sayi(n)} kayıt var, 8.100–9.900 olmalı`);
      for (const [t, hedef] of [["interactions", 400], ["tickets", 180], ["campaigns", 7]] as const) {
        kural(veri[t].length === hedef, SEMA[t].ad, `${sayi(veri[t].length)} kayıt var, ${sayi(hedef)} olmalı`);
      }
      return { gorulen: `${sayi(n)} kullanım; ${sayi(veri.interactions.length)} etkileşim, ${veri.tickets.length} talep, ${veri.campaigns.length} kampanya`, sorunlar };
    },
  },
  {
    no: 3, ad: "Üyelik hacmi", beklenen: "Yaklaşık 340 üyelik dönemi: 306–374 (±%10)", gerekli: [],
    calistir: ({ veri }) => {
      const { sorunlar, kural } = toplayici();
      const n = veri.memberships.length;
      kural(aralikta(n, [306, 374]), "Memberships", `${sayi(n)} dönem var, 306–374 olmalı`);
      return { gorulen: `${sayi(n)} üyelik dönemi`, sorunlar };
    },
  },
  {
    no: 4, ad: "Birincil anahtar benzersizliği", beklenen: "13 tabloda kimlik tekrarı yok; müşteri ve kanal çifti başına tek izin; bir üyelik en çok bir kez yenilenir", gerekli: DOLU_TABLOLAR,
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      const tekrar = (ad: string, degerler: unknown[]) => {
        const gorulmus = new Set<unknown>();
        for (const d of degerler) {
          kural(!gorulmus.has(d), `${ad} ${String(d)}`, "birden çok kayıtta kullanılmış");
          gorulmus.add(d);
        }
      };
      let n = 0;
      for (const t of TABLOLAR) {
        const { ad, pk } = SEMA[t];
        tekrar(`${ad}.${pk}`, b.satirlar(t).map((s) => s[pk]));
        n += b.veri[t].length;
      }
      tekrar("Consents müşteri ve kanal", b.veri.consents.map((c) => `${c.CustomerID} ${c.Channel}`));
      tekrar("Memberships.RenewedFromID", b.veri.memberships.flatMap((m) => m.RenewedFromID ?? []));
      return { gorulen: `${sayi(n)} kayıtta ${sayi(sorunlar.length)} tekrar`, sorunlar };
    },
  },
  {
    no: 5, ad: "Zorunlu alanlar", beklenen: "Boş olabilir denmeyen alan dolu; koşullu alanlar durumla uyumlu (iptal tarihi yalnız iptalde, çözüm tarihi yalnız çözülende); her rezervasyonda en az bir kalem", gerekli: DOLU_TABLOLAR,
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      let n = 0;
      for (const t of TABLOLAR) {
        const { pk, alanlar } = SEMA[t];
        for (const s of b.satirlar(t)) for (const [alan, { bos }] of Object.entries(alanlar)) {
          n++;
          // Boş olabilen alan da kayıtta null olarak bulunmalıdır; boş metin kabul edilmez
          kural(bos ? s[alan] === null || !bosDeger(s[alan]) : !bosDeger(s[alan]), String(s[pk]), `${SEMA[t].ad}.${alan} boş`);
        }
      }
      for (const r of b.veri.bookings) {
        const kalemler = b.kalemler.get(r.BookingID) ?? [];
        const kafe = r.Channel === "kapıdan" && kalemler.length > 0 && kalemler.every((k) => b.hizmet.get(k.ServiceID)?.ServiceType === "kafe");
        kural(kalemler.length > 0, r.BookingID, "hizmet kalemi yok");
        kural((r.SpaceID === null) === kafe, r.BookingID, kafe ? "kafe alışverişinde SpaceID dolu" : "SpaceID yalnız kapıdan kafe alışverişinde boş olabilir");
        kural((r.EndAt === null) === kafe, r.BookingID, kafe ? "kafe alışverişinde EndAt dolu" : "EndAt yalnız kapıdan kafe alışverişinde boş olabilir");
      }
      for (const [id, x] of [...b.veri.bookings.map((x) => [x.BookingID, x] as const), ...b.veri.memberships.map((x) => [x.MembershipID, x] as const)]) {
        kural((x.Status === "iptal") === (x.CancelledAt !== null), id, `durum "${x.Status}" ile CancelledAt uyuşmuyor`);
        kural((x.RefundAmount !== 0) === (x.RefundedAt !== null), id, "RefundAmount ile RefundedAt uyuşmuyor");
      }
      for (const x of b.veri.tickets) kural((x.Status === "çözüldü" || x.Status === "kapandı") === (x.ResolvedAt !== null), x.TicketID, `durum "${x.Status}" ile ResolvedAt uyuşmuyor`);
      for (const x of b.veri.campaignEvents) kural((x.EventType === "dönüşüm") === (x.BookingID !== null), x.EventID, "BookingID yalnız dönüşümde dolu olmalı");
      for (const x of b.veri.services) kural((x.ServiceType === "kafe" || x.ServiceType === "üyelik") === (x.SpaceID === null), x.ServiceID, "SpaceID yalnız kafe ve üyelikte boş olmalı");
      return { gorulen: `${sayi(n)} alanda ${sayi(sorunlar.length)} sorun`, sorunlar };
    },
  },
  {
    no: 6, ad: "Yabancı anahtar bütünlüğü", beklenen: "Her bağlantı var olan bir kayda gider ve aynı müşteriye aittir; satılan alan hizmeti ile ayrılan alan aynıdır; her kafe ürünü menüdedir; süt seçimi yalnız ve her zaman sütlü içecek kaleminde vardır", gerekli: DOLU_TABLOLAR,
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      const kimlikler = new Map(TABLOLAR.map((t) => [t, new Set(b.satirlar(t).map((s) => s[SEMA[t].pk]))]));
      let n = 0;
      for (const t of TABLOLAR) {
        const baglar = Object.entries(SEMA[t].alanlar).flatMap(([alan, a]) => (a.fk ? [[alan, a.fk] as const] : []));
        for (const s of b.satirlar(t)) for (const [alan, hedef] of baglar) {
          if (s[alan] === null) continue;
          n++;
          kural(kimlikler.get(hedef)!.has(s[alan]), String(s[SEMA[t].pk]), `${alan} ${String(s[alan])}, ${SEMA[hedef].ad} tablosunda yok`);
        }
      }
      const ayniMusteri = (id: string, musteri: string, diger: { CustomerID: string } | undefined, ne: string) => {
        if (diger) kural(diger.CustomerID === musteri, id, `${ne} başka müşteriye ait (${musteri} ve ${diger.CustomerID})`);
      };
      for (const x of b.veri.tickets) ayniMusteri(x.TicketID, x.CustomerID, b.rezervasyon.get(x.BookingID ?? ""), "bağlı rezervasyon");
      for (const x of b.veri.memberships) {
        ayniMusteri(x.MembershipID, x.CustomerID, b.uyelik.get(x.RenewedFromID ?? ""), "yenilenen üyelik");
        kural(b.hizmet.get(x.ServiceID)?.ServiceType === "üyelik", x.MembershipID, `${x.ServiceID} bir üyelik hizmeti değil`);
      }
      for (const x of b.veri.campaignEvents) {
        ayniMusteri(x.EventID, x.CustomerID, b.rezervasyon.get(x.BookingID ?? ""), "dönüşüm rezervasyonu");
        const hedef = b.kampanya.get(x.CampaignID)?.TargetSegment;
        // Davranış segmenti zamanla değişir; olay anındaki segment bilinmediği için yalnız müşteri tipi denetlenir
        kural(!hedef || !MUSTERI_TIPI.includes(hedef) || b.musteri.get(x.CustomerID)?.CustomerType === hedef, x.EventID, `müşteri kampanyanın hedef grubunda (${hedef}) değil`);
      }
      for (const r of b.veri.bookings) {
        if (r.SpaceID === null) continue;
        const alanli = (b.kalemler.get(r.BookingID) ?? []).filter((k) => b.hizmet.get(k.ServiceID)?.ServiceType !== "kafe");
        kural(alanli.length === 1, r.BookingID, `${alanli.length} alan hizmeti var, 1 olmalı`);
        if (alanli.length === 1) kural(b.hizmet.get(alanli[0]!.ServiceID)?.SpaceID === r.SpaceID, r.BookingID, `ayrılan alan ${r.SpaceID}, satılan hizmet ${alanli[0]!.ServiceID}`);
      }
      const menu = new Map(b.veri.menuItems.map((x) => [x.ServiceID, x]));
      for (const h of b.veri.services) kural((h.ServiceType === "kafe") === menu.has(h.ServiceID), h.ServiceID, "menüde yalnız ve bütün kafe ürünleri olmalı");
      const sutlu = new Set(b.veri.itemMilks.map((x) => x.BookingItemID));
      for (const k of b.veri.bookingItems) {
        const secilir = menu.get(k.ServiceID)?.MilkChoice === true;
        kural(secilir === sutlu.has(k.BookingItemID), k.BookingItemID, secilir ? "sütlü içecekte süt seçimi yok" : "sütü seçilmeyen üründe süt seçimi var");
      }
      return { gorulen: `${sayi(n)} bağlantıda ${sayi(sorunlar.length)} sorun`, sorunlar };
    },
  },
  {
    no: 7, ad: "Alan türleri", beklenen: "Para ve adet tamsayı, an +03:00 saat dilimli ISO 8601, gün YYYY-AA-GG, evet/hayır alanları mantıksal; modelde olmayan sütun yok", gerekli: DOLU_TABLOLAR,
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      let n = 0;
      for (const t of TABLOLAR) {
        const { ad, pk, alanlar } = SEMA[t];
        for (const s of b.satirlar(t)) for (const [alan, d] of Object.entries(s)) {
          n++;
          const a = alanlar[alan];
          if (!a) kural(false, String(s[pk]), `${ad}.${alan} veri modelinde yok`);
          else if (d !== null && d !== undefined) kural(tipeUyar(d, a.tip), String(s[pk]), `${ad}.${alan} beklenen türde değil: ${JSON.stringify(d)}`);
        }
      }
      return { gorulen: `${sayi(n)} değerde ${sayi(sorunlar.length)} tür hatası`, sorunlar };
    },
  },
  {
    no: 8, ad: "Geçerli durum değerleri", beklenen: "Durum, tür ve kanal değerleri veri modelindeki listelerden; kapıdan ziyaret yalnız check-in ya da tamamlandı; üyelik durumu bitiş tarihiyle uyumlu", gerekli: DOLU_TABLOLAR,
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      let n = 0;
      for (const t of TABLOLAR) {
        const { ad, pk, alanlar } = SEMA[t];
        for (const [alan, { degerler, bos }] of Object.entries(alanlar)) {
          if (!degerler) continue;
          for (const s of b.satirlar(t)) {
            n++;
            kural((bos && s[alan] === null) || degerler.includes(s[alan] as string), String(s[pk]), `${ad}.${alan} geçersiz: ${JSON.stringify(s[alan])}`);
          }
        }
      }
      for (const r of b.veri.bookings) if (r.Channel === "kapıdan") kural(geldi(r), r.BookingID, `kapıdan ziyaretin durumu "${r.Status}" olamaz`);
      for (const m of b.veri.memberships) {
        if (m.Status === "iptal") continue;
        kural(m.Status === (m.EndAt >= DONEM_SONU ? "aktif" : "sona erdi"), m.MembershipID, `bitiş ${m.EndAt}, durum "${m.Status}"`);
      }
      const gozlemler = b.veri.customers.some((c) => c.Status === "arşiv") ? [] : ['Hiçbir müşteri "arşiv" durumunda değil; arşiv filtresi bu veriyle denenemez.'];
      return { gorulen: `${sayi(n)} değerde ${sayi(sorunlar.length)} geçersiz`, sorunlar, gozlemler };
    },
  },
  {
    no: 9, ad: "Tarih aralığı", beklenen: "Planlar 1 Ocak 2026 – 31 Ocak 2027 içinde, olaylar en geç 31 Ocak 2027 12.00'de; kampanya olayı kampanya tarihleri içinde. Üyelik bitişi ileri tarihli olabilir", gerekli: DOLU_TABLOLAR,
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      const bas = gunMs(DONEM_BASI), son = gunMs(DONEM_SONU) + GUN_MS, simdi = ms(VERI_ANI);
      let n = 0, ilk = Infinity, enSon = -Infinity;
      const olay = (id: string, alan: string, t: string | null) => {
        if (t === null) return;
        n++;
        const z = ms(t);
        if (z < ilk) ilk = z;
        if (z > enSon) enSon = z;
        kural(z >= bas && z <= simdi, id, `${alan} aralık dışında: ${t}`);
      };
      const icinde = (id: string, alan: string, g: string, ust: string = DONEM_SONU) => { n++; kural(g >= DONEM_BASI && g <= ust, id, `${alan} aralık dışında: ${g}`); };
      for (const x of b.veri.customers) olay(x.CustomerID, "CreatedAt", x.CreatedAt);
      for (const x of b.veri.bookings) {
        olay(x.BookingID, "CreatedAt", x.CreatedAt);
        olay(x.BookingID, "CancelledAt", x.CancelledAt);
        olay(x.BookingID, "RefundedAt", x.RefundedAt);
        n++;
        kural(ms(x.StartAt) >= bas && ms(x.StartAt) < son, x.BookingID, `StartAt aralık dışında: ${x.StartAt}`);
        if (x.EndAt !== null) { n++; kural(ms(x.EndAt) > bas && ms(x.EndAt) <= son, x.BookingID, `EndAt aralık dışında: ${x.EndAt}`); }
      }
      for (const x of b.veri.memberships) {
        olay(x.MembershipID, "PaidAt", x.PaidAt);
        olay(x.MembershipID, "CancelledAt", x.CancelledAt);
        olay(x.MembershipID, "RefundedAt", x.RefundedAt);
        icinde(x.MembershipID, "StartAt", x.StartAt);
        icinde(x.MembershipID, "EndAt", x.EndAt, UYELIK_SON_GUNU);
      }
      for (const x of b.veri.interactions) olay(x.InteractionID, "InteractionDate", x.InteractionDate);
      for (const x of b.veri.tickets) { olay(x.TicketID, "CreatedAt", x.CreatedAt); olay(x.TicketID, "ResolvedAt", x.ResolvedAt); }
      for (const x of b.veri.consents) olay(x.ConsentID, "UpdatedAt", x.UpdatedAt);
      for (const x of b.veri.campaigns) { icinde(x.CampaignID, "StartDate", x.StartDate); icinde(x.CampaignID, "EndDate", x.EndDate); }
      for (const x of b.veri.campaignEvents) {
        olay(x.EventID, "EventDate", x.EventDate);
        const k = b.kampanya.get(x.CampaignID);
        if (k) kural(gunu(x.EventDate) >= k.StartDate && gunu(x.EventDate) <= k.EndDate, x.EventID, `kampanya tarihleri dışında: ${x.EventDate}`);
      }
      const yaz = (z: number) => (Number.isFinite(z) ? new Date(z + 3 * SAAT).toISOString().slice(0, 16).replace("T", " ") : "–");
      return { gorulen: `${sayi(n)} tarih; olaylar ${yaz(ilk)} – ${yaz(enSon)}`, sorunlar };
    },
  },
  {
    no: 10, ad: "Olay sırası", beklenen: "Müşteri kaydı ≤ rezervasyon kaydı ≤ iptal ≤ başlangıç < bitiş; ödeme günü ≤ üyelik başlangıcı ≤ bitiş; açılış ≤ çözüm; iade işlemden sonra; yaşanmamış ziyaret tamamlanmış görünmez", gerekli: DOLU_TABLOLAR,
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      const simdi = ms(VERI_ANI);
      let n = 0;
      const sirali = (id: string, once: string | null, sonra: string | null, ne: string) => { n++; kural(ms(once) <= ms(sonra), id, `${ne}: ${once} sonra ${sonra}`); };
      /** Müşterisi bulunamayan kayıt 6. kontrolde yakalanır */
      const kayittanSonra = (id: string, musteri: string, t: string, ne: string) => { const m = b.musteri.get(musteri); if (m) sirali(id, m.CreatedAt, t, `müşteri kaydı ${ne} geç`); };
      for (const x of b.veri.bookings) {
        const id = x.BookingID;
        kayittanSonra(id, x.CustomerID, x.CreatedAt, "rezervasyon kaydından");
        sirali(id, x.CreatedAt, x.StartAt, "rezervasyon kaydı başlangıçtan geç");
        if (x.CancelledAt !== null) {
          sirali(id, x.CreatedAt, x.CancelledAt, "rezervasyon kaydı iptalden geç");
          sirali(id, x.CancelledAt, x.StartAt, "iptal başlangıçtan geç");
        }
        if (x.EndAt !== null) { n++; kural(ms(x.StartAt) < ms(x.EndAt), id, `bitiş başlangıçtan sonra değil: ${x.StartAt} – ${x.EndAt}`); }
        if (x.RefundedAt !== null) sirali(id, x.CancelledAt ?? x.StartAt, x.RefundedAt, "iade işlemden önce");
        const basladi = ms(x.StartAt) <= simdi, bitti = ms(x.EndAt ?? x.StartAt) <= simdi;
        n++;
        if (x.Status === "tamamlandı") kural(bitti, id, `${x.EndAt ?? x.StartAt} henüz gelmedi ama durum "tamamlandı"`);
        else if (x.Status === "check-in" || x.Status === "no-show") kural(basladi, id, `başlangıç ${x.StartAt} henüz gelmedi ama durum "${x.Status}"`);
        if (["beklemede", "onaylandı", "check-in"].includes(x.Status)) kural(!bitti, id, `${x.EndAt ?? x.StartAt} geçti ama durum hâlâ "${x.Status}"`);
      }
      for (const x of b.veri.memberships) {
        const id = x.MembershipID;
        kayittanSonra(id, x.CustomerID, x.PaidAt, "üyelik ödemesinden");
        n += 2;
        kural(gunu(x.PaidAt) <= x.StartAt, id, `ödeme ${x.PaidAt}, başlangıç ${x.StartAt}`);
        kural(x.StartAt <= x.EndAt, id, `başlangıç ${x.StartAt}, bitiş ${x.EndAt}`);
        if (x.CancelledAt !== null) sirali(id, x.PaidAt, x.CancelledAt, "iptal ödemeden önce");
        if (x.RefundedAt !== null) sirali(id, x.CancelledAt ?? x.PaidAt, x.RefundedAt, "iade işlemden önce");
        const onceki = b.uyelik.get(x.RenewedFromID ?? "");
        if (onceki) { n++; kural(x.StartAt > onceki.EndAt, id, `yenileme ${x.StartAt}, önceki dönem ${onceki.EndAt} tarihinde bitiyor`); }
      }
      for (const x of b.veri.interactions) kayittanSonra(x.InteractionID, x.CustomerID, x.InteractionDate, "etkileşimden");
      for (const x of b.veri.tickets) {
        kayittanSonra(x.TicketID, x.CustomerID, x.CreatedAt, "destek talebinden");
        if (x.ResolvedAt !== null) sirali(x.TicketID, x.CreatedAt, x.ResolvedAt, "çözüm açılıştan önce");
        const r = b.rezervasyon.get(x.BookingID ?? "");
        if (r) sirali(x.TicketID, r.CreatedAt, x.CreatedAt, "talep, konusu olan rezervasyondan önce");
      }
      for (const x of b.veri.campaigns) { n++; kural(x.StartDate <= x.EndDate, x.CampaignID, `başlangıç ${x.StartDate}, bitiş ${x.EndDate}`); }
      for (const x of b.veri.campaignEvents) kayittanSonra(x.EventID, x.CustomerID, x.EventDate, "kampanya olayından");
      for (const x of b.veri.consents) kayittanSonra(x.ConsentID, x.CustomerID, x.UpdatedAt, "izin kaydından");
      return { gorulen: `${sayi(n)} sıra karşılaştırmasında ${sayi(sorunlar.length)} sorun`, sorunlar };
    },
  },
  {
    no: 11, ad: "Miktar ve fiyat aralığı", beklenen: "Miktar en az 1, fiyat ve indirim en az 0; süre ve ayrılan birim hizmet birimiyle uyumlu; fiyat satış anındaki fiyat: 1 Temmuz'dan önceki satış kataloğun %85–95'i, sonrası katalog fiyatı (alanda satış anı rezervasyon kaydıdır, kafede ziyaret günü de kabul edilir); tanışma ziyareti kişi başı bir kez", gerekli: ["services", "bookings", "bookingItems", "memberships"],
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      const beklenenFiyat = (hizmet: string, satis: string): readonly [number, number] | null => {
        const k = KATALOG[hizmet];
        if (!k) return null;
        const f = k[2] * 100;
        return gunu(satis) >= ZAM_GUNU ? [f, f] : [f * ESKI_FIYAT[0], f * ESKI_FIYAT[1]];
      };
      const fiyatYaz = ([a, z]: readonly [number, number]) => (a === z ? tl(a) : `${tl(a)} – ${tl(z)}`);
      for (const h of b.veri.services) {
        const k = KATALOG[h.ServiceID];
        kural(k !== undefined, h.ServiceID, "kitapçıktaki katalogda yok");
        if (k) kural(h.SpaceID === k[0] && h.Unit === k[1] && h.CurrentPrice === k[2] * 100, h.ServiceID, `katalogla uyuşmuyor: ${h.SpaceID ?? "alansız"}, ${h.Unit}, ${tl(h.CurrentPrice)}`);
      }
      for (const x of b.veri.menuItems) kural(aralikta(x.Calories, [0, 1000]), x.ServiceID, `kalori ${x.Calories}`);
      const tanisanlar = new Set<string>();
      for (const x of b.veri.bookingItems) {
        const id = x.BookingItemID;
        kural(Number.isInteger(x.Quantity) && x.Quantity >= 1, id, `miktar ${x.Quantity}`);
        kural(x.UnitPriceAtSale >= 0, id, `birim fiyat ${x.UnitPriceAtSale}`);
        kural(x.DiscountAmount >= 0, id, `indirim ${x.DiscountAmount}`);
        const r = b.rezervasyon.get(x.BookingID);
        const h = b.hizmet.get(x.ServiceID);
        if (!r || !h) continue; // 6. kontrolde yakalanır
        const f = beklenenFiyat(x.ServiceID, r.CreatedAt);
        // Kafe ürünü ziyaret sırasında da alınmış olabilir; kayıt bunu söylemediği için iki günün fiyatı da kabul edilir
        const ziyaretFiyati = h.ServiceType === "kafe" ? beklenenFiyat(x.ServiceID, r.StartAt) : null;
        if (f && !aralikta(x.UnitPriceAtSale, f) && !(ziyaretFiyati && aralikta(x.UnitPriceAtSale, ziyaretFiyati))) {
          kural(false, id, `${r.BookingID} satışı ${gunu(r.CreatedAt)}, ziyaret ${gunu(r.StartAt)}: ${h.ServiceName} ${tl(x.UnitPriceAtSale)}, beklenen ${fiyatYaz(f)}`);
        }
        if (x.ServiceID === TANISMA) {
          kural(!tanisanlar.has(r.CustomerID), id, `${r.CustomerID} için ikinci tanışma ziyareti`);
          tanisanlar.add(r.CustomerID);
        }
        if (h.SpaceID === null) continue;
        const saat = (ms(r.EndAt) - ms(r.StartAt)) / SAAT;
        const beklenenSaat = h.Unit === "dilim" ? 6 : h.Unit === "tam gün" ? 24 : h.Unit === "saat" ? x.Quantity : null;
        const beklenenBirim = h.Unit === "saat" ? 1 : x.Quantity;
        if (beklenenSaat !== null) kural(saat === beklenenSaat, r.BookingID, `${h.ServiceName}: süre ${saat} saat, ${beklenenSaat} olmalı`);
        kural(r.UnitsReserved === beklenenBirim, r.BookingID, `${h.ServiceName}: ayrılan birim ${r.UnitsReserved}, ${beklenenBirim} olmalı`);
      }
      for (const r of b.veri.bookings) if (r.SpaceID === null) kural(r.UnitsReserved === 0, r.BookingID, `alansız kayıtta ayrılan birim ${r.UnitsReserved}`);
      for (const m of b.veri.memberships) {
        const f = beklenenFiyat(m.ServiceID, m.PaidAt);
        if (f) kural(aralikta(m.PricePaid, f), m.MembershipID, `ödeme ${gunu(m.PaidAt)}: ${tl(m.PricePaid)}, beklenen ${fiyatYaz(f)}`);
      }
      return {
        gorulen: `${sayi(b.veri.bookingItems.length)} kalem ve ${sayi(b.veri.memberships.length)} üyelikte ${sayi(sorunlar.length)} sorun`, sorunlar,
      };
    },
  },
  {
    no: 12, ad: "Kalem aritmetiği ve iade", beklenen: "Miktar × fiyat − indirim negatif değil; iade 0 ile ödenen arasında; üyelik satışı rezervasyon kalemlerinde yok", gerekli: ["services", "bookings", "bookingItems", "memberships"],
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      let iade = 0;
      for (const x of b.veri.bookingItems) {
        kural(kalemTutari(x) >= 0, x.BookingItemID, `${x.Quantity} × ${tl(x.UnitPriceAtSale)} − ${tl(x.DiscountAmount)} = ${tl(kalemTutari(x))}`);
        kural(b.hizmet.get(x.ServiceID)?.ServiceType !== "üyelik", x.BookingItemID, "üyelik satışı kalem olarak yazılmış, gelir iki kez sayılır");
      }
      for (const x of b.veri.bookings) {
        if (x.RefundAmount !== 0) iade++;
        kural(x.RefundAmount >= 0 && x.RefundAmount <= b.toplam(x), x.BookingID, `iade ${tl(x.RefundAmount)}, kalem toplamı ${tl(b.toplam(x))}`);
      }
      for (const x of b.veri.memberships) {
        if (x.RefundAmount !== 0) iade++;
        kural(x.RefundAmount >= 0 && x.RefundAmount <= x.PricePaid, x.MembershipID, `iade ${tl(x.RefundAmount)}, ödenen ${tl(x.PricePaid)}`);
      }
      return { gorulen: `${sayi(b.veri.bookingItems.length)} kalem ve ${sayi(iade)} iadede ${sayi(sorunlar.length)} sorun`, sorunlar };
    },
  },
  {
    no: 13, ad: "Ortalama ücretli kullanım tutarı", beklenen: "150–300 TL; üyeliğe bağlı ziyaretler hariç, iade düşülmeden", gerekli: ["bookings", "bookingItems"],
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      const tutarlar = b.veri.bookings.filter((r) => geldi(r) && r.MembershipID === null).map((r) => b.toplam(r)).filter((t) => t > 0);
      if (tutarlar.length === 0) throw new Error("Üyelik dışı ücretli kullanım yok, ortalama hesaplanamaz");
      const ort = tutarlar.reduce((t, x) => t + x, 0) / tutarlar.length;
      const yazi = `${ONDALIK.format(ort / 100)} TL`;
      kural(aralikta(ort, [15000, 30000]), "Bookings", `ortalama ${yazi}`);
      return { gorulen: `${yazi} (${sayi(tutarlar.length)} ücretli kullanım)`, sorunlar };
    },
  },
  {
    no: 14, ad: "İptal ve no-show oranı", beklenen: "İptal %5–8, no-show %4–7; kapıdan ziyaretler paydaya girmez", gerekli: ["bookings"],
    calistir: ({ veri }) => {
      const { sorunlar, kural } = toplayici();
      const rez = veri.bookings.filter((r) => r.Channel !== "kapıdan");
      if (rez.length === 0) throw new Error("Rezervasyon yok, oran hesaplanamaz");
      const iptal = rez.filter((r) => r.Status === "iptal").length, noShow = rez.filter((r) => r.Status === "no-show").length;
      kural(aralikta(iptal / rez.length, [0.05, 0.08]), "Bookings", `iptal oranı ${yuzde(iptal, rez.length)}`);
      kural(aralikta(noShow / rez.length, [0.04, 0.07]), "Bookings", `no-show oranı ${yuzde(noShow, rez.length)}`);
      return { gorulen: `İptal ${yuzde(iptal, rez.length)}, no-show ${yuzde(noShow, rez.length)} (${sayi(rez.length)} rezervasyon)`, sorunlar };
    },
  },
  {
    no: 15, ad: "Davranış çeşitliliği ve aylık hacim", beklenen: "Altı davranış grubunun her biri müşterilerin en az %3'ü; 13 ayın her birinde yeni kayıt var ve kullanımın %0,5–25'i; öğrenci kullanımı temmuz–ağustosta düşük, sınavda yüksek; gece en az kullanılan dilim", gerekli: ["customers", "bookings", "memberships"],
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      // Gruplar üreticinin etiketinden değil, kullanım geçmişinden bulunur
      const gelisler = grupla(b.veri.bookings.filter(geldi), (r) => r.CustomerID);
      const uyeler = new Set(b.veri.memberships.map((m) => m.CustomerID));
      const simdi = ms(VERI_ANI);
      const gruplar: Record<string, number> = { "hiç gelmeyen": 0, "tek seferlik": 0, "ara sıra": 0, "düzenli": 0, "üye": 0, "pasifleşen": 0 };
      for (const c of b.veri.customers) {
        const z = (gelisler.get(c.CustomerID) ?? []).map((r) => ms(r.StartAt));
        const ay = Math.max(1, (simdi - Math.min(...z)) / (30 * GUN_MS));
        const grup = z.length === 0 ? "hiç gelmeyen" : uyeler.has(c.CustomerID) ? "üye" : z.length === 1 ? "tek seferlik"
          : z.length >= 4 && simdi - Math.max(...z) > 60 * GUN_MS ? "pasifleşen" : z.length / ay >= 2 ? "düzenli" : "ara sıra";
        gruplar[grup]!++;
      }
      const toplam = b.veri.customers.length;
      for (const [ad, n] of Object.entries(gruplar)) kural(n / toplam >= 0.03, "Customers", `"${ad}" grubunda ${n} müşteri (${yuzde(n, toplam)})`);

      const aylar = Array.from({ length: 13 }, (_, i) => `${2026 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`);
      const kullanim = grupla(b.veri.bookings, (r) => r.StartAt.slice(0, 7));
      const kayit = grupla(b.veri.customers, (c) => c.CreatedAt.slice(0, 7));
      const hacim = aylar.map((a) => kullanim.get(a)?.length ?? 0);
      aylar.forEach((a, i) => {
        kural(aralikta(hacim[i]! / b.veri.bookings.length, [0.005, 0.25]), a, `${hacim[i]} kullanım (${yuzde(hacim[i]!, b.veri.bookings.length)})`);
        kural(kayit.has(a), a, "yeni müşteri kaydı yok");
      });

      const ogrenci = b.veri.bookings.filter((r) => b.musteri.get(r.CustomerID)?.CustomerType === "öğrenci");
      const gunluk = (bas: number, son: number) => ogrenci.filter((r) => ms(r.StartAt) >= bas && ms(r.StartAt) < son).length;
      const g = gunMs;
      const yaz = gunluk(g("2026-07-01"), g("2026-09-01")) / 62;
      const komsu = (gunluk(g("2026-05-01"), g("2026-07-01")) + gunluk(g("2026-09-01"), g("2026-11-01"))) / 122;
      kural(yaz < komsu, "Örüntü", `öğrenci kullanımı temmuz–ağustosta günde ${yaz.toFixed(1)}, komşu aylarda ${komsu.toFixed(1)}`);
      // Müşteri sayısı yıl boyunca arttığı için sınav haftaları yalnız önceki ve sonraki 14 günle kıyaslanır
      let sinav = 0, sinavGun = 0, cevre = 0, cevreGun = 0;
      for (const [x, y] of SINAVLAR) {
        const bas = g(x), son = g(y) + GUN_MS;
        const once = Math.max(g(DONEM_BASI), bas - 14 * GUN_MS), sonra = Math.min(g(DONEM_SONU) + GUN_MS, son + 14 * GUN_MS);
        sinav += gunluk(bas, son); sinavGun += (son - bas) / GUN_MS;
        cevre += gunluk(once, bas) + gunluk(son, sonra); cevreGun += (bas - once + sonra - son) / GUN_MS;
      }
      kural(sinav / sinavGun > cevre / cevreGun, "Örüntü", `öğrenci kullanımı sınavda günde ${(sinav / sinavGun).toFixed(1)}, çevresinde ${(cevre / cevreGun).toFixed(1)}`);
      const dilim = [0, 0, 0, 0];
      for (const r of b.veri.bookings) dilim[Math.floor(Number(r.StartAt.slice(11, 13)) / 6)]!++;
      kural(dilim[0]! < Math.min(...dilim.slice(1)), "Örüntü", `gece ${dilim[0]} kullanım, en az olan diğer dilim ${Math.min(...dilim.slice(1))}`);

      return {
        gorulen: `${Object.entries(gruplar).map(([ad, n]) => `${ad} ${n}`).join(", ")}; ayda ${sayi(Math.min(...hacim))}–${sayi(Math.max(...hacim))} kullanım; gece ${yuzde(dilim[0]!, b.veri.bookings.length)}`,
        sorunlar,
      };
    },
  },
  {
    no: 16, ad: "Sentetik kimlik ve iletişim alanları", beklenen: "Her müşteri IsSynthetic ve \"Müşteri 0001\" biçiminde; e-posta, telefon, bağlantı ya da kimlik numarası yok; kampanya olayı yalnız önceden izin verilmiş kanalda", gerekli: ["customers", "interactions", "tickets", "campaignEvents", "campaigns", "consents"],
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      for (const c of b.veri.customers) {
        kural(c.IsSynthetic === true, c.CustomerID, "IsSynthetic işareti yok");
        kural(/^Müşteri \d{4}$/.test(c.DisplayName), c.CustomerID, "görünen ad \"Müşteri 0001\" biçiminde değil");
      }
      for (const t of b.veri.tickets) kural(t.AssignedTo === null || /^Çalışan \d+$/.test(t.AssignedTo), t.TicketID, "sorumlu \"Çalışan 1\" biçiminde değil");
      // Sorunlu değerin kendisi yazılmaz; gerçek veri sızmışsa rapor onu çoğaltmasın
      const kisisel = /\S+@\S+\.\S+|https?:\/\/|www\.|(?:\+?90|0)?[\s(]*5\d{2}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}|\d{10,}/i;
      for (const t of TABLOLAR) {
        const { ad, pk, alanlar } = SEMA[t];
        for (const s of b.satirlar(t)) for (const [alan, d] of Object.entries(s)) {
          kural(alan in alanlar || !/mail|posta|phone|telefon|gsm|adres|address|soyad|surname|tckn|kimlik/i.test(alan), String(s[pk]), `${ad}.${alan}: iletişim ya da kimlik alanı`);
          const serbest = !(alan in alanlar) || (alanlar[alan]!.tip === "metin" && !alanlar[alan]!.degerler && !alanlar[alan]!.fk && alan !== pk);
          if (serbest && typeof d === "string") kural(!kisisel.test(d), String(s[pk]), `${ad}.${alan}: iletişim bilgisine benzeyen metin`);
        }
      }
      const izin = new Map(b.veri.consents.map((c) => [`${c.CustomerID}|${c.Channel}`, c]));
      for (const e of b.veri.campaignEvents) {
        const k = b.kampanya.get(e.CampaignID);
        if (!k) continue;
        const i = izin.get(`${e.CustomerID}|${k.Channel}`);
        kural(i?.PermissionStatus === "izinli" && ms(i.UpdatedAt) <= ms(e.EventDate), e.EventID, `${e.CustomerID} için olaydan önce verilmiş ${k.Channel} izni yok`);
      }
      return { gorulen: `${sayi(b.veri.customers.length)} müşteri ve ${sayi(b.veri.campaignEvents.length)} kampanya olayında ${sayi(sorunlar.length)} sorun`, sorunlar };
    },
  },
  {
    no: 17, ad: "Alan kapasitesi", beklenen: "Aynı anda tutulan birim SellableUnits değerini aşmaz (iptal dışındaki her durum yer tutar)", gerekli: ["spaces", "services", "bookings", "bookingItems"],
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      for (const a of b.veri.spaces) {
        const k = KAPASITE[a.SpaceID];
        kural(k !== undefined && a.SellableUnits === k[0] && a.MaxPeople === k[1], a.SpaceID, `kapasite veri modelinden farklı: ${a.SellableUnits} birim, ${a.MaxPeople} kişi`);
      }
      type Hareket = { z: number; birim: number; id: string };
      const hareketler = new Map<string, Hareket[]>(b.veri.spaces.map((a) => [a.SpaceID, []]));
      const tut = (alan: string, bas: string, bit: string, birim: number, id: string) =>
        hareketler.get(alan)?.push({ z: ms(bas), birim, id }, { z: ms(bit), birim: -birim, id });
      for (const r of b.veri.bookings) {
        if (r.SpaceID === null || r.EndAt === null || r.Status === "iptal") continue;
        tut(r.SpaceID, r.StartAt, r.EndAt, r.UnitsReserved, r.BookingID);
      }
      const dolu: string[] = [];
      for (const [alan, liste] of hareketler) {
        // Aynı anda biten ve başlayan çakışmaz: önce çıkışlar işlenir
        liste.sort((x, y) => x.z - y.z || x.birim - y.birim);
        const sinir = KAPASITE[alan]?.[0] ?? 0;
        let simdi = 0, enCok = 0;
        for (const h of liste) {
          simdi += h.birim;
          enCok = Math.max(enCok, simdi);
          if (h.birim > 0) kural(simdi <= sinir, h.id, `${alan}: bu kayıtla aynı anda ${simdi} birim tutuluyor, en çok ${sinir}`);
        }
        dolu.push(`${alan} ${enCok}/${sinir}`);
      }
      return { gorulen: `Aynı anda en çok: ${dolu.join(", ")}`, sorunlar };
    },
  },
  {
    no: 18, ad: "Üyelik ziyareti", beklenen: "MembershipID dolu ziyaret aynı müşterinin, ziyaret günü geçerli ve o ana kadar iptal edilmemiş üyeliğine bağlı; yalnız FOCUS masasında 6 saatlik dilim, tam gün değil; alan kaleminin tamamı indirimli", gerekli: ["memberships", "bookings", "bookingItems", "services"],
    calistir: (b) => {
      const { sorunlar, kural } = toplayici();
      let n = 0, odemedenOnce = 0;
      for (const r of b.veri.bookings) {
        if (r.MembershipID === null) continue;
        const alanKalemi = (b.kalemler.get(r.BookingID) ?? []).find((k) => b.hizmet.get(k.ServiceID)?.SpaceID != null);
        const kapsanan = r.SpaceID === "SP2";
        n++;
        const m = b.uyelik.get(r.MembershipID);
        kural(m !== undefined, r.BookingID, `üyelik ${r.MembershipID} yok`);
        if (!m) continue;
        if (ms(r.StartAt) < ms(m.PaidAt)) odemedenOnce++;
        kural(m.CustomerID === r.CustomerID, r.BookingID, `ziyaret ${r.CustomerID}, üyelik ${m.CustomerID} adına`);
        kural(gunu(r.StartAt) >= m.StartAt && gunu(r.StartAt) <= m.EndAt, r.BookingID, `ziyaret ${gunu(r.StartAt)}, üyelik ${m.StartAt} – ${m.EndAt}`);
        kural(m.CancelledAt === null || ms(r.StartAt) < ms(m.CancelledAt), r.BookingID, `ziyaret ${r.StartAt}, üyelik ${m.CancelledAt} anında iptal edilmiş`);
        kural(kapsanan, r.BookingID, `üyelik ${r.SpaceID ?? "alansız"} kullanımını karşılamaz`);
        const birim = alanKalemi && b.hizmet.get(alanKalemi.ServiceID)?.Unit;
        kural(!birim || birim === "dilim", r.BookingID, `üyelik yalnız 6 saatlik dilimi karşılar, kalem birimi "${birim}"`);
        if (alanKalemi) kural(kalemTutari(alanKalemi) === 0, r.BookingID, `üyelikle karşılanan kalemin tutarı ${tl(kalemTutari(alanKalemi))}`);
      }
      return {
        gorulen: `${sayi(n)} üyelik ziyaretinde ${sayi(sorunlar.length)} sorun`, sorunlar,
        gozlemler: [
          ...(odemedenOnce > 0 ? [`${sayi(odemedenOnce)} üyelik ziyareti, üyeliğin ilk gününde ama ödeme saatinden önce başlamış. Kural gün üzerinden yazıldığı için hata sayılmadı.`] : []),
        ],
      };
    },
  },
];

/** 18 kontrolü sırayla çalıştırır. Bakılacak kayıt yoksa ya da kontrol hata verirse sonuç NOT RUN olur, PASS sayılmaz. */
export function denetle(veri: Veri): DenetimSonucu[] {
  let baglam: Baglam | null = null;
  let baglamHatasi = "";
  const eksik = TABLOLAR.filter((t) => !Array.isArray(veri[t]));
  if (eksik.length > 0) baglamHatasi = `Tablo bulunamadı: ${eksik.map((t) => SEMA[t].ad).join(", ")}`;
  else baglam = new Baglam(veri);

  return KONTROLLER.map(({ no, ad, beklenen, gerekli, calistir }): DenetimSonucu => {
    const calismadi = (neden: string): DenetimSonucu => ({ no, ad, beklenen, sonuc: "NOT RUN", gorulen: neden, sorunlar: [], gozlemler: [] });
    if (!baglam) return calismadi(baglamHatasi);
    const bos = gerekli.filter((t) => veri[t].length === 0);
    if (bos.length > 0) return calismadi(`Bakılacak kayıt yok: ${bos.map((t) => SEMA[t].ad).join(", ")}`);
    try {
      const c = calistir(baglam);
      return { no, ad, beklenen, sonuc: c.sorunlar.length > 0 ? "FAIL" : "PASS", gorulen: c.gorulen, sorunlar: c.sorunlar, gozlemler: c.gozlemler ?? [] };
    } catch (e) {
      return calismadi(`Kontrol çalışamadı: ${e instanceof Error ? e.message : String(e)}`);
    }
  });
}
