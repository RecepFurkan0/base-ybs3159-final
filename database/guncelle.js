// Var olan veritabanına eksik tablo ve kısıtları ekler, hiçbir kaydı silmez: npm run sema
import { db } from "../backend/lib/db.js";
import { semayiGuncelle } from "./kur.js";

const { islem, kapat } = await db();
await islem(semayiGuncelle);
console.log("Şema güncel.");
await kapat();
