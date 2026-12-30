import { useMemo } from "react";
import { usePano } from "../app/PanoFiltresi";
import { GrafikKabi } from "../components/GrafikKabi";
import { KpiKarti } from "../components/KpiKarti";
import { CokluCubuklar, Cubuklar } from "../components/PanoGrafik";
import { SiraliTablo, type SiraliSutun } from "../components/SiraliTablo";
import { donemAdi, sayi, tl, tlKisa, yuzde } from "../domain/bicim";
import { kampanyaSonuclari, type KampanyaSonucu } from "../domain/pano";
import { buyuk } from "./buyuk";
import { PlanlananKampanyalar } from "./PlanlananKampanyalar";

const kanalAdi = (k: string) => (k.toLowerCase() === "sms" ? "SMS" : buyuk(k));
const roiYaz = (x: number | null) => (x === null ? "Hesaplanamaz" : yuzde(x));

export function Pazarlama() {
  const v = usePano();
  const k = useMemo(() => kampanyaSonuclari(v), [v]);
  const maliyet = k.reduce((t, x) => t + x.maliyet, 0);
  const gelir = k.reduce((t, x) => t + x.gelir, 0);
  const sutunlar: SiraliSutun<KampanyaSonucu>[] = [
    { anahtar: "ad", baslik: "Kampanya", sirala: (x) => x.ad, hucre: (x) => <div className="hucre-ad">{x.ad}<div className="hucre-ek">{kanalAdi(x.kanal)} · {buyuk(x.hedef)}</div></div> },
    { anahtar: "donem", baslik: "Dönem", sirala: (x) => x.bas, hucre: (x) => <span className="tek-satir">{donemAdi(x.bas, x.bit)}</span> },
    { anahtar: "rez", baslik: "Rezervasyon", sayi: true, sirala: (x) => x.rezervasyon, hucre: (x) => sayi(x.rezervasyon) },
    { anahtar: "yeni", baslik: "Yeni müşteri", sayi: true, sirala: (x) => x.yeniMusteri, hucre: (x) => <div className="tek-satir">{sayi(x.yeniMusteri)}{x.yeniBasi !== null && <div className="hucre-ek">kişi başı {tl(x.yeniBasi)}</div>}</div> },
    { anahtar: "m", baslik: "Maliyet", sayi: true, sirala: (x) => x.maliyet, hucre: (x) => <span className="tek-satir">{tl(x.maliyet)}</span> },
    { anahtar: "g", baslik: "Gelir", sayi: true, sirala: (x) => x.gelir, hucre: (x) => <span className="tek-satir">{tl(x.gelir)}</span> },
    { anahtar: "n", baslik: "Net katkı", sayi: true, sirala: (x) => x.net, hucre: (x) => <span className={x.net < 0 ? "tek-satir kotu-yazi" : "tek-satir"}>{tl(x.net)}</span> },
    { anahtar: "roi", baslik: "ROI", sayi: true, sirala: (x) => x.roi, hucre: (x) => roiYaz(x.roi) },
  ];
  const roiSirali = [...k].sort((a, b) => (b.roi ?? -Infinity) - (a.roi ?? -Infinity));
  return (
    <div className="yigin">
      <p className="pano-ozet">Kampanyaların maliyeti ve kampanyadan gelip kullanılan rezervasyonların geliri.</p>
      <div className="kpi-izgara">
        <KpiKarti baslik="Toplam maliyet" deger={tlKisa(maliyet)} />
        <KpiKarti baslik="Kampanya geliri" deger={tlKisa(gelir)} />
        <KpiKarti baslik="Net katkı" deger={tlKisa(gelir - maliyet)} />
        <KpiKarti baslik="Toplam ROI" deger={roiYaz(maliyet === 0 ? null : (gelir - maliyet) / maliyet)} aciklama="(Gelir − maliyet) ÷ maliyet" />
      </div>
      <PlanlananKampanyalar />
      <div className="grafik-izgara">
        <GrafikKabi baslik="Maliyet ve gelir">
          <CokluCubuklar ad="Kampanya başına maliyet ve gelir" bicim={tlKisa}
            seriler={[{ ad: "Maliyet", renk: "var(--renk-terracotta)" }, { ad: "Gelir", renk: "var(--seri-1)" }]}
            satirlar={k.map((x) => ({ ad: x.ad, degerler: [x.maliyet, x.gelir] }))} />
        </GrafikKabi>
        <GrafikKabi baslik="Yatırım getirisi (ROI)" aciklama="%100'ün altı açık renk: kampanya maliyetinin iki katından az gelir getirdi. Eksi ROI kırmızı.">
          <Cubuklar ad="Kampanyaların yatırım getirisi" satirlar={roiSirali.map((x) => ({
            ad: x.ad, deger: x.roi ?? 0, metin: roiYaz(x.roi),
            renk: x.roi !== null && x.roi < 0 ? "var(--olumsuz)" : x.roi !== null && x.roi < 1 ? "var(--seri-2)" : "var(--seri-1)",
          }))} />
        </GrafikKabi>
      </div>
      <section className="grafik grafik--genis" aria-labelledby="kampanya-tablo">
        <div className="kart-ust"><h3 id="kampanya-tablo" className="grafik__baslik">Kampanya ayrıntıları</h3></div>
        <SiraliTablo aciklama="Kampanya ayrıntıları" birim="kampanya" sutunlar={sutunlar} satirlar={k} satirAnahtari={(x) => x.id} ilkSira={{ anahtar: "donem", yon: -1 }} />
        <p className="grafik__aciklama">Gelir, kampanyanın dönüşüm olarak kaydettiği ve gelinen rezervasyonların tutarıdır. Kampanyayı görüp kendiliğinden gelenlerin etkisi burada görünmez.</p>
      </section>
    </div>
  );
}
