// Sentetik kayıtları yeniler, siteden gelenleri korur: npm run yenile
import { akisaBol } from "../crm/src/data/akis.ts";
import { uret } from "../crm/src/data/uretici.ts";
import { db } from "../backend/lib/db.js";
import { sentetikYenile } from "./kur.js";

const { simdiki, akis } = akisaBol(uret().veri, new Date().toISOString());
const silinen = await sentetikYenile(simdiki, akis);
const { sorgu, kapat } = await db();
const [k] = await sorgu("select count(*) filter (where is_synthetic)::int as sentetik, count(*) filter (where not is_synthetic)::int as site from customers", []);
console.log(`Silinen eski sentetik kayıtlar: ${Object.entries(silinen).map(([a, n]) => `${a} ${n}`).join(", ")}.`);
console.log(`Şimdi ${k.sentetik} sentetik, ${k.site} siteden gelen müşteri var.`);
await kapat();
