import { json, uc } from "../../lib/istek.js";
import { kampanyaYolla } from "../../lib/kampanya-posta.js";
import { girisGerekli } from "../../lib/oturum.js";
import { YETKI } from "../../lib/roller.js";

export const POST = uc(async (istek) => { const rol = girisGerekli(istek, YETKI.kampanya); return json(await kampanyaYolla(istek, rol)); });
