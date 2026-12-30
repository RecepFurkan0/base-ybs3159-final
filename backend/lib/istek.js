import { createHmac } from "node:crypto";
import { db } from "./db.js";

/** Kullanıcıya gösterilecek hata. `alanlar`: sorunlu form alanlarının adları. */
export class IstekHatasi extends Error {
  constructor(durum, kod, mesaj, alanlar) {
    super(mesaj);
    Object.assign(this, { durum, kod, alanlar });
  }
}

export const json = (veri, durum = 200, basliklar = {}) =>
  new Response(JSON.stringify(veri), { status: durum, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...basliklar } });

/** Hataları tek yerde yanıta çevirir; beklenmeyen hatanın ayrıntısı yalnız sunucu günlüğüne yazılır. */
export const uc = (fn) => async (istek) => {
  try {
    return await fn(istek);
  } catch (e) {
    if (e instanceof IstekHatasi) return json({ kod: e.durum === 400 ? "gecersiz" : e.kod, mesaj: e.message, alanlar: e.alanlar }, e.durum);
    console.error(e);
    return json({ kod: "sunucu", mesaj: "Kayıt yapılamadı. Biraz sonra yeniden dene." }, 500);
  }
};

const EN_COK = 20_000;
export async function govde(istek) {
  // JSON zorunluluğu, başka bir sitedeki düz formun bu adrese istek göndermesini de engeller
  if (!(istek.headers.get("content-type") ?? "").startsWith("application/json")) throw new IstekHatasi(415, "bicim", "İstek JSON olmalı.");
  const metin = await istek.text();
  if (metin.length > EN_COK) throw new IstekHatasi(413, "uzun", "Gönderilen metin çok uzun.");
  let veri;
  try {
    veri = JSON.parse(metin);
  } catch {
    veri = null;
  }
  if (veri === null || typeof veri !== "object" || Array.isArray(veri)) throw new IstekHatasi(400, "bicim", "İstek okunamadı.", []);
  return veri;
}

export function gizli() {
  const s = process.env.SESSION_SECRET ?? "";
  if (s.length < 32) throw new Error("SESSION_SECRET en az 32 karakter olmalı");
  return s;
}

/** Aynı adresten belli sürede en çok `sinir` deneme. */
export async function denemeSiniri(istek, ad, sinir, dakika) {
  const ip = istek.headers.get("x-real-ip") ?? istek.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "yerel";
  const anahtar = `${ad}:${createHmac("sha256", gizli()).update(ip).digest("hex").slice(0, 32)}`;
  const { sorgu } = await db();
  await sorgu("delete from request_log where at < now() - interval '1 day'");
  const [{ n }] = await sorgu("select count(*)::int as n from request_log where key = $1 and at > now() - make_interval(mins => $2)", [anahtar, dakika]);
  if (n >= sinir) throw new IstekHatasi(429, "cok-deneme", "Kısa sürede çok deneme yapıldı. Biraz sonra yeniden dene.");
  await sorgu("insert into request_log (key) values ($1)", [anahtar]);
}
