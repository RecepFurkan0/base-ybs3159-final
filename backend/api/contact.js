import { json, uc } from "../lib/istek.js";
import { mesajAl } from "../lib/mesaj.js";

export const POST = uc(async (istek) => json(await mesajAl(istek), 201));
