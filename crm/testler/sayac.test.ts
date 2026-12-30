import assert from "node:assert/strict";
import { test } from "node:test";
import { sayi, tlKisa, yuzde } from "../src/domain/bicim.ts";
import { sayacParcala, sayacYaz } from "../src/domain/sayac.ts";

test("sayaç son değerde ekrandaki metnin aynısını yazar", () => {
  for (const m of [sayi(0), sayi(969), sayi(2006), sayi(1234567), yuzde(0.081), yuzde(-0.452), tlKisa(62251100), tlKisa(-1090000), tlKisa(125000000), "23,2 saat", "5 kişi"]) {
    const p = sayacParcala(m);
    assert.ok(p, m);
    assert.equal(sayacYaz(p, p.deger), m);
  }
});

test("saat, tarih ve sözcük sayılmaz", () => {
  for (const m of ["Salı 14.00–15.00", "Salı 14.00", "14.00", "1–30 Kasım", "Henüz yok", "—"]) assert.equal(sayacParcala(m), null, m);
});
