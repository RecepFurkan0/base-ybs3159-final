import { gunu } from "./kurallar.ts";
import type { KpiVerisi } from "./kpi.ts";
import { rfmSatirlari, type PanoVerisi } from "./pano.ts";
import { EDINIM_KANALLARI, KAMPANYA_OLAYLARI, RFM_ADLARI } from "./tipler.ts";
import type { Campaign, Customer, Gun, HedefSegment, IletisimKanali, Kurus, Veri } from "./tipler.ts";

/* Pazarlama ekranının hesapları (gereksinimler PZ-1, PZ-2, PZ-3). */

type Olay = (typeof KAMPANYA_OLAYLARI)[number];

export interface KampanyaSatiri {
  kampanya: Campaign;
  /** Her olay türünde benzersiz müşteri sayısı: aynı kişinin üç tıklaması bir kişidir */
  kisi: Record<Olay, number>;
  /** Bütçe ÷ dönüşen kişi; dönüşen yoksa null */
  donusumBasi: Kurus | null;
}

/** PZ-1: her kampanyanın görüntüleyen, tıklayan, başvuran ve dönüşen müşterileri */
export function kampanyaHunileri(veri: Veri): KampanyaSatiri[] {
  const kumeler = new Map<string, Record<Olay, Set<string>>>();
  for (const c of veri.campaigns) {
    kumeler.set(c.CampaignID, Object.fromEntries(KAMPANYA_OLAYLARI.map((o) => [o, new Set<string>()])) as Record<Olay, Set<string>>);
  }
  for (const e of veri.campaignEvents) kumeler.get(e.CampaignID)?.[e.EventType].add(e.CustomerID);
  return veri.campaigns.map((kampanya) => {
    const k = kumeler.get(kampanya.CampaignID)!;
    const kisi = Object.fromEntries(KAMPANYA_OLAYLARI.map((o) => [o, k[o].size])) as Record<Olay, number>;
    return { kampanya, kisi, donusumBasi: kisi["dönüşüm"] === 0 ? null : Math.round(kampanya.Budget / kisi["dönüşüm"]) };
  });
}

export interface KanalSatiri {
  kanal: Customer["AcquisitionChannel"];
  kayitli: number;
  /** Kayıt tarihinden sonra en az bir ücretli kullanımı olan */
  ucretli: number;
}

/** PZ-2: edinim kanalı başına kayıtlı ve ücretli müşteri; dönem kaydın açıldığı güne göre süzülür */
export function edinimKanallari(v: KpiVerisi, bas: Gun, bit: Gun): KanalSatiri[] {
  return EDINIM_KANALLARI.map((kanal) => {
    const musteriler = v.veri.customers.filter((c) => c.AcquisitionChannel === kanal && gunu(c.CreatedAt) >= bas && gunu(c.CreatedAt) <= bit);
    return { kanal, kayitli: musteriler.length, ucretli: musteriler.filter((c) => v.ilkUcretli.has(c.CustomerID)).length };
  });
}

export interface HedefListe {
  /** Segmentteki, arşivde olmayan müşteriler */
  segmentte: number;
  /** Bu kanalda izni olmadığı için çıkarılanlar */
  izinsiz: number;
  /** Arşivdeki müşteriler hiç listeye girmez */
  arsiv: number;
  hedef: Customer[];
}

/** PZ-3: segmentteki kişilerden yalnız o kanalda izin verenler hedeflenir */
export function hedefListe(veri: Veri, uyan: (c: Customer) => boolean, kanal: IletisimKanali): HedefListe {
  // Kişi + kanal için en son izin kaydı geçerlidir; kaydı olmayan izinsiz sayılır
  const son = new Map<string, { an: string; izinli: boolean }>();
  for (const r of veri.consents) {
    if (r.Channel !== kanal) continue;
    const onceki = son.get(r.CustomerID);
    if (!onceki || r.UpdatedAt > onceki.an) son.set(r.CustomerID, { an: r.UpdatedAt, izinli: r.PermissionStatus === "izinli" });
  }
  const secilen = veri.customers.filter(uyan);
  const aktif = secilen.filter((c) => c.Status === "aktif");
  const hedef = aktif.filter((c) => son.get(c.CustomerID)?.izinli === true);
  return { segmentte: aktif.length, izinsiz: aktif.length - hedef.length, arsiv: secilen.length - aktif.length, hedef };
}

