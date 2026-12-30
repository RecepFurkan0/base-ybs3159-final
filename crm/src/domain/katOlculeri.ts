/* BASE kat planının ölçüleri: 2B kroki ve 3B kafe aynı sayıları kullanır.
   Bina 1200 × 780 birim (x 80–1280, y 60–840); 3B sahnede 40 birim 1 metre sayılır gibi küçültülür. */

export const BINA = { x: 80, y: 60, g: 1200, h: 780 };
export const ODA4 = { x: 80, y: 60, g: 150, h: 110 };
export const KORIDOR = { y: 170, h: 55 };
export const SAG = { x: 1090, g: 190 };
export const ODA8 = { y: 225, h: 90 };
export const ODA12 = { y: 585, h: 110 };
/** Ofis ve depo: 12 kişilik odanın altında tek oda, yalnız çalışanlar */
export const OFIS = { y: 695 };
/** PODS sol duvarda, koridor (y 225) ile alt odalar (y 745) arasında ortalı */
export const KABIN = { x: [80, 220] as const, y: 361, g: 90, h: 62 };
export const MASA = { x: 472, g: 455, y: [280, 352, 424, 496, 568] as const, kalinlik: 26, koltuk: 10 };
export const WC = { x: 80, g: 55 };
export const ODA2 = { x: 190, y: 745, g: 90, h: 95 };
export const BAR = { x: 870, y: 660, g: 150, h: 120 };
export const GIRIS = 680;

export type Nokta = readonly [x: number, y: number];
export interface Dikdortgen { x: number; y: number; g: number; h: number }
/** Sandalye: yeri ve oturanın baktığı yön (masaya doğru birim vektör) */
export interface Sandalye { x: number; y: number; bak: Nokta }
export interface Duvar { x1: number; y1: number; x2: number; y2: number; tur: "dis" | "ic" | "cam" | "kece" }

const YUKARI: Nokta = [0, -1], ASAGI: Nokta = [0, 1], SOLA: Nokta = [-1, 0], SAGA: Nokta = [1, 0];

/** Birimin zemini: kabin, oda ya da FOCUS'ta tek koltuk */
export function birimAlani(alan: string, u: number): Dikdortgen {
  switch (alan) {
    case "SP1": return { x: KABIN.x[u < 4 ? 0 : 1], y: KABIN.y + (u % 4) * KABIN.h, g: KABIN.g, h: KABIN.h };
    case "SP3": return { x: ODA4.x + u * ODA4.g, y: ODA4.y, g: ODA4.g, h: ODA4.h };
    case "SP4": return { x: SAG.x, y: ODA8.y + u * ODA8.h, g: SAG.g, h: ODA8.h };
    case "SP5": return { x: ODA2.x + u * ODA2.g, y: ODA2.y, g: ODA2.g, h: ODA2.h };
    case "SP6": return { x: SAG.x, y: ODA12.y, g: SAG.g, h: ODA12.h };
    default: { const s = sandalyeler("SP2", u)[0]!; return { x: s.x - 12, y: s.y - 10, g: 24, h: 20 }; }
  }
}

/** Birimin masası; FOCUS'ta koltuğun ait olduğu uzun masa */
export function birimMasasi(alan: string, u: number): Dikdortgen {
  const a = alan === "SP2" ? null : birimAlani(alan, u);
  switch (alan) {
    case "SP1": return { x: u < 4 ? a!.x + 6 : a!.x + KABIN.g - 22, y: a!.y + 12, g: 16, h: 38 };
    case "SP3": return { x: a!.x + ODA4.g / 2 - 24, y: a!.y + 46, g: 48, h: 22 };
    case "SP4": return { x: a!.x + SAG.g / 2 - 38, y: a!.y + ODA8.h / 2 - 12, g: 96, h: 24 };
    case "SP5": return { x: a!.x + ODA2.g / 2 - 11, y: a!.y + ODA2.h / 2 - 4, g: 22, h: 28 };
    case "SP6": return { x: a!.x + 25, y: a!.y + 48, g: 150, h: 24 };
    default: return { x: MASA.x, y: MASA.y[Math.floor(u / (MASA.koltuk * 2))]! - MASA.kalinlik / 2, g: MASA.g, h: MASA.kalinlik };
  }
}

export function sandalyeler(alan: string, u: number): Sandalye[] {
  if (alan === "SP2") {
    const k = u % (MASA.koltuk * 2), alt = k >= MASA.koltuk;
    const y = MASA.y[Math.floor(u / (MASA.koltuk * 2))]!;
    return [{ x: MASA.x + 22 + (k % MASA.koltuk) * ((MASA.g - 44) / (MASA.koltuk - 1)), y: y + (alt ? 1 : -1) * (MASA.kalinlik / 2 + 10), bak: alt ? YUKARI : ASAGI }];
  }
  const a = birimAlani(alan, u), cx = a.x + a.g / 2;
  const ciftSira = (xler: number[], ust: number, alt: number) => xler.flatMap((x): Sandalye[] => [{ x, y: ust, bak: ASAGI }, { x, y: alt, bak: YUKARI }]);
  switch (alan) {
    case "SP1": return [u < 4 ? { x: a.x + 34, y: a.y + 31, bak: SOLA } : { x: a.x + KABIN.g - 36, y: a.y + 31, bak: SAGA }];
    case "SP3": return ciftSira([cx - 12, cx + 12], a.y + 34, a.y + 80);
    case "SP4": return ciftSira([0, 1, 2, 3].map((i) => cx + 10 - 36 + i * 24), a.y + ODA8.h / 2 - 22, a.y + ODA8.h / 2 + 22);
    case "SP5": return [{ x: cx - 22, y: a.y + ODA2.h / 2 + 10, bak: SAGA }, { x: cx + 22, y: a.y + ODA2.h / 2 + 10, bak: SOLA }];
    default: return ciftSira([0, 1, 2, 3, 4, 5].map((i) => a.x + 40 + i * 24), a.y + 38, a.y + 82);
  }
}

