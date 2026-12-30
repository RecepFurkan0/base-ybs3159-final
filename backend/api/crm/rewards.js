import { icecekVer } from "../../lib/crm.js";
import { json, uc } from "../../lib/istek.js";
import { girisGerekli } from "../../lib/oturum.js";
import { YETKI } from "../../lib/roller.js";

export const POST = uc(async (istek) => { girisGerekli(istek, YETKI.icecek); return json(await icecekVer(istek)); });
