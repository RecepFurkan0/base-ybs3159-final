/* Tahmin yönteminin sentetik veride sınanması: npm run tahmin. Panodaki "Tahmin isabeti" kartıyla aynı hesap. */
import { sentetikKaynak } from "../src/data/kaynak.ts";
import { panoVerisi } from "../src/domain/pano.ts";
import { dolulukMatrisi, GRUPLAR, haftaTahmini, sina } from "../src/domain/tahmin.ts";

const v = panoVerisi(await sentetikKaynak.yukle());
const m = dolulukMatrisi(v);
for (const g of GRUPLAR) {
  const s = sina(m, g);
  console.log(g, "isabet", s.isabet?.toFixed(3), "naif", s.naifIsabet?.toFixed(3));
}
for (const d of haftaTahmini(m)) console.log(d.gun, d.ad, d.dilimler.map((x) => `${x.ad}:${x.kisi}/${x.personel}`).join(" "));
