import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { gizli, IstekHatasi } from "./istek.js";
import { rolParolaOzeti, rolVar } from "./roller.js";

const AD = "base_oturum";
const SURE = 12 * 3600;

export function parolaOzeti(parola, tuz = randomBytes(16).toString("hex")) {
  return `${tuz}:${scryptSync(parola, tuz, 32).toString("hex")}`;
}
export function parolaDogru(parola, ozet) {
  const [tuz, beklenen] = (ozet ?? "").split(":");
  if (!tuz || !beklenen) throw new Error("Rolün parola özeti tanımlı değil");
  const b = Buffer.from(beklenen, "hex");
  const g = scryptSync(parola, tuz, 32);
  return b.length === g.length && timingSafeEqual(b, g);
}

// Çerez: rol.bitiş.imza. Parola değişince o rolün eski oturumları da düşsün diye imzaya rolün parola özeti girer.
const imza = (rol, bitis) => createHmac("sha256", gizli()).update(`${rol}|${bitis}|${rolParolaOzeti(rol)}`).digest("hex");
const cerez = (istek, deger, sure) =>
  `${AD}=${deger}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${sure}${new URL(istek.url).protocol === "https:" ? "; Secure" : ""}`;

export function oturumAc(istek, rol) {
  const bitis = Math.floor(Date.now() / 1000) + SURE;
  return cerez(istek, `${rol}.${bitis}.${imza(rol, bitis)}`, SURE);
}
export const oturumKapat = (istek) => cerez(istek, "", 0);

// Geliştirmede giriş geçici olarak kapatılabilir (GIRIS_KAPALI=1). Yayında (Vercel) bu ayar yok sayılır.
// Giriş kapalıyken rol, sunumda rolleri göstermek için X-Base-Rol başlığıyla seçilir.
export const girisKapali = () => process.env.GIRIS_KAPALI === "1" && !process.env.VERCEL;

/** Oturumu doğrular ve rolü döndürür. `izinli` verilirse rol onların arasında olmalı. */
export function girisGerekli(istek, izinli) {
  const rol = girisKapali() ? gelistirmeRolu(istek) : cerezRolu(istek);
  if (izinli && !izinli.includes(rol)) throw new IstekHatasi(403, "yetki", "Bu işlem için yetkin yok.");
  return rol;
}

function gelistirmeRolu(istek) {
  const r = istek.headers.get("x-base-rol") ?? "";
  return rolVar(r) ? r : "sahip";
}

function cerezRolu(istek) {
  const deger = (istek.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${AD}=`))?.slice(AD.length + 1) ?? "";
  const [rol = "", bitis = "", gelen = ""] = deger.split(".");
  const hata = new IstekHatasi(401, "giris", "Giriş yapman gerekiyor.");
  if (!rolVar(rol) || !rolParolaOzeti(rol)) throw hata;
  const a = Buffer.from(gelen);
  const b = Buffer.from(imza(rol, bitis));
  if (a.length !== b.length || !timingSafeEqual(a, b) || Number(bitis) < Date.now() / 1000) throw hata;
  return rol;
}