/** Girişten sandalyeye yürüyüş yolu; duvarlardan değil kapılardan geçer (testi: kat-olculeri.test.ts) */
export function yol(alan: string, u: number, koltuk: number): Nokta[] {
  const s = sandalyeler(alan, u)[koltuk]!, a = birimAlani(alan, u);
  const disari: Nokta = [GIRIS, 905], son: Nokta = [s.x, s.y];
  const yan = (x: number) => (x < GIRIS + 20 ? 440 : 958);
  switch (alan) {
    case "SP1": return [disari, [GIRIS, 640], [195, 640], [195, a.y + 18], son];
    case "SP2": { const yy = s.y + (s.bak[1] < 0 ? 13 : -13); return [disari, [GIRIS, 628], [yan(s.x), 628], [yan(s.x), yy], [s.x, yy], son]; }
    case "SP3": { const kx = a.x + ODA4.g - 24; return [disari, [GIRIS, 628], [yan(kx), 628], [yan(kx), 197], [kx, 197], [kx, 155], [kx, s.y + (s.bak[1] < 0 ? 14 : -14)], [s.x, s.y + (s.bak[1] < 0 ? 14 : -14)], son]; }
    case "SP5": { const kx = a.x + 18; return [disari, [GIRIS, 715], [kx, 715], [kx, 762], [s.x, 762], son]; }
    default: { const ky = a.y + 19, duvar = s.bak[1] < 0 ? s.y + 14 : s.y - 14; return [disari, [GIRIS, 628], [1050, 628], [1050, ky], [1101, ky], [1101, duvar], [s.x, duvar], son]; }
  }
}

/** Düz duvarı kapı boşluklarıyla parçalara ayırır */
function bosluklu(yon: "x" | "y", sabit: number, bas: number, bit: number, kapilar: readonly Nokta[], tur: Duvar["tur"]): Duvar[] {
  const l: Duvar[] = [];
  let c = bas;
  for (const [k1, k2] of [...kapilar, [bit, bit] as const]) {
    if (k1 > c) l.push(yon === "x" ? { x1: c, y1: sabit, x2: k1, y2: sabit, tur } : { x1: sabit, y1: c, x2: sabit, y2: k1, tur });
    c = k2;
  }
  return l;
}
const dizi = (n: number) => Array.from({ length: n }, (_, i) => i);

export const DUVARLAR: readonly Duvar[] = [
  ...bosluklu("x", 60, 80, 1280, [], "dis"),
  ...bosluklu("x", 840, 80, 1280, [[GIRIS - 34, GIRIS + 34]], "dis"),
  ...bosluklu("y", 80, 60, 840, [], "dis"),
  ...bosluklu("y", 1280, 60, 840, [], "dis"),
  // Dört kişilik odalar: koridora cam cephe
  ...bosluklu("x", KORIDOR.y, 80, 1280, dizi(8).map((i): Nokta => [ODA4.x + i * ODA4.g + ODA4.g - 36, ODA4.x + i * ODA4.g + ODA4.g - 12]), "cam"),
  ...dizi(7).flatMap((i) => bosluklu("y", ODA4.x + (i + 1) * ODA4.g, 60, KORIDOR.y, [], "ic")),
  // Kabinler: keçe kaplı
  ...bosluklu("y", KABIN.x[0] + KABIN.g, KABIN.y, KABIN.y + 4 * KABIN.h, dizi(4).map((i): Nokta => [KABIN.y + i * KABIN.h + 8, KABIN.y + i * KABIN.h + 28]), "kece"),
  ...bosluklu("y", KABIN.x[1], KABIN.y, KABIN.y + 4 * KABIN.h, dizi(4).map((i): Nokta => [KABIN.y + i * KABIN.h + 8, KABIN.y + i * KABIN.h + 28]), "kece"),
  ...bosluklu("y", KABIN.x[1] + KABIN.g, KABIN.y, KABIN.y + 4 * KABIN.h, [], "kece"),
  ...KABIN.x.flatMap((x) => dizi(5).flatMap((i) => bosluklu("x", KABIN.y + i * KABIN.h, x, x + KABIN.g, [], "kece"))),
  // Sağ sıra: salona cam cephe
  ...bosluklu("y", SAG.x, ODA8.y, OFIS.y, [...dizi(4).map((i): Nokta => [ODA8.y + i * ODA8.h + 8, ODA8.y + i * ODA8.h + 30]), [ODA12.y + 8, ODA12.y + 30]], "cam"),
  ...bosluklu("y", SAG.x, OFIS.y, 840, [[OFIS.y + 10, OFIS.y + 32]], "ic"),
  ...[...dizi(5).map((i) => ODA8.y + i * ODA8.h), OFIS.y].flatMap((y) => bosluklu("x", y, SAG.x, 1280, [], "ic")),
  // Sol alt: tuvaletler ve iki kişilik odalar
  ...bosluklu("x", ODA2.y, WC.x, ODA2.x, dizi(2).map((i): Nokta => [WC.x + i * WC.g + 6, WC.x + i * WC.g + 26]), "ic"),
  ...bosluklu("x", ODA2.y, ODA2.x, ODA2.x + 4 * ODA2.g, dizi(4).map((i): Nokta => [ODA2.x + i * ODA2.g + 8, ODA2.x + i * ODA2.g + 28]), "cam"),
  ...[WC.x + WC.g, ...dizi(5).map((i) => ODA2.x + i * ODA2.g)].flatMap((x) => bosluklu("y", x, ODA2.y, 840, [], "ic")),
];
