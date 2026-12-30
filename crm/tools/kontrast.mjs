// tokens.css içindeki renk çiftlerini WCAG oranıyla ölçer; stil dosyasında sabit renk arar.
import { readFileSync } from "node:fs";

const oku = (yol) => readFileSync(new URL(yol, import.meta.url), "utf8");
const degerler = Object.fromEntries([...oku("../src/styles/tokens.css").matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

function renk(ad) {
  const d = degerler[ad];
  if (d === undefined) throw new Error(`Değişken yok: --${ad}`);
  const v = d.match(/^var\(--([\w-]+)\)$/);
  return v ? renk(v[1]) : d;
}
function parlaklik(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function oran(a, b) {
  const [x, y] = [parlaklik(renk(a)), parlaklik(renk(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const METIN = 4.5;
const SEKIL = 3;
const CIFTLER = [
  ["metin", "zemin", METIN], ["metin", "yuzey", METIN], ["metin", "yuzey-vurgu", METIN],
  ["metin-ikincil", "zemin", METIN], ["metin-ikincil", "yuzey", METIN], ["metin-ikincil", "yuzey-vurgu", METIN],
  ["metin-devre-disi", "notr-zemin", METIN],
  ["baglanti", "zemin", METIN], ["baglanti", "yuzey", METIN],
  ["menu-metin", "menu-zemin", METIN], ["menu-metin", "menu-ustunde", METIN], ["menu-metin", "menu-secili", METIN],
  ["dugme-metin", "dugme-zemin", METIN], ["dugme-metin", "dugme-ustunde", METIN],
  ["notr", "notr-zemin", METIN], ["olumlu", "olumlu-zemin", METIN], ["uyari", "uyari-zemin", METIN], ["olumsuz", "olumsuz-zemin", METIN],
  ["olumsuz", "zemin", METIN], ["olumsuz", "yuzey", METIN],
  ["odak", "zemin", SEKIL], ["odak", "yuzey", SEKIL], ["menu-metin", "menu-zemin", SEKIL],
  ["alan-cizgi", "yuzey", SEKIL], ["alan-cizgi", "zemin", SEKIL],
  ["seri-1", "yuzey", SEKIL], ["seri-2", "yuzey", SEKIL],
  ["kat-metin", "kat-zemin", METIN], ["kat-isik-metin", "kat-isik", METIN], ["kat-isik-metin", "kat-isik-ustunde", METIN],
  ["kat-isik", "kat-zemin", SEKIL], ["kat-cizgi", "kat-zemin", SEKIL],
  ["metin", "kart-krem", METIN], ["metin-ikincil", "kart-krem", METIN], ["baglanti", "kart-krem", METIN], ["seri-1", "kart-krem", SEKIL], ["seri-2", "kart-krem", SEKIL], ["olumlu", "kart-krem", METIN], ["olumsuz", "kart-krem", METIN], ["metin", "kroki-zemin", METIN], ["metin", "kroki-oda", METIN], ["kroki-dolu-metin", "kroki-dolu", METIN], ["kroki-dolu-metin", "kroki-bar", SEKIL],
  ["kroki-dolu", "kroki-oda", SEKIL], ["kroki-dolu", "kroki-zemin", SEKIL], ["kroki-cizgi", "kroki-zemin", SEKIL], ["kroki-cizgi", "kroki-sandalye", SEKIL],
];

let hata = 0;
for (const [on, arka, en] of CIFTLER) {
  const o = oran(on, arka);
  if (o < en) hata++;
  console.log(`${o >= en ? "PASS" : "FAIL"}  ${o.toFixed(2).padStart(5)}:1  (en az ${en})  ${on} / ${arka}`);
}
for (const m of oku("../src/styles/uygulama.css").matchAll(/#[0-9a-f]{3,8}\b/gi)) {
  hata++;
  console.log(`FAIL  uygulama.css içinde sabit renk: ${m[0]}`);
}
console.log(hata ? `SONUÇ: ${hata} sorun` : "SONUÇ: temiz");
process.exit(hata ? 1 : 0);
