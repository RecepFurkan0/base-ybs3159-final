import { mesajCevapla, mesajGuncelle } from "../../lib/crm.js";
import { json, uc } from "../../lib/istek.js";
import { girisGerekli } from "../../lib/oturum.js";
import { YETKI } from "../../lib/roller.js";

export const POST = uc(async (istek) => { const rol = girisGerekli(istek, YETKI.mesaj); return json(await mesajCevapla(istek, rol), 201); });
export const PATCH = uc(async (istek) => { girisGerekli(istek, YETKI.mesaj); return json(await mesajGuncelle(istek)); });
