import { BosDurum } from "../components/Durumlar";
import { GrafikKabi } from "../components/GrafikKabi";
import { SutunGrafik, YatayGrafik } from "../components/Grafikler";
import { VeriTablosu } from "../components/VeriTablosu";
import { ayAdi, ayKisa, donemAdi, saat, sayi, tl, yuzde } from "../domain/bicim";
import { oran, type AySatiri, type Filtre, type HizmetSatiri, type Huni, type Kpi } from "../domain/kpi";
import { buyuk } from "./buyuk";

interface Ozellikler {
  f: Filtre;
  simdi: Kpi;
  aylar: AySatiri[];
  hizmetler: HizmetSatiri[];
  huni: Huni;
  butunAylar: () => void;
}

const uzun = (a: AySatiri) => ayAdi(a.ay) + (a.kismi ? " (kısmi)" : "");
const kisa = (a: AySatiri) => ayKisa(a.ay) + (a.kismi ? "*" : "");
const oranYaz = (x: number | null) => (x === null ? "Hesaplanamaz" : yuzde(x));
const gelirAdi = (h: HizmetSatiri) => (h.hizmet === "üyelik" ? "Üyelik ödemeleri" : buyuk(h.hizmet));

const BOS = <BosDurum baslik="Bu filtrede kayıt yok">Dönemi genişlet ya da segment ve hizmet filtresini kaldır.</BosDurum>;

