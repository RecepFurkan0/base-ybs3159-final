import { akisiIsle } from "../../lib/akis.js";
import { crmVerisi } from "../../lib/crm.js";
import { uc } from "../../lib/istek.js";
import { girisGerekli } from "../../lib/oturum.js";

export const GET = uc(async (istek) => {
  const rol = girisGerekli(istek);
  // Örnek kayıt akışı aksarsa CRM yine açılır
  await akisiIsle().catch((e) => console.error("Sentetik akış işlenemedi:", e));
  return crmVerisi(rol);
});
