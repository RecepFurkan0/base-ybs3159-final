import type { Booking, CrmVerisi, Customer } from "./tipler.ts";

/* Yıldız kuralı (Furkan, 2026-12-17): gelinen her tam çalışma saati 1 yıldız, 5 yıldız 1 içecek. Yıldızın süresi dolmaz.
   Çalışma alanları PODS kabinleri, FOCUS masaları ve MEET odalarıdır; kafe (REFRESH) yıldız vermez.
   Kural sunucuda da uygulanır (backend/lib/crm.js); oradaki test iki tarafı karşılaştırır. */
export const YILDIZ_HAKKI = 5;
export const CALISMA_ALANLARI: readonly string[] = ["SP1", "SP2", "SP3", "SP4", "SP5", "SP6"];
export const ICECEKLER: readonly string[] = ["SV10", "SV11", "SV12", "SV13"];

export interface YildizHesabi {
  musteri: Customer;
  /** Bugüne kadar kazanılan yıldız */
  yildiz: number;
  kullanilan: number;
  /** Şu an verilebilecek içecek */
  hak: number;
  /** Sıradaki içecek için biriken yıldız: 0–4 */
  biriken: number;
}

/** Bir rezervasyonun verdiği yıldız: gelindiyse çalışma alanındaki tam saat sayısı */
export function rezervasyonYildizi(b: Booking): number {
  if ((b.Status !== "check-in" && b.Status !== "tamamlandı") || b.SpaceID === null || b.EndAt === null || !CALISMA_ALANLARI.includes(b.SpaceID)) return 0;
  return Math.max(0, Math.floor((Date.parse(b.EndAt) - Date.parse(b.StartAt)) / 3_600_000));
}

/** En az bir yıldızı olan müşteriler; önce içecek hakkı olanlar. */
export function yildizHesaplari(veri: CrmVerisi): YildizHesabi[] {
  const yildiz = new Map<string, number>();
  for (const b of veri.bookings) {
    const n = rezervasyonYildizi(b);
    if (n > 0) yildiz.set(b.CustomerID, (yildiz.get(b.CustomerID) ?? 0) + n);
  }
  const kullanilan = new Map<string, number>();
  for (const r of veri.redemptions) kullanilan.set(r.CustomerID, (kullanilan.get(r.CustomerID) ?? 0) + 1);

  return veri.customers
    .filter((m) => yildiz.has(m.CustomerID))
    .map((musteri) => {
      const y = yildiz.get(musteri.CustomerID)!;
      const k = kullanilan.get(musteri.CustomerID) ?? 0;
      return { musteri, yildiz: y, kullanilan: k, hak: Math.max(0, Math.floor(y / YILDIZ_HAKKI) - k), biriken: y % YILDIZ_HAKKI };
    })
    .sort((a, b) => Number(b.hak > 0) - Number(a.hak > 0) || b.yildiz - a.yildiz || a.musteri.CustomerID.localeCompare(b.musteri.CustomerID));
}
