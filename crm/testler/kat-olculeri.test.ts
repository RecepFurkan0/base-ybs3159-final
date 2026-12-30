import assert from "node:assert/strict";
import { test } from "node:test";
import { ALANLAR } from "../src/data/katalog.ts";
import { BIRIMLI_ALANLAR } from "../src/domain/katPlani.ts";
import { birimAlani, birimMasasi, DUVARLAR, sandalyeler, yol, type Dikdortgen, type Nokta } from "../src/domain/katOlculeri.ts";

const KISI: Record<string, number> = { SP1: 1, SP2: 1, SP5: 2, SP3: 4, SP4: 8, SP6: 12 };
const hepsi = BIRIMLI_ALANLAR.flatMap((id) => Array.from({ length: ALANLAR.find((a) => a.SpaceID === id)!.SellableUnits }, (_, u) => ({ id, u })));
const icinde = (d: Dikdortgen, x: number, y: number) => x > d.x && x < d.x + d.g && y > d.y && y < d.y + d.h;
const yon = (a: Nokta, b: Nokta, c: Nokta) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const kesisir = (a: Nokta, b: Nokta, c: Nokta, d: Nokta) => yon(a, b, c) !== yon(a, b, d) && yon(c, d, a) !== yon(c, d, b);

test("her birimde doğru sayıda sandalye var; hepsi birimin içinde, masanın dışında", () => {
  for (const { id, u } of hepsi) {
    const l = sandalyeler(id, u);
    assert.equal(l.length, KISI[id], `${id}-${u}`);
    for (const s of l) {
      assert.ok(icinde(birimAlani(id, u), s.x, s.y), `${id}-${u} sandalye dışarıda`);
      assert.ok(!icinde(birimMasasi(id, u), s.x, s.y), `${id}-${u} sandalye masanın içinde`);
    }
  }
});

test("girişten her sandalyeye giden yol hiçbir duvardan geçmez", () => {
  for (const { id, u } of hepsi) {
    sandalyeler(id, u).forEach((s, k) => {
      const y = yol(id, u, k);
      assert.deepEqual(y.at(-1), [s.x, s.y]);
      for (let i = 1; i < y.length; i++) for (const d of DUVARLAR) {
        assert.ok(!kesisir(y[i - 1]!, y[i]!, [d.x1, d.y1], [d.x2, d.y2]), `${id}-${u}-${k}: ${y[i - 1]} → ${y[i]} duvardan geçiyor (${d.x1},${d.y1})`);
      }
    });
  }
});
