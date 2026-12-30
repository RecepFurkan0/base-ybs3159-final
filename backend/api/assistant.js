import { asistan } from "../lib/asistan.js";
import { json, uc } from "../lib/istek.js";

export const POST = uc(async (istek) => json(await asistan(istek)));
