import { talepGuncelle } from "../../lib/kayit.js";
import { json, uc } from "../../lib/istek.js";
import { girisGerekli } from "../../lib/oturum.js";
import { YETKI } from "../../lib/roller.js";

export const PATCH = uc(async (istek) => { girisGerekli(istek, YETKI.mesaj); return json(await talepGuncelle(istek)); });
