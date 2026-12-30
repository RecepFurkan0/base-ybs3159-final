import { durumDegistir } from "../../lib/crm.js";
import { json, uc } from "../../lib/istek.js";
import { girisGerekli } from "../../lib/oturum.js";
import { YETKI } from "../../lib/roller.js";

export const PATCH = uc(async (istek) => { girisGerekli(istek, YETKI.rezervasyon); return json(await durumDegistir(istek)); });
