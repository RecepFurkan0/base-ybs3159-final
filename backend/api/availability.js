import { json, uc } from "../lib/istek.js";
import { musaitlik } from "../lib/rezervasyon.js";

// Rezervasyon krokisi için boş yer sayıları (kişisel bilgi yok)
export const GET = uc(async (istek) => json(await musaitlik(istek.url)));
