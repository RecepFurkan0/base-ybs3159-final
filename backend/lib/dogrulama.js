import { IstekHatasi } from "./istek.js";

const EPOSTA = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
/** Tek satırlık metin: denetim karakterleri ve fazla boşluk temizlenir */
const satir = (x) => (typeof x === "string" ? x.replace(/[\p{Cc}\s]+/gu, " ").trim() : "");

export const metin = (x, enCok) => { const s = satir(x); return s && s.length <= enCok ? s : null; };
export const uzunMetin = (x, enAz, enCok) => { const s = typeof x === "string" ? x.replace(/\r\n?/g, "\n").trim() : ""; return s.length >= enAz && s.length <= enCok ? s : null; };
export const eposta = (x) => { const s = satir(x).toLowerCase(); return s.length <= 120 && EPOSTA.test(s) ? s : null; };
export const telefon = (x) => { const s = satir(x); return s.length <= 25 && /^[+\d\s().-]+$/.test(s) && s.replace(/\D/g, "").length >= 10 ? s : null; };
export const tamsayi = (x, enAz, enCok) => (Number.isInteger(x) && x >= enAz && x <= enCok ? x : null);
export const biri = (x, liste) => (liste.includes(x) ? x : null);
export function gun(x) {
  if (typeof x !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return null;
  const t = Date.parse(`${x}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().startsWith(x) ? x : null;
}

/** {alan: değer|null}: null olan alanları tek hatada toplar */
export function zorunlu(alanlar) {
  const eksik = Object.keys(alanlar).filter((a) => alanlar[a] === null);
  if (eksik.length > 0) throw new IstekHatasi(400, "gecersiz", "Formdaki işaretli alanları kontrol et.", eksik);
  return alanlar;
}
