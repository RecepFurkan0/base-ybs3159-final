import { ROLLER, type Rol } from "../app/roller.ts";
import { degisim, donemAdi, sayi, tl, yuzde } from "./bicim.ts";
import { bugununIsleri } from "./isler.ts";
import { gunu } from "./kurallar.ts";
import { kafeSatisi } from "./menu.ts";
import {
  alanGeliri, aylikGelir, destekKategorileri, destekOzeti, donemRezervasyonlari, gunEkle, haftaGunu, kampanyaSonuclari, musteriSatirlari, musteriSayilari, ozet, PANO_BUGUN,
  rezervasyonOzeti, rfmSatirlari, rfmSegmentOzeti, RISK_AKSIYONU, riskOzeti, saatlikDolulukOrani, segmentAdi, yeniMusteriSayisi, yildizOzeti, type PanoFiltresi, type PanoVerisi,
} from "./pano.ts";
import { GRUP_ADI, GRUPLAR, GUN_ADLARI, ortalamaOran, type Matris, type TahminGunu } from "./tahmin.ts";

/* Yönetici asistanına giden metin (Furkan, 2026-12-19). Ekranlardaki hesapların aynısını kullanır, yalnız toplamları yazar:
   müşteri adı, e-posta, telefon ve mesaj metni girmez, çünkü metin Google Gemini'ye gider.
   Köşeli ayraçtaki ad, bilginin ayrıntısının bulunduğu ekrandır. */

/** "Bugün" kayıtların son günüdür. Dün, geçen hafta gibi ifadelerin tarihini model hesaplamaz, buradan okur. */
export function donemSozlugu(bugun: string = PANO_BUGUN): [ad: string, bas: string, bit: string][] {
  const pazartesi = gunEkle(bugun, -((haftaGunu(bugun) + 6) % 7));
  const ayBasi = `${bugun.slice(0, 7)}-01`, gecenAySonu = gunEkle(ayBasi, -1);
  return [
    ["bugün", bugun, bugun],
    ["dün", gunEkle(bugun, -1), gunEkle(bugun, -1)],
    ["önceki gün", gunEkle(bugun, -2), gunEkle(bugun, -2)],
    ["bu hafta", pazartesi, bugun],
    ["geçen hafta", gunEkle(pazartesi, -7), gunEkle(pazartesi, -1)],
    ["geçen hafta sonu", gunEkle(pazartesi, -2), gunEkle(pazartesi, -1)],
    ["son 7 gün", gunEkle(bugun, -6), bugun],
    ["bu ay", ayBasi, bugun],
    ["geçen ay", `${gecenAySonu.slice(0, 7)}-01`, gecenAySonu],
  ];
}

const AYLAR = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];

/**
 * Soruda geçen tek dönemi bulur: "dün", "geçen haftaki", "mart ayında", "15 Ekim". Böylece tarih modele bırakılmaz.
 * Dönem yoksa, birden çoksa ya da gelecekteyse null döner; o zaman karar modelindir.
 */
export function sorudakiDonem(soru: string, bugun: string = PANO_BUGUN): { bas: string; bit: string } | null {
  let s = soru.toLocaleLowerCase("tr");
  const bulunan: { bas: string; bit: string }[] = [];
  // Uzun ad önce aranır ve metinden silinir: "geçen hafta sonu" içinde "geçen hafta" bir daha bulunmaz
  for (const [ad, bas, bit] of donemSozlugu(bugun).sort((a, b) => b[0].length - a[0].length)) {
    const desen = new RegExp(`(?<!\\p{L})${ad}(?:k[iü]\\p{L}*|n?[ıiuü]n|(?<=[au])y[ae]|[ae]|[dt][ae]n?|s[ıi]|nda|nde)?(?!\\p{L})`, "gu");
    const kalan = s.replace(desen, " ");
    if (kalan !== s) bulunan.push({ bas, bit });
    s = kalan;
  }
  for (const m of s.matchAll(new RegExp(`(?<![\\p{L}\\d])(?:(\\d{1,2})\\s+)?(${AYLAR.join("|")})(?:['’]?(?:[ıiuü]n|[ae]|[dt][ae]n?|[dt]aki|[dt]eki|[ıiuü]))?(?!\\p{L})`, "gu"))) {
    const ay = `${bugun.slice(0, 4)}-${String(AYLAR.indexOf(m[2]!) + 1).padStart(2, "0")}`;
    const aySonu = new Date(Date.UTC(Number(ay.slice(0, 4)), Number(ay.slice(5)), 0)).toISOString().slice(0, 10);
    const gun = m[1] && `${ay}-${m[1].padStart(2, "0")}`;
    if (gun && (gun > aySonu || m[1] === "0")) return null;
    bulunan.push(gun ? { bas: gun, bit: gun } : { bas: `${ay}-01`, bit: aySonu });
  }
  const [tek] = bulunan;
  if (!tek || bulunan.length > 1 || tek.bas > bugun) return null;
  return { bas: tek.bas, bit: tek.bit > bugun ? bugun : tek.bit };
}