/** Kampanyanın hedef grubuna uyan müşteri: tip, davranış segmenti ya da herkes (null) */
export function hedefUyan(v: PanoVerisi, hedef: HedefSegment | null): (c: Customer) => boolean {
  if (hedef === null) return () => true;
  if (!(RFM_ADLARI as readonly string[]).includes(hedef)) return (c) => c.CustomerType === hedef;
  const kisiler = new Set(rfmSatirlari(v, null).filter((x) => x.rfm === hedef).map((x) => x.id));
  return (c) => kisiler.has(c.CustomerID);
}

/** Panelden oluşturulan, henüz olayı olmayan kampanyalar ve bugün gidebilecekleri kişiler; en yakın başlangıç önce */
export function planlananKampanyalar(v: PanoVerisi): { kampanya: Campaign; liste: HedefListe }[] {
  const olayli = new Set(v.veri.campaignEvents.map((e) => e.CampaignID));
  return v.veri.campaigns.filter((c) => !olayli.has(c.CampaignID)).sort((a, b) => a.StartDate.localeCompare(b.StartDate))
    .map((kampanya) => ({ kampanya, liste: hedefListe(v.veri, hedefUyan(v, kampanya.TargetSegment), kampanya.Channel) }));
}

export interface EpostaDurumu {
  /** Henüz almamış ya da gönderimi başarısız olmuş, e-posta izni olan gerçek müşteriler */
  alicilar: string[];
  gonderildi: number;
  hatali: number;
  /** Gönderim yarıda kaldı: ulaşıp ulaşmadığı bilinmiyor */
  belirsiz: number;
  /** İzinli ama örnek (sentetik) kayıt: e-posta adresi yok */
  sentetik: number;
}

/** Bir e-posta kampanyasının bugün kime gideceği ve şimdiye kadar kime gittiği */
export function epostaDurumu(v: PanoVerisi, kampanya: Campaign): EpostaDurumu {
  const giden = v.veri.campaignEmails.filter((e) => e.CampaignID === kampanya.CampaignID);
  const say = (d: string) => giden.filter((e) => e.MailStatus === d).length;
  const almis = new Set(giden.filter((e) => e.MailStatus !== "hata").map((e) => e.CustomerID));
  const { hedef } = hedefListe(v.veri, hedefUyan(v, kampanya.TargetSegment), "e-posta");
  const gercek = hedef.filter((c) => !c.IsSynthetic);
  return {
    alicilar: gercek.filter((c) => !almis.has(c.CustomerID)).map((c) => c.CustomerID),
    gonderildi: say("gönderildi"), hatali: say("hata"), belirsiz: say("bekliyor"), sentetik: hedef.length - gercek.length,
  };
}

/**
 * Kampanya geliri: kampanyanın dönüşüm olayına bağlı rezervasyonların net geliri
 * (kalem tutarları − iade). Yalnız check-in ya da tamamlandı olan rezervasyon gelir getirir.
 */
export function kampanyaGelirleri(v: KpiVerisi): Map<string, Kurus> {
  const gelir = new Map<string, Kurus>();
  for (const k of v.kullanimlar) {
    if (!k.bitti) continue;
    const toplam = [...k.gelir.values()].reduce((t, x) => t + x, 0) - [...k.iade.values()].reduce((t, x) => t + x, 0);
    gelir.set(k.b.BookingID, toplam);
  }
  const sonuc = new Map<string, Kurus>(v.veri.campaigns.map((c) => [c.CampaignID, 0]));
  const sayildi = new Set<string>();
  for (const e of v.veri.campaignEvents) {
    if (e.EventType !== "dönüşüm" || e.BookingID === null) continue;
    const anahtar = `${e.CampaignID}|${e.BookingID}`;
    if (sayildi.has(anahtar)) continue;
    sayildi.add(anahtar);
    sonuc.set(e.CampaignID, (sonuc.get(e.CampaignID) ?? 0) + (gelir.get(e.BookingID) ?? 0));
  }
  return sonuc;
}
