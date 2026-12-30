import { kampanyaDuzenle, kampanyaEkle } from "../../lib/kayit.js";
import { json, uc } from "../../lib/istek.js";
import { girisGerekli } from "../../lib/oturum.js";
import { YETKI } from "../../lib/roller.js";

export const POST = uc(async (istek) => { girisGerekli(istek, YETKI.kampanya); return json(await kampanyaEkle(istek)); });
export const PATCH = uc(async (istek) => { girisGerekli(istek, YETKI.kampanya); return json(await kampanyaDuzenle(istek)); });
