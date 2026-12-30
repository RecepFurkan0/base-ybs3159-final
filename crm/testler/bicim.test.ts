import assert from "node:assert/strict";
import { test } from "node:test";
import { ayAdi, degisim, donemAdi, eksen, tl, yuzde } from "../src/domain/bicim.ts";

test("para ve oran Türkçe biçimde yazılır", () => {
  assert.equal(tl(170000), "1.700 TL");
  assert.equal(tl(-5000), "−50 TL");
  assert.equal(tl(-20), "0 TL");
  assert.equal(yuzde(0.524), "%52,4");
  assert.equal(yuzde(0), "%0,0");
});
test("dönem adları", () => {
  assert.equal(donemAdi("2026-11-01", "2026-11-30"), "1–30 Kasım");
  assert.equal(donemAdi("2026-10-02", "2026-11-05"), "2 Ekim – 5 Kasım");
  assert.equal(donemAdi("2026-11-29", "2026-11-29"), "29 Kasım");
  assert.equal(ayAdi("2026-08"), "Ağustos 2026");
});
test("değişim: tutarda yüzde, oranda puan; yön işaretle değil okla", () => {
  assert.deepEqual(degisim(1200, 1000, "miktar"), { metin: "↑ %20,0", yon: 1 });
  assert.deepEqual(degisim(900, 1000, "miktar"), { metin: "↓ %10,0", yon: -1 });
  assert.deepEqual(degisim(0.5, 0.4, "oran"), { metin: "↑ 10,0 puan", yon: 1 });
  assert.deepEqual(degisim(0.3, 0.4, "oran"), { metin: "↓ 10,0 puan", yon: -1 });
  assert.deepEqual(degisim(1000, 1000, "miktar"), { metin: "%0,0", yon: 0 });
});
test("önceki değer sıfır, negatif ya da yoksa değişim yazılmaz", () => {
  assert.equal(degisim(100, 0, "miktar"), null);
  assert.equal(degisim(100, -50, "miktar"), null);
  assert.equal(degisim(null, 0.4, "oran"), null);
  assert.equal(degisim(0.4, null, "oran"), null);
});
test("eksen sıfırı içerir ve veriyi kapsar", () => {
  for (const [a, b] of [[0, 305978], [-50, 120], [0, 3], [0, 0], [-40, 0], [0, 79]] as const) {
    const e = eksen(a, b);
    assert.ok(e.includes(0) && e[0]! <= a && e.at(-1)! >= b && e.length >= 2 && e.length <= 8, `${a} ${b}: ${e}`);
  }
});
