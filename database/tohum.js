// Tabloları kurar ve sentetik veriyi (sabit seed) yükler: npm run tohum
import { akisaBol } from "../crm/src/data/akis.ts";
import { uret } from "../crm/src/data/uretici.ts";
import { db } from "../backend/lib/db.js";
import { veritabaniKur } from "./kur.js";

const { simdiki, akis } = akisaBol(uret().veri, new Date().toISOString());
const sonuc = await veritabaniKur(simdiki, akis);
console.log(sonuc === "kuruldu" ? "Tablolar kuruldu, sentetik kayıtlar yüklendi." : "Veritabanında zaten kayıt var; hiçbir şey değiştirilmedi.");
await (await db()).kapat();
