import { bultenKaydi } from "../lib/bulten.js";
import { json, uc } from "../lib/istek.js";

export const POST = uc(async (istek) => json(await bultenKaydi(istek), 201));
