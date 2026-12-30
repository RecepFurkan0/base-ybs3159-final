import { musteriDuzenle, musteriEkle } from "../../lib/kayit.js";
import { json, uc } from "../../lib/istek.js";
import { girisGerekli } from "../../lib/oturum.js";
import { YETKI } from "../../lib/roller.js";

export const POST = uc(async (istek) => { girisGerekli(istek, YETKI.musteri); return json(await musteriEkle(istek)); });
export const PATCH = uc(async (istek) => { girisGerekli(istek, YETKI.musteri); return json(await musteriDuzenle(istek)); });
