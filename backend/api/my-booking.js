import { json, uc } from "../lib/istek.js";
import { rezervasyonum, rezervasyonumIptal } from "../lib/rezervasyonum.js";

// Sorgulama da POST: kod ve e-posta adres satırına ve sunucu günlüğüne düşmez
export const POST = uc(async (istek) => json(await rezervasyonum(istek)));
export const PATCH = uc(async (istek) => json(await rezervasyonumIptal(istek)));
