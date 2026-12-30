import assert from "node:assert/strict";
import { test } from "node:test";
import { akisaBol } from "../src/data/akis.ts";
import { uret } from "../src/data/uretici.ts";
import { kohortlar } from "../src/domain/analitik.ts";
import { gunGelisleri } from "../src/domain/gunluk.ts";
import { kpiVerisi } from "../src/domain/kpi.ts";
import { kafeSatisi } from "../src/domain/menu.ts";
import {
  alanGeliri, aylikGelir, destekKategorileri, destekOzeti, donemRezervasyonlari, gelirTrendi, gunEkle, hazirDonem, KAFE, musteriSatirlari, musteriSayilari, ozet, PANO_BASI, PANO_BUGUN,
  panoVerisi, rezervasyonOzeti, rfmHaritasi, rfmSatirlari, rfmSegmentOzeti, saatlikDolulukOrani, yakinRezervasyonlar, yeniMusteriSayisi,
} from "../src/domain/pano.ts";

/* Aynı bilgi iki ekranda görünüyorsa iki ekranda da aynı sayıdır (Furkan, 2026-12-22). */

const v = panoVerisi({ ...akisaBol(uret().veri, `${PANO_BUGUN}T14:00:00+03:00`).simdiki, contacts: [], siteBookings: [], messages: [], replies: [], campaignEmails: [] });
const topla = <T>(l: readonly T[], f: (x: T) => number) => l.reduce((t, x) => t + f(x), 0);
const SEGMENTLER = [null, "Öğrenci", "Çalışan"] as const;

test("müşteri sayısı: Müşteriler, Genel Bakış, Analitik ve geri dönme tablosu aynı kişileri sayar", () => {
  for (const segment of SEGMENTLER) {
    const n = musteriSayilari(v, segment), l = musteriSatirlari(v, segment, true), rfm = rfmSatirlari(v, segment);
    const tum = { bas: PANO_BASI, bit: PANO_BUGUN, segment };
    assert.ok(n.gelen > 0 && n.gelmeyen > 0);
    assert.equal(n.gelen + n.gelmeyen, n.kayitli);
    assert.equal(l.length, n.kayitli);
    assert.equal(l.filter((x) => x.sonZiyaret === null).length, n.gelmeyen);
    assert.ok(l.every((x) => x.ziyaret > 0 || x.harcama === 0), "henüz gelmeyen müşterinin harcaması olamaz");
    const kohort = kohortlar(kpiVerisi({ ...v.veri, bookings: v.veri.bookings.filter((b) => segment === null || v.segment.get(b.CustomerID) === segment) }), PANO_BASI, PANO_BUGUN);
    assert.deepEqual(
      [ozet(v, tum).simdi.aktif, yeniMusteriSayisi(v, tum), rfm.length, topla(rfmHaritasi(rfm), (x) => x.musteri), topla(rfmSegmentOzeti(rfm), (x) => x.musteri), topla(kohort, (x) => x.kisi)],
      Array.from({ length: 6 }, () => n.gelen),
    );
  }
});

test("gelir: kart, trend, alanlar, aylar ve müşteri harcamaları aynı toplamı verir; Kafe iki ekranda aynıdır", () => {
  for (const segment of SEGMENTLER) for (const secim of ["son7", "son30", "son90", "ay", "tum"] as const) {
    const [bas, bit] = hazirDonem(secim), f = { bas, bit, segment };
    const gelir = ozet(v, f).simdi.gelir, alan = alanGeliri(v, f);
    assert.equal(topla(alan, (x) => x.gelir), gelir);
    for (const birim of ["gun", "hafta", "ay"] as const) assert.equal(topla(gelirTrendi(v, f, birim), (x) => x.gelir), gelir);
    const kafe = kafeSatisi(v, f);
    assert.equal(alan.find((x) => x.alan === KAFE)?.gelir ?? 0, kafe.gelir);
    assert.equal(topla(kafe.bolumler, (x) => x.gelir), kafe.gelir);
    if (secim !== "tum") continue;
    assert.equal(topla(aylikGelir(v, f), (x) => x.gelir), gelir);
    assert.equal(topla(musteriSatirlari(v, segment, true), (x) => x.harcama), gelir);
    assert.equal(topla(rfmSatirlari(v, segment), (x) => x.harcama), gelir);
    assert.equal(topla(musteriSatirlari(v, segment, true), (x) => x.ziyaret), kafe.ziyaret);
  }
});

test("rezervasyon, doluluk ve destek toplamları parçalarına eşittir", () => {
  const [bas, bit] = hazirDonem("son30"), f = { bas, bit, segment: null };
  const r = rezervasyonOzeti(donemRezervasyonlari(v, f));
  assert.equal(r.beklemede + r.onaylandi + r.tamamlandi + r.iptal + r.gelmedi, r.toplam);
  assert.ok(Math.abs(topla(saatlikDolulukOrani(v, f), (x) => x) / 24 - ozet(v, f).simdi.doluluk) < 1e-9);
  assert.equal(topla(destekKategorileri(v, f), (x) => x.toplam), destekOzeti(v, f).yeni);
  assert.equal(yakinRezervasyonlar(v, PANO_BUGUN, null).bugun, gunGelisleri(v, PANO_BUGUN).length);
  // İki segmentin toplamı bütünü verir
  const iki = (["Öğrenci", "Çalışan"] as const).map((segment) => ozet(v, { ...f, segment }).simdi);
  const hepsi = ozet(v, f).simdi;
  assert.deepEqual([topla(iki, (x) => x.gelir), topla(iki, (x) => x.aktif)], [hepsi.gelir, hepsi.aktif]);
  assert.ok(ozet(v, { ...f, bas: gunEkle(bit, 0) }).simdi.aktif <= hepsi.aktif);
});