const SON_GUNLER = 14;

const gunYaz = (g: string) => `${donemAdi(g, g)} ${g.slice(0, 4)}`;
const saatYaz = (h: number) => `${String(h).padStart(2, "0")}.00`;

export function asistanOzeti(v: PanoVerisi, f: PanoFiltresi, m: Matris, hafta: readonly TahminGunu[], rol: Rol): string {
  const { ekranlar, para } = ROLLER[rol];
  const bolumler: string[] = [];
  // Rolün göremediği ekranın bilgisi asistana da verilmez
  const bolum = (ekran: string, baslik: string, satirlar: readonly (string | false)[]) => {
    if (ekranlar.includes(ekran)) bolumler.push(`## ${baslik} [${ekran}]\n${satirlar.filter((s) => s !== false).map((s) => `- ${s}`).join("\n")}`);
  };

  const { simdi: s, onceki: o, d } = ozet(v, f);
  const onceki = d.onceki && { ...f, ...d.onceki };
  const kiyas = (simdi: number | null, once: number | null | undefined, tur: "miktar" | "oran", yaz: (x: number) => string) => {
    if (simdi === null) return "hesaplanamaz";
    const fark = degisim(simdi, once ?? null, tur);
    return `${yaz(simdi)}${once == null ? "" : `, önceki dönem ${yaz(once)}${fark ? ` (${fark.metin})` : ""}`}`;
  };

  bolumler.push([
    `Seçili dönem: ${gunYaz(d.bas)} – ${gunYaz(d.bit)} (${d.n} gün). Müşteri segmenti: ${f.segment ?? "tümü"}.`,
    d.onceki ? `Önceki dönem: ${gunYaz(d.onceki.bas)} – ${gunYaz(d.onceki.bit)}.` : "Önceki dönem yok, karşılaştırma yapılamaz.",
    `Bugün: ${gunYaz(PANO_BUGUN)} ${GUN_ADLARI[haftaGunu(PANO_BUGUN)]}. Gün henüz bitmedi.`,
  ].join("\n"));
  bolumler.push(`## Dönem sözlüğü\n${donemSozlugu().map(([ad, a, b]) => `- ${ad}: ${a}${a === b ? "" : ` – ${b}`}`).join("\n")}`);

  bolum("genel-bakis", "Genel durum", [
    para && `Gelir: ${kiyas(s.gelir, o?.gelir, "miktar", tl)}. Üyelik ödemeleri ve maliyetler dahil değil.`,
    `Oda ve kabin doluluğu: ${kiyas(s.doluluk, o?.doluluk, "oran", yuzde)}`,
    `Aktif müşteri (dönemde en az bir kez gelen): ${kiyas(s.aktif, o?.aktif, "miktar", sayi)}`,
    `İlk kez gelen müşteri: ${kiyas(yeniMusteriSayisi(v, f), onceki && yeniMusteriSayisi(v, onceki), "miktar", sayi)}`,
    `En az iki kez gelenlerin oranı: ${kiyas(s.tekrar, o?.tekrar, "oran", yuzde)}`,
  ]);
  if (para) {
    const once = new Map(onceki ? alanGeliri(v, onceki).map((x) => [x.alan, x.gelir]) : []);
    bolum("genel-bakis", "Alan türüne göre gelir, seçili dönem", alanGeliri(v, f).map((x) => `${x.alan}: ${kiyas(x.gelir, onceki && (once.get(x.alan) ?? 0), "miktar", tl)}`));
    bolum("genel-bakis", "Bütün ayların geliri", aylikGelir(v, f).map((x) => `${x.anahtar.slice(0, 7)}: ${tl(x.gelir)}`));
  }
  bolum("genel-bakis", `Son ${SON_GUNLER} gün, gün gün`, Array.from({ length: SON_GUNLER }, (_, i) => {
    const g = gunEkle(PANO_BUGUN, -i), x = ozet(v, { ...f, bas: g, bit: g }).simdi;
    return `${gunYaz(g)} ${GUN_ADLARI[haftaGunu(g)]}: ${sayi(x.aktif)} müşteri geldi${para ? `, gelir ${tl(x.gelir)}` : ""}, oda ve kabin doluluğu ${yuzde(x.doluluk)}`;
  }));
  if (f.segment === null) {
    bolum("genel-bakis", "Öğrenciler ve çalışanlar, seçili dönem", (["Öğrenci", "Çalışan"] as const).map((segment) => {
      const x = ozet(v, { ...f, segment }).simdi;
      return `${segment}: ${sayi(x.aktif)} aktif müşteri${para ? `, ${tl(x.gelir)} gelir` : ""}`;
    }));
  }

  const saatler = saatlikDolulukOrani(v, f).map((x, h) => ({ h, x })).sort((a, b) => b.x - a.x);
  const rez = donemRezervasyonlari(v, f);
  const r = rezervasyonOzeti(rez);
  const ro = onceki && rezervasyonOzeti(donemRezervasyonlari(v, onceki));
  const gunler = new Array<number>(7).fill(0);
  for (const x of rez) if (x.durum !== "İptal") gunler[haftaGunu(x.tarih)]!++;
  // Pazarlama sorumlusunda Rezervasyonlar ekranı yok; yoğun saatleri kendi ana panosundan bilir
  const rezEkrani = ekranlar.includes("rezervasyonlar") ? "rezervasyonlar" : "genel-bakis";
  bolum(rezEkrani, "Rezervasyonlar, seçili dönem", [
    `Toplam: ${kiyas(r.toplam, ro?.toplam, "miktar", sayi)}`,
    `Tamamlanan ${sayi(r.tamamlandi)}, iptal ${sayi(r.iptal)}, gelmeyen ${sayi(r.gelmedi)}`,
    `İptal oranı: ${kiyas(r.iptalOrani, ro?.iptalOrani, "oran", yuzde)}`,
    `Haftanın günlerine göre iptal dışı rezervasyon: ${[1, 2, 3, 4, 5, 6, 0].map((g) => `${GUN_ADLARI[g]} ${sayi(gunler[g]!)}`).join(", ")}`,
    `Oda ve kabinlerin en dolu saatleri: ${saatler.slice(0, 3).map((x) => `${saatYaz(x.h)} (${yuzde(x.x)})`).join(", ")}`,
    `En boş saatleri: ${saatler.slice(-3).reverse().map((x) => `${saatYaz(x.h)} (${yuzde(x.x)})`).join(", ")}`,
    ekranlar.includes("rezervasyonlar") && `Siteden gelip onay bekleyen: ${sayi(v.rez.filter((x) => x.site && x.b.Status === "beklemede").length)}`,
  ]);

  const kafe = kafeSatisi(v, f);
  const urunYaz = (l: typeof kafe.urunler) => l.map((u) => `${u.ad} ${sayi(u.adet)}${para ? ` (${tl(u.gelir)})` : ""}`).join(", ") || "satış yok";
  bolum("kafe", "Kafe satışları, seçili dönem", [
    `Satılan ürün: ${kiyas(kafe.adet, kafe.oncekiAdet, "miktar", sayi)}${para ? `. Kafe geliri: ${kiyas(kafe.gelir, kafe.oncekiGelir, "miktar", tl)}` : ""}`,
    `En çok satan 5 ürün: ${urunYaz(kafe.urunler.filter((u) => u.adet > 0).slice(0, 5))}`,
    `En az satan 3 ürün: ${urunYaz(kafe.urunler.slice(-3))}`,
    `En çok istenen ekstralar: ${urunYaz(kafe.ekstralar.filter((u) => u.adet > 0).slice(0, 3))}`,
    kafe.sutler.length > 0 && `Süt tercihi: ${kafe.sutler.slice(0, 3).map((x) => `${x.sut} ${sayi(x.adet)}`).join(", ")}`,
  ]);

  const y = yildizOzeti(musteriSatirlari(v, f.segment));
  const n = musteriSayilari(v, f.segment);
  const kanallar = new Map<string, number>();
  for (const c of v.veri.customers) {
    const g = gunu(c.CreatedAt);
    if (g >= d.bas && g <= d.bit && (f.segment === null || segmentAdi(c.CustomerType) === f.segment)) kanallar.set(c.AcquisitionChannel, (kanallar.get(c.AcquisitionChannel) ?? 0) + 1);
  }
  bolum("musteriler", "Müşteriler ve yıldızlar", [
    `Kayıtlı müşteri: ${sayi(n.kayitli)}; ${sayi(n.gelen)} kişi en az bir kez geldi, ${sayi(n.gelmeyen)} kişi henüz gelmedi. Bütün geçmişte kazanılan yıldız ${sayi(y.yildiz)}, verilen ikram içecek ${sayi(y.kullanilan)}, bekleyen içecek hakkı ${sayi(y.bekleyen)}`,
    kanallar.size > 0 && `Seçili dönemde kaydolanların geldiği kanal: ${[...kanallar].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${sayi(n)}`).join(", ")}`,
  ]);

  if (ekranlar.includes("analitik")) {
    const l = rfmSatirlari(v, f.segment);
    const risk = riskOzeti(l);
    bolum("analitik", `Müşteri grupları (son ziyaret ve sıklığa göre), ${gunYaz(PANO_BUGUN)}`, [
      ...rfmSegmentOzeti(l).map((x) => `${x.segment}: ${sayi(x.musteri)} kişi (${yuzde(x.pay)}), ortalama ${x.ortGun} gündür gelmedi${para ? `, kişi başı harcama ${tl(x.ortHarcama)}` : ""}`),
      risk.pay !== null && `Kaybetme riski olan toplam: ${sayi(risk.musteri)} kişi (${yuzde(risk.pay)})`,
      ...Object.entries(RISK_AKSIYONU).map(([ad, aksiyon]) => `${ad} için hazır öneri: ${aksiyon}`),
    ]);
  }

  // Saymak modele bırakılmaz: kâr ve zarar eden kampanya sayısı da yazılır
  const kampanyalar = kampanyaSonuclari(v).sort((a, b) => (b.roi ?? -Infinity) - (a.roi ?? -Infinity));
  const zarar = kampanyalar.filter((k) => k.net < 0).length;
  bolum("pazarlama", "Kampanyalar, bütün dönemleri, getirisi en yüksekten en düşüğe", [`Toplam ${kampanyalar.length} kampanya: ${kampanyalar.length - zarar} tanesi maliyetini çıkardı, ${zarar} tanesi zarar etti`, ...kampanyalar.map((k) =>
    `${k.ad} (${k.kanal}, ${donemAdi(k.bas, k.bit)}): maliyet ${tl(k.maliyet)}, gelir ${tl(k.gelir)}, net ${tl(k.net)}, getiri ${k.roi === null ? "hesaplanamaz" : yuzde(k.roi)}, yeni müşteri ${sayi(k.yeniMusteri)}`)]);

  const t = destekOzeti(v, f);
  bolum("destek", "Destek", [
    `Açık kayıt ${sayi(t.acik)}, yüksek öncelikli ${sayi(t.acikYuksek)}, cevap bekleyen site mesajı ${sayi(t.acikSite)}`,
    `Seçili dönemde açılan ${sayi(t.yeni)}${t.ortCozum === null ? "" : `, ortalama çözüm ${t.ortCozum.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} saat`}`,
    ...destekKategorileri(v, f).map((x) => `${x.kategori}: ${sayi(x.toplam)} kayıt, ${sayi(x.acik + x.islemde)} tanesi çözülmedi`),
  ]);

  bolum("tahmin", "Önümüzdeki 7 günün tahmini (son 8 haftanın aynı günleri)", [
    ...GRUPLAR.map((g) => `${GRUP_ADI[g]} ortalama doluluk: ${yuzde(ortalamaOran(m, hafta.map((x) => x.t), g))}`),
    ...hafta.map((x) => `${gunYaz(x.gun)} ${x.ad}: ${x.dilimler.map((k) => `${k.ad.toLocaleLowerCase("tr")} ${k.kisi} kişi, ${k.personel} personel`).join("; ")}`),
  ]);

  // İşlerin gerekçesinde müşteri adı geçebilir; yalnız başlık yazılır
  bolum("genel-bakis", "CRM'in çıkardığı bugünün işleri", bugununIsleri(v, m, hafta, rol).map((x) => x.baslik));
  return bolumler.join("\n\n");
}
