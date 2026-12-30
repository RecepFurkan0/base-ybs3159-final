import { canliImza } from "../../lib/crm.js";
import { json, uc } from "../../lib/istek.js";
import { girisGerekli } from "../../lib/oturum.js";

// Demo siteden gelen kayıtları görmez; değiştiklerini de öğrenmez
export const GET = uc(async (istek) => json(girisGerekli(istek) === "demo" ? { imza: "demo" } : await canliImza()));
