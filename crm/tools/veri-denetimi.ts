// 18 veri kalitesi kontrolünü çalıştırır, sonuç tablosunu yazdırır. FAIL ya da NOT RUN varsa çıkış kodu 1 olur.
import { uret } from "../src/data/uretici.ts";
import { denetle } from "../src/domain/denetim.ts";
import { tutarlilikSorunlari } from "../src/domain/kurallar.ts";

const { veri } = uret();
const sonuclar = denetle(veri);

console.log("| No | Kontrol | Sonuç | Görülen | Beklenen kural | Sorunlu örnek |");
console.log("|---|---|---|---|---|---|");
for (const k of sonuclar) {
  const ornek = k.sorunlar[0] ? `${k.sorunlar[0].kayit}: ${k.sorunlar[0].aciklama}` : "–";
  console.log(`| ${k.no} | ${k.ad} | **${k.sonuc}** | ${k.gorulen} | ${k.beklenen} | ${ornek} |`);
}
for (const k of sonuclar.filter((x) => x.sorunlar.length > 0)) {
  console.log(`\n${k.no}. kontrol, ${k.sorunlar.length} sorun (ilk 50):`);
  for (const s of k.sorunlar.slice(0, 50)) console.log(`- ${s.kayit}: ${s.aciklama}`);
}
console.log("\nGözlemler:");
for (const k of sonuclar) for (const g of k.gozlemler) console.log(`- ${k.no}. kontrol: ${g}`);

// Yalnız karşılaştırma: kurallar.ts üreticiyle aynı oturumda yazıldı, sonucu kanıt sayılmaz
console.log(`\nKarşılaştırma: kurallar.ts ${tutarlilikSorunlari(veri).length} sorun buluyor, bu denetim ${sonuclar.reduce((t, k) => t + k.sorunlar.length, 0)}.`);
if (sonuclar.some((k) => k.sonuc !== "PASS")) process.exitCode = 1;
