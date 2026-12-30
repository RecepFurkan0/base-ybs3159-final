import { sunumRolu } from "../app/roller.ts";
import type { CrmVerisi } from "../domain/tipler.ts";

/** Ekranların veriye ulaştığı tek kapı. */
export interface VeriKaynagi {
  yukle(): Promise<CrmVerisi>;
}

/** Yalnız üretilen sentetik kayıtlar; Veri Kalitesi ekranı bunu denetler. */
export const sentetikKaynak: VeriKaynagi = {
  async yukle() {
    const { uret } = await import("./uretici.ts");
    return { ...uret().veri, contacts: [], siteBookings: [], messages: [], redemptions: [], replies: [], campaignEmails: [] };
  },
};

/** Sunucunun reddettiği istek; `message` kullanıcıya gösterilir. */
export class SunucuHatasi extends Error {
  readonly durum: number;
  constructor(durum: number, mesaj: string) {
    super(mesaj);
    this.durum = durum;
  }
}

/** Site ile CRM'in ortak sunucusuna istek. */
export async function istek<T>(yontem: "GET" | "POST" | "PATCH" | "DELETE", yol: string, govde?: object): Promise<T> {
  let yanit: Response;
  try {
    const rol = sunumRolu();
    yanit = await fetch(`/api/${yol}`, {
      method: yontem,
      headers: { ...(govde && { "content-type": "application/json" }), ...(rol && { "x-base-rol": rol }) },
      body: govde && JSON.stringify(govde),
    });
  } catch {
    throw new SunucuHatasi(0, "Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.");
  }
  const veri: unknown = await yanit.json().catch(() => null);
  if (!yanit.ok || veri === null) {
    throw new SunucuHatasi(yanit.status, (veri as { mesaj?: string } | null)?.mesaj ?? "Sunucu yanıt vermedi. Biraz sonra yeniden dene.");
  }
  return veri as T;
}

/** Sitenin de yazdığı ortak veritabanı. */
export const sunucuKaynak: VeriKaynagi = { yukle: () => istek<CrmVerisi>("GET", "crm/data") };
