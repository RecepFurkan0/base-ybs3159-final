import type { An, Gun, Kurus } from "./tipler.ts";

/* Ekranda gösterim. Yuvarlama yalnız burada yapılır (sözlük bölüm 1). */

const tam = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const bir = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** Yuvarlayınca −0 olan değer 0 yazılır; eksi için tire değil eksi işareti kullanılır */
const yaz = (f: Intl.NumberFormat, x: number) => f.format(x).replace(/^-(?=[0,.]*$)/, "").replace("-", "−");
const yuzdeli = (metin: string) => metin.replace(/^(−?)/, "$1%");

export const sayi = (x: number) => yaz(tam, x);
export const tl = (kurus: Kurus) => `${yaz(tam, kurus / 100)} TL`;
export const yuzde = (oran: number) => yuzdeli(yaz(bir, oran * 100));
export const saat = (x: number) => `${x.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} saat`;

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
/** "2026-11" → "Kasım 2026" */
export const ayAdi = (ay: string) => `${AYLAR[Number(ay.slice(5, 7)) - 1]} ${ay.slice(0, 4)}`;
export const ayKisa = (ay: string) => AYLAR[Number(ay.slice(5, 7)) - 1]!.slice(0, 3);
const gunAdi = (g: Gun) => `${Number(g.slice(8))} ${AYLAR[Number(g.slice(5, 7)) - 1]}`;
/** "1–30 Kasım", "2 Ekim – 5 Kasım" */
export function donemAdi(bas: Gun, bit: Gun): string {
  if (bas === bit) return gunAdi(bas);
  return bas.slice(0, 7) === bit.slice(0, 7) ? `${Number(bas.slice(8))}–${gunAdi(bit)}` : `${gunAdi(bas)} – ${gunAdi(bit)}`;
}

/** Kayıttaki an zaten BASE saatindedir (+03:00); bilgisayarın saat dilimi sonucu değiştirmez */
const saatYaz = (an: An) => an.slice(11, 16).replace(":", ".");
export const anAdi = (an: An) => `${gunAdi(an.slice(0, 10))} ${an.slice(0, 4)}, ${saatYaz(an)}`;
export const aralikAdi = (bas: An, bit: An | null) => (bit ? `${anAdi(bas)}–${saatYaz(bit)}` : anAdi(bas));

export interface Degisim {
  metin: string;
  yon: -1 | 0 | 1;
}
/** Tutar ve sayıda yüzde, oranda yüzde puan; yön + ve − yerine yukarı ve aşağı okla yazılır. Kıyas yapılamıyorsa null. */
export function degisim(simdi: number | null, onceki: number | null, tur: "miktar" | "oran"): Degisim | null {
  if (simdi === null || onceki === null) return null;
  if (tur === "miktar" && onceki <= 0) return null;
  const fark = tur === "oran" ? (simdi - onceki) * 100 : ((simdi - onceki) / onceki) * 100;
  const yuvarlak = Math.round(fark * 10) / 10;
  const buyukluk = Math.abs(yuvarlak);
  const metin = tur === "oran" ? `${yaz(bir, buyukluk)} puan` : yuzdeli(yaz(bir, buyukluk));
  return { metin: yuvarlak > 0 ? `↑ ${metin}` : yuvarlak < 0 ? `↓ ${metin}` : metin, yon: yuvarlak > 0 ? 1 : yuvarlak < 0 ? -1 : 0 };
}

/** Eksen çizgileri: sıfırı içerir, adım 1, 2 ya da 5'in on katıdır */
export function eksen(enAz: number, enCok: number): number[] {
  const alt = Math.min(enAz, 0);
  const ust = Math.max(enCok, 0);
  const kaba = (ust - alt || 1) / 4;
  const us = 10 ** Math.floor(Math.log10(kaba));
  const adim = Math.max(1, [1, 2, 5, 10].map((x) => x * us).find((x) => x >= kaba)!);
  const cizgiler = [];
  for (let i = Math.floor(alt / adim); i <= Math.ceil(ust / adim); i++) cizgiler.push(i * adim);
  return cizgiler.length > 1 ? cizgiler : [0, adim];
}

/** Kart ve eksen için kısa tutar: 48,2 bin TL, 1,25 Mn TL */
export function tlKisa(kurus: Kurus): string {
  const t = kurus / 100;
  const a = Math.abs(t);
  if (a >= 1e6) return `${(t / 1e6).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Mn TL`.replace("-", "−");
  if (a >= 1e4) return `${yaz(bir, t / 1e3)} bin TL`;
  return tl(kurus);
}
/** Eksen etiketi: 12 bin, 800 */
export const tlEksen = (kurus: Kurus) => (Math.abs(kurus) >= 100_000 ? `${yaz(tam, kurus / 100_000)} bin` : yaz(tam, kurus / 100));
