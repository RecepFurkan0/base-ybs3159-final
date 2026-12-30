import { json, uc } from "../../lib/istek.js";
import { yoneticiAsistani } from "../../lib/yonetici.js";

export const POST = uc(async (istek) => json(await yoneticiAsistani(istek)));
