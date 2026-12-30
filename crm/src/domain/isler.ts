import { panoRolu, type Rol } from "../app/roller.ts";
import { musteriSatirlari, PANO_BUGUN, rfmSatirlari, type PanoVerisi } from "./pano.ts";
import { enSakinDilim, GRUP_ADI, type Matris, type TahminGunu } from "./tahmin.ts";

/* Bugünün işleri (Furkan, 2026-12-17): her rol panoyu açınca kayıtlardan çıkan, sıralı ve gerekçeli
   en çok 5 iş görür. Her iş bir ekrana götürür; geri kazanma işinde gönderilmeye hazır mesaj taslağı da vardır.
   Sıra: müşteriyi bekleten işler önce (onay, açık talep), sonra gelire dönük olanlar. */

export interface Is {
  id: string;
  /** Hangi rollerin listesinde görünür */
  roller: readonly Rol[];
  /** Küçük olan önce */
  sira: number;
  baslik: string;
  neden: string;
  yol: string;
  eylem: string;
  /** Kopyalanabilir mesaj taslağı ve kime gideceği */
  taslak?: { kime: string[]; metin: string };
}

const EN_COK = 5;

export function bugununIsleri(v: PanoVerisi, m: Matris, hafta: readonly TahminGunu[], rol: Rol): Is[] {
  const l: Is[] = [];

  // 1. Siteden gelip onay bekleyen rezervasyonlar
  const bekleyen = v.rez.filter((r) => r.site && r.b.Status === "beklemede");
  if (bekleyen.length > 0) {
    const ilk = bekleyen.reduce((a, b) => (a.b.StartAt < b.b.StartAt ? a : b));
    l.push({
      id: "onay", roller: ["sahip", "vardiya"], sira: 1,
      baslik: `${bekleyen.length} site rezervasyonu onay bekliyor`,
      neden: `En yakını ${ilk.ad}, ${ilk.alan}. Onaylanmayan talep müşteriye kesinleşmemiş görünür.`,
      yol: "rezervasyonlar", eylem: "Rezervasyonlar'da onayla",
    });
  }

  // 2. Açık destek: yüksek öncelikli kayıtlar ve cevap bekleyen site mesajları
  const acik = v.talepler.filter((t) => t.durum !== "Çözüldü");
  const acil = acik.filter((t) => t.oncelik === "Yüksek" || t.kaynak === "Site formu");
  if (acil.length > 0) {
    const site = acil.filter((t) => t.kaynak === "Site formu").length;
    l.push({
      id: "destek", roller: ["sahip", "vardiya"], sira: 2,
      baslik: `${acil.length} acil destek kaydı açık`,
      neden: `${acil.length - site} yüksek öncelikli talep${site > 0 ? ` ve ${site} cevap bekleyen site mesajı` : ""}. Toplam açık kayıt ${acik.length}.`,
      yol: "destek", eylem: "Destek'e git",
    });
  }

  // 3. Yarın en kalabalık dilim için personel
  const yarin = hafta[0];
  if (yarin) {
    const en = yarin.dilimler.reduce((a, b) => (b.kisi > a.kisi ? b : a));
    l.push({
      id: "personel", roller: ["sahip", "vardiya"], sira: 3,
      baslik: `Yarın ${en.ad.toLocaleLowerCase("tr")} için ${en.personel} personel planla`,
      neden: `${yarin.ad} ${en.ad.toLocaleLowerCase("tr")} diliminde en kalabalık saatte yaklaşık ${en.kisi} kişi bekleniyor (son 8 haftanın aynı günü).`,
      yol: "tahmin", eylem: "Tahmin'e bak",
    });
  }

  // 4. Bugün gelen ve yıldızla içecek hakkı bekleyen müşteriler: kasada hatırlatılır
  const bugunGelen = new Set(v.rez.filter((r) => r.tarih === PANO_BUGUN && r.alanId !== null && r.b.Status !== "iptal").map((r) => r.musteri));
  const icecek = musteriSatirlari(v, null).filter((x) => x.bekleyen > 0 && bugunGelen.has(x.id));
  if (icecek.length > 0) {
    l.push({
      id: "icecek", roller: ["vardiya"], sira: 4,
      baslik: `Bugün gelen ${icecek.length} müşterinin içecek hakkı var`,
      neden: `Örneğin ${icecek.slice(0, 3).map((x) => x.ad).join(", ")}. Kasada hatırlat; verilen içecek Müşteriler ekranından işlenir.`,
      yol: "musteriler", eylem: "Müşteriler'e git",
    });
  }

  // 5. Geri kazanılacak değerli müşteriler: Kaybetmemeliyiz segmenti, iletişim izni olanlar, en çok harcayan 5
  const izinli = new Set(v.veri.consents.filter((c) => c.PermissionStatus === "izinli").map((c) => c.CustomerID));
  const kayip = rfmSatirlari(v, null).filter((x) => x.rfm === "Kaybetmemeliyiz" && izinli.has(x.id)).sort((a, b) => b.harcama - a.harcama).slice(0, 5);
  if (kayip.length > 0) {
    const gun = Math.round(kayip.reduce((a, x) => a + x.gunOnce, 0) / kayip.length);
    l.push({
      id: "geri-kazan", roller: ["sahip", "pazarlama"], sira: 5,
      baslik: `${kayip.length} değerli müşteriyi geri kazan`,
      neden: `Eskiden sık gelen, ortalama ${gun} gündür gelmeyen ve iletişim izni olan, en çok harcayan müşteriler.`,
      yol: "analitik", eylem: "Analitik'te listeyi gör",
      taslak: {
        kime: kayip.map((x) => x.ad),
        metin: "Merhaba, seni bir süredir BASE'te göremedik. Bu hafta uğrarsan 1 saatlik MEET odası bizden. Yerini sitemizden ayırabilirsin. BASE ekibi",
      },
    });
  }

  // 6. Önümüzdeki hafta en boş kalacak dilim: MEET odaları için kampanya fırsatı
  if (hafta.length > 0) {
    const s = enSakinDilim(m, hafta, "MEET");
    l.push({
      id: "bos-dilim", roller: ["sahip", "pazarlama"], sira: 6,
      baslik: `${s.gun.ad} ${s.dilim.ad.toLocaleLowerCase("tr")} ${GRUP_ADI.MEET} boş kalacak`,
      neden: `Bu dilimde odaların yalnız %${Math.round(s.oran * 100)} kadarı dolu bekleniyor. Öğrenci topluluklarına o saate özel oda duyurusu yapılabilir.`,
      yol: "pazarlama", eylem: "Kampanyalara git",
      taslak: {
        kime: ["Öğrenci toplulukları (izinli kanal)"],
        metin: `${s.gun.ad} ${s.dilim.ad.toLocaleLowerCase("tr")} (${String(s.dilim.bas).padStart(2, "0")}.00–${String(s.dilim.bas + 6).padStart(2, "0")}.00) BASE'in MEET odaları ekip çalışması için boş. Topluluk toplantınız için yerinizi sitemizden ayırın.`,
      },
    });
  }

  return l.filter((x) => x.roller.includes(panoRolu(rol))).sort((a, b) => a.sira - b.sira).slice(0, EN_COK);
}

/** Listenin altında yazan tarih: bugün */
export const ISLER_GUNU = PANO_BUGUN;
