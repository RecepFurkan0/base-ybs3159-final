import { RFM_ADLARI } from "./tipler.ts";
import type { Booking, BookingItem, RezervasyonDurumu, Veri } from "./tipler.ts";

export interface Sorun {
  kural: string;
  kayit: string;
  aciklama: string;
}

/** İptal dışındaki her rezervasyon yeri tutar; onay bekleyen de tutar ki aynı yer iki kez verilmesin. */
export const yerTutar = (durum: RezervasyonDurumu) => durum !== "iptal";

export const DURUM_GECISLERI: Record<RezervasyonDurumu, readonly RezervasyonDurumu[]> = {
  beklemede: ["onaylandı", "iptal"],
  "onaylandı": ["check-in", "iptal", "no-show"],
  "check-in": ["tamamlandı"],
  "tamamlandı": [],
  iptal: [],
  "no-show": [],
};

export const kalemTutari = (k: BookingItem) => k.Quantity * k.UnitPriceAtSale - k.DiscountAmount;

const ms = (an: string) => Date.parse(an);
const SAAT = 3_600_000;
/** Anın yerel (+03:00) günü; gün alanlarıyla karşılaştırmak için. */
export const gunu = (an: string) => new Date(ms(an) + 3 * SAAT).toISOString().slice(0, 10);

/** Aynı anda bir alanda tutulan birim SellableUnits değerini aşıyor mu? */
export function kapasiteSorunlari(veri: Veri): Sorun[] {
  const sorunlar: Sorun[] = [];
  for (const alan of veri.spaces) {
    const olaylar: { an: number; fark: number; kayit: string }[] = [];
    const ekle = (bas: string, bit: string, birim: number, kayit: string) =>
      olaylar.push({ an: ms(bas), fark: birim, kayit }, { an: ms(bit), fark: -birim, kayit });

    for (const b of veri.bookings) {
      if (b.SpaceID !== alan.SpaceID || b.EndAt === null || !yerTutar(b.Status)) continue;
      ekle(b.StartAt, b.EndAt, b.UnitsReserved, b.BookingID);
    }

    // Aynı anda biten önce düşülür: 12:00'de biten ile 12:00'de başlayan çakışmaz
    olaylar.sort((x, y) => x.an - y.an || x.fark - y.fark);
    let dolu = 0;
    for (const o of olaylar) {
      dolu += o.fark;
      if (o.fark > 0 && dolu > alan.SellableUnits) {
        sorunlar.push({ kural: "kapasite", kayit: o.kayit, aciklama: `${alan.SpaceName}: ${dolu} birim, sınır ${alan.SellableUnits}` });
      }
    }
  }
  return sorunlar;
}