export function GenelGrafikler({ f, simdi, aylar, hizmetler, huni, butunAylar }: Ozellikler) {
  const kismiNotu = aylar.some((a) => a.kismi) ? " * işaretli ayın yalnız bir kısmı seçili." : "";
  const tekAy = aylar.length === 1 && (
    <p className="grafik__aciklama">
      Tek ay seçili. Eğilimi görmek için <button type="button" className="metin-dugme" onClick={butunAylar}>bütün ayları göster</button>.
    </p>
  );
  const adimlar = ([["İlgi ya da başvuru", huni.ilgi], ["İlk ziyaret", huni.ziyaret], ["İlk ücretli kullanım", huni.ucretli], ["Tekrar kullanım", huni.tekrar]] as const).map(
    ([ad, n], i, hepsi) => ({ ad, n, adim: (i + 1) as 1 | 2 | 3 | 4, gecis: i === 0 ? null : oranYaz(oran({ pay: n, payda: hepsi[i - 1]![1] })) }),
  );

  return (
    <section aria-label="Grafikler" className="grafik-izgara">
      <GrafikKabi
        baslik="Aylık net gelir"
        aciklama={`Toplam ${tl(simdi.netGelir)}.${kismiNotu}`}
        tablo={
          <VeriTablosu aciklama="Aylık net gelir" satirlar={aylar} satirAnahtari={(a) => a.ay} sutunlar={[
            { anahtar: "ay", baslik: "Ay", hucre: uzun },
            { anahtar: "gelir", baslik: "Net gelir", hucre: (a) => tl(a.netGelir), sayi: true },
          ]} />
        }
      >
        {aylar.every((a) => a.netGelir === 0) ? BOS : (
          <YatayGrafik ad="Aylık net gelir" satirlar={aylar.map((a) => ({ ad: uzun(a), deger: a.netGelir, metin: tl(a.netGelir) }))} />
        )}
        {tekAy}
      </GrafikKabi>

      <GrafikKabi
        baslik="Yeni ve tekrar gelen müşteri"
        aciklama={`Ayın aktif ücretli müşterileri. Yeni: ilk ücretli kullanımı o ay.${kismiNotu}`}
        tablo={
          <VeriTablosu aciklama="Aylık yeni ve tekrar gelen müşteri" satirlar={aylar} satirAnahtari={(a) => a.ay} sutunlar={[
            { anahtar: "ay", baslik: "Ay", hucre: uzun },
            { anahtar: "yeni", baslik: "Yeni", hucre: (a) => sayi(a.yeni), sayi: true },
            { anahtar: "tekrar", baslik: "Tekrar gelen", hucre: (a) => sayi(a.tekrarGelen), sayi: true },
          ]} />
        }
      >
        {aylar.every((a) => a.yeni + a.tekrarGelen === 0) ? BOS : (
          <SutunGrafik
            ad="Aylık yeni ve tekrar gelen müşteri"
            seriler={[{ ad: "Yeni", renk: 1 }, { ad: "Tekrar gelen", renk: 2 }]}
            gruplar={aylar.map((a) => ({ anahtar: a.ay, kisa: kisa(a), uzun: uzun(a), degerler: [a.yeni, a.tekrarGelen] }))}
            bicim={sayi}
          />
        )}
        {tekAy}
      </GrafikKabi>

      <GrafikKabi
        genis
        baslik="Hizmet türüne göre kullanım ve gelir"
        aciklama={f.hizmet === null ? "Bir ziyarette hem masa hem kahve olabilir; bu yüzden kullanımların toplamı karttaki sayıdan büyük olabilir." : undefined}
        tablo={
          <VeriTablosu aciklama="Hizmet türüne göre kullanım ve net gelir" satirlar={hizmetler} satirAnahtari={(h) => h.hizmet} sutunlar={[
            { anahtar: "hizmet", baslik: "Hizmet türü", hucre: (h) => buyuk(h.hizmet) },
            { anahtar: "kullanim", baslik: "Kullanım", hucre: (h) => (h.kullanim === null ? "–" : sayi(h.kullanim)), sayi: true },
            { anahtar: "gelir", baslik: "Net gelir", hucre: (h) => tl(h.netGelir), sayi: true },
          ]} />
        }
      >
        {hizmetler.every((h) => !h.kullanim && h.netGelir === 0) ? BOS : (
          <div className="ikili">
            <div>
              <h4>Kullanım</h4>
              <YatayGrafik ad="Hizmet türüne göre kullanım" satirlar={hizmetler.filter((h) => h.kullanim !== null).map((h) => ({ ad: buyuk(h.hizmet), deger: h.kullanim!, metin: sayi(h.kullanim!) }))} />
            </div>
            <div>
              <h4>Net gelir</h4>
              <YatayGrafik ad="Hizmet türüne göre net gelir" satirlar={hizmetler.map((h) => ({ ad: gelirAdi(h), deger: h.netGelir, metin: tl(h.netGelir) }))} />
            </div>
          </div>
        )}
      </GrafikKabi>

      <GrafikKabi
        baslik="Alan türüne göre doluluk"
        aciklama="Çubuğun tamamı, 7/24 satışa açık kapasitedir."
        tablo={simdi.doluluk && (
          <VeriTablosu aciklama="Alan türüne göre doluluk" satirlar={simdi.doluluk} satirAnahtari={(d) => d.alan} sutunlar={[
            { anahtar: "alan", baslik: "Alan", hucre: (d) => buyuk(d.alan) },
            { anahtar: "dolu", baslik: "Dolu birim-saat", hucre: (d) => saat(d.pay), sayi: true },
            { anahtar: "acik", baslik: "Satışa açık", hucre: (d) => saat(d.payda), sayi: true },
            { anahtar: "oran", baslik: "Doluluk", hucre: (d) => oranYaz(oran(d)), sayi: true },
          ]} />
        )}
      >
        {simdi.doluluk === null
          ? <BosDurum baslik="Bu filtrede uygulanmaz">Kafe alışverişi alan tutmaz. Doluluk için başka bir hizmet türü seç.</BosDurum>
          : <YatayGrafik ad="Alan türüne göre doluluk" enCok={1} satirlar={simdi.doluluk.map((d) => ({ ad: buyuk(d.alan), deger: oran(d) ?? 0, metin: oranYaz(oran(d)) }))} />}
      </GrafikKabi>

      <GrafikKabi
        baslik="Edinim hunisi"
        aciklama={`Kaydı bu dönemde açılan müşterilerin (${donemAdi(f.bas, f.bit)}) dönem sonuna kadar geldiği yer.`}
        tablo={
          <VeriTablosu aciklama="Edinim hunisi" satirlar={adimlar} satirAnahtari={(a) => a.ad} sutunlar={[
            { anahtar: "ad", baslik: "Adım", hucre: (a) => a.ad },
            { anahtar: "n", baslik: "Müşteri", hucre: (a) => sayi(a.n), sayi: true },
            { anahtar: "gecis", baslik: "Önceki adımdan geçen", hucre: (a) => a.gecis ?? "–", sayi: true },
          ]} />
        }
      >
        {huni.ilgi === 0 ? BOS : (
          <YatayGrafik ad="Edinim hunisi" satirlar={adimlar.map((a) => ({ ad: a.ad, deger: a.n, metin: sayi(a.n), adim: a.adim, ek: a.gecis === null ? undefined : `Önceki adımdan geçen: ${a.gecis}` }))} />
        )}
      </GrafikKabi>
    </section>
  );
}
