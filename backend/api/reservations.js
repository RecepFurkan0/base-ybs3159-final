import { json, uc } from "../lib/istek.js";
import { rezervasyonYap } from "../lib/rezervasyon.js";

export const POST = uc(async (istek) => json(await rezervasyonYap(istek), 201));