/** docs/veri-modeli.md bölüm 5'teki tutarlılık kuralları. Boş dizi: sorun yok. */
export function tutarlilikSorunlari(veri: Veri): Sorun[] {
  const sorunlar = kapasiteSorunlari(veri);
  const bak = (kosul: boolean, kural: string, kayit: string, aciklama: string) => {
    if (!kosul) sorunlar.push({ kural, kayit, aciklama });
  };

  const musteri = new Map(veri.customers.map((x) => [x.CustomerID, x]));
  const alan = new Map(veri.spaces.map((x) => [x.SpaceID, x]));
  const hizmet = new Map(veri.services.map((x) => [x.ServiceID, x]));
  const rezervasyon = new Map(veri.bookings.map((x) => [x.BookingID, x]));
  const uyelik = new Map(veri.memberships.map((x) => [x.MembershipID, x]));
  const kampanya = new Map(veri.campaigns.map((x) => [x.CampaignID, x]));
  const kalemler = new Map<string, BookingItem[]>();
  for (const k of veri.bookingItems) {
    bak(rezervasyon.has(k.BookingID), "yabancı anahtar", k.BookingItemID, "Rezervasyon yok");
    bak(hizmet.has(k.ServiceID), "yabancı anahtar", k.BookingItemID, "Hizmet yok");
    bak(k.Quantity > 0 && k.UnitPriceAtSale >= 0 && k.DiscountAmount >= 0 && kalemTutari(k) >= 0, "kalem tutarı", k.BookingItemID, "Miktar, fiyat ya da indirim geçersiz");
    const l = kalemler.get(k.BookingID);
    if (l) l.push(k);
    else kalemler.set(k.BookingID, [k]);
  }

  const iade = (id: string, tutar: number, iadeAni: string | null, odenen: number, enErken: string) => {
    bak(tutar >= 0 && tutar <= odenen, "iade", id, "İade negatif ya da ödenenden büyük");
    bak(tutar > 0 === (iadeAni !== null), "iade", id, "İade tutarı ve tarihi birlikte dolu olmalı");
    if (iadeAni) bak(ms(iadeAni) >= ms(enErken), "olay sırası", id, "İade işlemden önce");
  };

  for (const h of veri.services) bak(h.SpaceID === null || alan.has(h.SpaceID), "yabancı anahtar", h.ServiceID, "Alan yok");

  for (const m of veri.memberships) {
    const id = m.MembershipID;
    const kisi = musteri.get(m.CustomerID);
    bak(kisi !== undefined, "yabancı anahtar", id, "Müşteri yok");
    bak(hizmet.get(m.ServiceID)?.ServiceType === "üyelik", "yabancı anahtar", id, "Üyelik hizmeti değil");
    if (kisi) bak(ms(m.PaidAt) >= ms(kisi.CreatedAt), "olay sırası", id, "Ödeme kayıttan önce");
    bak(m.StartAt <= m.EndAt && gunu(m.PaidAt) <= m.StartAt, "olay sırası", id, "Ödeme, başlangıç, bitiş sırası bozuk");
    bak((m.Status === "iptal") === (m.CancelledAt !== null), "iptal", id, "İptal durumu ve tarihi uyuşmuyor");
    if (m.RenewedFromID !== null) {
      const onceki = uyelik.get(m.RenewedFromID);
      bak(onceki?.CustomerID === m.CustomerID && onceki.EndAt < m.StartAt, "yenileme", id, "Önceki üyelik yok, başkasına ait ya da bitmemiş");
    }
    iade(id, m.RefundAmount, m.RefundedAt, m.PricePaid, m.PaidAt);
  }

  for (const b of veri.bookings) {
    const id = b.BookingID;
    const kisi = musteri.get(b.CustomerID);
    const liste = kalemler.get(id) ?? [];
    bak(kisi !== undefined, "yabancı anahtar", id, "Müşteri yok");
    bak(liste.length > 0, "kalem", id, "Rezervasyonun kalemi yok");
    if (kisi) bak(ms(b.CreatedAt) >= ms(kisi.CreatedAt), "olay sırası", id, "Rezervasyon müşteri kaydından önce");
    bak(ms(b.StartAt) >= ms(b.CreatedAt), "olay sırası", id, "Başlangıç rezervasyon anından önce");
    bak((b.Status === "iptal") === (b.CancelledAt !== null), "iptal", id, "İptal durumu ve tarihi uyuşmuyor");
    if (b.CancelledAt) bak(ms(b.CancelledAt) >= ms(b.CreatedAt) && ms(b.CancelledAt) <= ms(b.StartAt), "olay sırası", id, "İptal, kayıt ile başlangıç arasında değil");
    bak(b.Channel !== "kapıdan" || b.Status === "check-in" || b.Status === "tamamlandı", "kapıdan ziyaret", id, "Kapıdan ziyaret yalnız check-in ya da tamamlandı olabilir");
    iade(id, b.RefundAmount, b.RefundedAt, liste.reduce((t, k) => t + kalemTutari(k), 0), b.CreatedAt);

    const alanKalemleri = liste.flatMap((k) => {
      const h = hizmet.get(k.ServiceID);
      return h && h.SpaceID !== null ? [{ k, h }] : [];
    });
    bak(!liste.some((k) => hizmet.get(k.ServiceID)?.ServiceType === "üyelik"), "kalem", id, "Üyelik satışı Memberships tablosuna yazılır");

    if (b.SpaceID === null) {
      bak(alanKalemleri.length === 0 && b.UnitsReserved === 0 && b.EndAt === null && b.Channel === "kapıdan", "alan ve hizmet", id, "Alansız kayıt yalnız kapıdan kafe alışverişi olabilir");
    } else {
      const a = alan.get(b.SpaceID);
      const ilk = alanKalemleri[0];
      bak(a !== undefined, "yabancı anahtar", id, "Alan yok");
      bak(b.EndAt !== null && ms(b.EndAt) > ms(b.StartAt), "olay sırası", id, "Bitiş başlangıçtan sonra değil");
      bak(alanKalemleri.length === 1 && ilk?.h.SpaceID === b.SpaceID, "alan ve hizmet", id, "Tek alan hizmeti olmalı ve ayrılan alanla uyuşmalı");
      if (ilk && b.EndAt !== null) {
        const saat = (ms(b.EndAt) - ms(b.StartAt)) / SAAT;
        const { Unit } = ilk.h;
        const adet = ilk.k.Quantity;
        const uygun =
          Unit === "dilim" ? saat === 6 && b.UnitsReserved === adet
          : Unit === "tam gün" ? saat === 24 && b.UnitsReserved === adet
          : Unit === "saat" ? saat === adet && b.UnitsReserved === 1
          : false;
        bak(uygun, "süre ve birim", id, `${Unit}: ${saat} saat, miktar ${adet}, ayrılan ${b.UnitsReserved}`);
      }
    }

    if (b.MembershipID !== null) {
      const m = uyelik.get(b.MembershipID);
      const g = gunu(b.StartAt);
      bak(m?.CustomerID === b.CustomerID, "üyelik", id, "Üyelik yok ya da başka müşteriye ait");
      if (m) bak(m.StartAt <= g && g <= m.EndAt && (m.CancelledAt === null || ms(b.StartAt) < ms(m.CancelledAt)), "üyelik", id, "Ziyaret üyelik süresi dışında");
      bak(alanKalemleri.every(({ k, h }) => h.ServiceType === "sessiz çalışma" && h.Unit === "dilim" && kalemTutari(k) === 0) && alanKalemleri.length > 0, "üyelik", id, "Üyelik yalnız FOCUS masasının 6 saatlik dilimini karşılar, tutar 0 olur");
    }
  }

  for (const t of veri.tickets) {
    const id = t.TicketID;
    const kisi = musteri.get(t.CustomerID);
    bak(kisi !== undefined, "yabancı anahtar", id, "Müşteri yok");
    if (kisi) bak(ms(t.CreatedAt) >= ms(kisi.CreatedAt), "olay sırası", id, "Talep müşteri kaydından önce");
    if (t.BookingID !== null) bak(rezervasyon.get(t.BookingID)?.CustomerID === t.CustomerID, "yabancı anahtar", id, "Rezervasyon yok ya da başka müşteriye ait");
    bak((t.Status === "çözüldü" || t.Status === "kapandı") === (t.ResolvedAt !== null), "talep", id, "Çözüm durumu ve zamanı uyuşmuyor");
    if (t.ResolvedAt) bak(ms(t.ResolvedAt) >= ms(t.CreatedAt), "olay sırası", id, "Çözüm açılıştan önce");
  }

  for (const i of veri.interactions) {
    const kisi = musteri.get(i.CustomerID);
    bak(kisi !== undefined && ms(i.InteractionDate) >= ms(kisi.CreatedAt), "yabancı anahtar", i.InteractionID, "Müşteri yok ya da etkileşim kayıttan önce");
  }

  const izin = new Map<string, Veri["consents"][number]>();
  for (const c of veri.consents) {
    const anahtar = `${c.CustomerID}|${c.Channel}`;
    bak(musteri.has(c.CustomerID), "yabancı anahtar", c.ConsentID, "Müşteri yok");
    bak(!izin.has(anahtar), "izin", c.ConsentID, "Aynı müşteri ve kanal için ikinci kayıt");
    izin.set(anahtar, c);
  }
  for (const e of veri.campaignEvents) {
    const id = e.EventID;
    const k = kampanya.get(e.CampaignID);
    const kisi = musteri.get(e.CustomerID);
    bak(k !== undefined && kisi !== undefined, "yabancı anahtar", id, "Kampanya ya da müşteri yok");
    if (k && kisi) {
      const g = gunu(e.EventDate);
      const i = izin.get(`${e.CustomerID}|${k.Channel}`);
      bak(k.StartDate <= g && g <= k.EndDate, "kampanya", id, "Olay kampanya tarihleri dışında");
      bak(k.TargetSegment === null || (RFM_ADLARI as readonly string[]).includes(k.TargetSegment) || k.TargetSegment === kisi.CustomerType, "kampanya", id, "Müşteri hedef grupta değil");
      bak(i?.PermissionStatus === "izinli" && ms(i.UpdatedAt) <= ms(e.EventDate), "izin", id, "Bu kanal için izin yok");
    }
    const r = e.BookingID === null ? undefined : rezervasyon.get(e.BookingID);
    bak(e.EventType === "dönüşüm" ? r?.CustomerID === e.CustomerID : e.BookingID === null, "dönüşüm", id, "Dönüşüm aynı müşterinin bir rezervasyonuna bağlı olmalı");
  }
  return sorunlar;
}

/** Rezervasyonun şu an geçebileceği durumlar. Sunucu aynı kuralı uygular (backend/lib/crm.js). */
export function simdikiGecisler(b: Booking, simdi: number): RezervasyonDurumu[] {
  const bas = ms(b.StartAt);
  return DURUM_GECISLERI[b.Status].filter((d) => {
    if (d === "check-in") return simdi >= bas - SAAT;
    if (d === "no-show" || d === "tamamlandı") return simdi >= bas;
    if (d === "iptal") return simdi <= bas;
    return true;
  });
}
