// Veritabanını denetler: kayıtlar üreticinin bu andaki haliyle aynı mı (son üç haftanın açık talepleri kurulum anına göre fark edebilir), dışarıya açık adres kapalı mı? Yalnız vakti gelen örnek kayıtları işler.
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { akisaBol } from "../../crm/src/data/akis.ts";
import { uret } from "../../crm/src/data/uretici.ts";
import { akisiIsle } from "../lib/akis.js";
import { crmVerisi } from "../lib/crm.js";
import { db } from "../lib/db.js";

const { sorgu, kapat } = await db();
await akisiIsle();
const veri = akisaBol(uret().veri, new Date().toISOString()).simdiki;
const yanit = Buffer.from(await (await crmVerisi()).arrayBuffer());
const gelen = JSON.parse(gunzipSync(yanit).toString());
const anahtar = (r) => Object.values(r)[0];
for (const [ad, satirlar] of Object.entries(veri)) {
  const var_ = new Map(gelen[ad].map((r) => [anahtar(r), r]));
  // Durumu CRM'den değiştirilen sentetik rezervasyon fark olarak görünür
  const farkli = satirlar.filter((r) => { try { assert.deepEqual(var_.get(anahtar(r)), r); return false; } catch { return true; } });
  console.log(`${ad}: ${satirlar.length} kayıt, farklı ${farkli.length}`);
}
const acik = await sorgu("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity", []);
const kural = await sorgu("select tablename from pg_policies where schemaname = 'public'", []);
console.log(`Satır güvenliği kapalı tablo: ${acik.length}, dışarıya izin veren kural: ${kural.length}, yanıt ${(yanit.length / 1024).toFixed(0)} KB`);
await kapat();
