import { eposta, zorunlu } from "../lib/dogrulama.js";
import { denemeSiniri, govde, IstekHatasi, json, uc } from "../lib/istek.js";
import { girisGerekli, girisKapali, oturumAc, oturumKapat, parolaDogru, parolaOzeti } from "../lib/oturum.js";
import { ROLLER, rolEpostasi, rolParolaOzeti } from "../lib/roller.js";

// E-posta hiçbir role ait değilse parola bu sahte özetle denetlenir: yanıt süresi e-postanın var olup olmadığını belli etmez
const SAHTE_OZET = parolaOzeti("bu-parola-hicbir-hesaba-ait-degil");

export const GET = uc(async (istek) => json({ acik: true, rol: girisGerekli(istek), gelistirme: girisKapali() }));

export const POST = uc(async (istek) => {
  const g = await govde(istek);
  const { email, parola } = zorunlu({ email: eposta(g.email), parola: typeof g.parola === "string" && g.parola && g.parola.length <= 200 ? g.parola : null });
  await denemeSiniri(istek, "giris", 10, 15);
  const rol = Object.keys(ROLLER).find((r) => rolEpostasi(r) && rolEpostasi(r) === email && rolParolaOzeti(r));
  const dogru = parolaDogru(parola, rol ? rolParolaOzeti(rol) : SAHTE_OZET);
  if (!rol || !dogru) throw new IstekHatasi(401, "giris", "E-posta ya da parola yanlış.");
  return json({ acik: true, rol }, 200, { "set-cookie": oturumAc(istek, rol) });
});

export const DELETE = uc(async (istek) => json({ acik: false }, 200, { "set-cookie": oturumKapat(istek) }));
