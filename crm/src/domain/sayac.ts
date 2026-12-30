/* Sayaç animasyonu: biçimlenmiş metindeki tek sayıyı bulur, ara değerleri aynı biçimde yazar. */

export interface SayacParcasi {
  on: string;
  deger: number;
  ondalik: number;
  son: string;
}

/** "622,5 bin TL", "%8,1", "−%45,2", "2.006". Saat ve tarih gibi birden çok sayı içeren metinde null. */
export function sayacParcala(metin: string): SayacParcasi | null {
  const m = /^(−?%?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?(\D*)$/.exec(metin);
  if (!m) return null;
  return { on: m[1]!, deger: Number(`${m[2]!.replaceAll(".", "")}.${m[3] ?? "0"}`), ondalik: m[3]?.length ?? 0, son: m[4]! };
}

export const sayacYaz = (p: SayacParcasi, deger: number) =>
  `${p.on}${deger.toLocaleString("tr-TR", { minimumFractionDigits: p.ondalik, maximumFractionDigits: p.ondalik })}${p.son}`;
