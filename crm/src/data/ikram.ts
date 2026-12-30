import { rezervasyonYildizi, YILDIZ_HAKKI } from "../domain/yildiz.ts";
import type { Booking, RewardRedemption } from "../domain/tipler.ts";
import { Rastgele } from "./rastgele.ts";

/* Örnek veride verilmiş ikram içecekler. Müşteri, önceki ziyaretlerinde kazandığı içeceği sonraki gelişinde alır;
   bir kısmı hakkını hiç sormaz. Kendi rastgele dizisini kullanır, öbür örnek kayıtları değiştirmez. */
const DK = 60_000;
const SAAT = 60 * DK;
const yaz = (t: number) => `${new Date(t + 3 * SAAT).toISOString().slice(0, 19)}+03:00`;

export function ikramlar(bookings: readonly Booking[], seed: number): RewardRedemption[] {
  const r = new Rastgele(seed, "ikram");
  const kisi = new Map<string, Booking[]>();
  for (const b of bookings) {
    if (b.Status !== "tamamlandı" && b.Status !== "check-in") continue;
    const l = kisi.get(b.CustomerID);
    if (l) l.push(b);
    else kisi.set(b.CustomerID, [b]);
  }
  const verilen: { t: number; CustomerID: string; ServiceID: string }[] = [];
  for (const [CustomerID, ziyaretler] of kisi) {
    const ister = r.olasi(0.85) ? 0.6 + r.sayi() * 0.4 : 0;
    let alinan = 0;
    for (const z of ziyaretler) {
      const bas = Date.parse(z.StartAt);
      const yildiz = ziyaretler.reduce((t, o) => t + (o.EndAt !== null && Date.parse(o.EndAt) <= bas ? rezervasyonYildizi(o) : 0), 0);
      const hak = Math.floor(yildiz / YILDIZ_HAKKI) - alinan;
      if (hak < 1 || !r.olasi(ister)) continue;
      const adet = Math.min(hak, r.agirlikli([[1, 70], [2, 30]]));
      for (let i = 0; i < adet; i++) verilen.push({ t: bas + (r.tam(5, 40) + i * 5) * DK, CustomerID, ServiceID: r.agirlikli([["SV10", 40], ["SV11", 25], ["SV12", 20], ["SV13", 15]]) });
      alinan += adet;
    }
  }
  return verilen.sort((a, b) => a.t - b.t || (a.CustomerID < b.CustomerID ? -1 : 1))
    .map(({ t, ...x }, i) => ({ RedemptionID: `IK${String(i + 1).padStart(5, "0")}`, ...x, RedeemedAt: yaz(t) }));
}
