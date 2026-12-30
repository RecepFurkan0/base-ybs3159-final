import { BugununIsleri } from "../components/BugununIsleri";
import { useMemo } from "react";
import { useFiltre, usePano } from "../app/PanoFiltresi";
import { GrafikKabi } from "../components/GrafikKabi";
import { DegisimRozeti, KpiKarti } from "../components/KpiKarti";
import { MusteriAdi } from "../components/MusteriProfili";
import { Cubuklar } from "../components/PanoGrafik";
import { SiraliTablo, type SiraliSutun } from "../components/SiraliTablo";
import { VeriTablosu } from "../components/VeriTablosu";
import { degisim, donemAdi, sayi, tl, tlKisa, yuzde, type Degisim } from "../domain/bicim";
import { kampanyaSonuclari, musteriSayilari, ozet, PANO_BUGUN, RFM_SEGMENTLERI, RISK_AKSIYONU, rfmSatirlari, rfmSegmentOzeti, riskOzeti, type RfmSatiri, type RfmSegmenti } from "../domain/pano";

const renk = (s: RfmSegmenti) => `var(--rfm-${RFM_SEGMENTLERI.indexOf(s) + 1})`;
const roiYaz = (x: number | null) => (x === null ? "Hesaplanamaz" : yuzde(x));

function Kiyas({ d }: { d: Degisim | null }) {
  return d ? <><DegisimRozeti degisim={d} artisIyi /> önceki döneme göre</> : <>Karşılaştırma yok</>;
}

/** Pazarlama sorumlusunun panosu: müşteri kazanımı, elde tutma, risk ve kampanya getirisi. */
export function PazarlamaOzeti() {
  const v = usePano();
  const filtre = useFiltre().filtre;
  const p = useMemo(() => {
    const o = ozet(v, filtre);
    const l = rfmSatirlari(v, filtre.segment);
    return {
      o,
      seg: rfmSegmentOzeti(l),
      risk: riskOzeti(l),
      n: musteriSayilari(v, filtre.segment),
      riskListe: l.filter((x) => RISK_AKSIYONU[x.rfm]),
      kampanya: [...kampanyaSonuclari(v)].sort((a, b) => (b.roi ?? -Infinity) - (a.roi ?? -Infinity)),
    };
  }, [v, filtre]);
  const s = p.o.simdi, once = p.o.onceki;
  const maliyet = p.kampanya.reduce((t, x) => t + x.maliyet, 0), gelir = p.kampanya.reduce((t, x) => t + x.gelir, 0);

  const sutunlar: SiraliSutun<RfmSatiri>[] = [
    { anahtar: "ad", baslik: "Müşteri", sirala: (x) => x.ad, hucre: (x) => <div className="hucre-ad"><MusteriAdi id={x.id} ad={x.ad} /></div> },
    { anahtar: "seg", baslik: "Segment", sirala: (x) => x.segment, hucre: (x) => x.segment },
    { anahtar: "rfm", baslik: "Durum", sirala: (x) => x.rfm, hucre: (x) => <span className="tek-satir"><i className="seg-nokta" style={{ background: renk(x.rfm) }} />{x.rfm}</span> },
    { anahtar: "gun", baslik: "Son ziyaretten beri", sayi: true, sirala: (x) => x.gunOnce, hucre: (x) => `${sayi(x.gunOnce)} gün` },
    { anahtar: "h", baslik: "Toplam harcama", sayi: true, sirala: (x) => x.harcama, hucre: (x) => <span className="tek-satir">{tl(x.harcama)}</span> },
    { anahtar: "a", baslik: "Önerilen adım", hucre: (x) => RISK_AKSIYONU[x.rfm] },
  ];

  return (
    <div className="yigin">
      <p className="pano-ozet">
        <strong>{donemAdi(p.o.d.bas, p.o.d.bit)}</strong> döneminde <strong>{sayi(s.aktif)} müşteri</strong> geldi.
        {p.risk.musteri > 0 && <> {donemAdi(PANO_BUGUN, PANO_BUGUN)} itibarıyla <strong>{sayi(p.risk.musteri)} müşteri</strong> pasifleşme riski taşıyor.</>}
      </p>
      <div className="kpi-izgara kpi-izgara--iki-kart">
        <KpiKarti baslik="Aktif müşteri" deger={sayi(s.aktif)} kiyas={<Kiyas d={degisim(s.aktif, once?.aktif ?? null, "miktar")} />} aciklama={`Dönemde en az bir kez gelen. Kayıtlı müşteri ${sayi(p.n.kayitli)}.`} />
        <KpiKarti baslik="Pasifleşme riski" deger={sayi(p.risk.musteri)} aciklama={`Gelen ${sayi(p.n.gelen)} müşterinin ${p.risk.pay === null ? "—" : yuzde(p.risk.pay)} kadarı; tarihten bağımsız.`} />
      </div>
      <BugununIsleri />
      <div className="grafik-izgara">
        <GrafikKabi baslik="Müşteriler hangi durumda?" aciklama="RFM davranış segmentleri, segment seçimine göre."
          tablo={<VeriTablosu aciklama="Davranış segmentleri" satirAnahtari={(x) => x.segment} satirlar={p.seg}
            sutunlar={[{ anahtar: "s", baslik: "Segment", hucre: (x) => x.segment }, { anahtar: "m", baslik: "Müşteri", sayi: true, hucre: (x) => sayi(x.musteri) }, { anahtar: "p", baslik: "Pay", sayi: true, hucre: (x) => yuzde(x.pay) }]} />}>
          <Cubuklar ad="Davranış segmentlerine göre müşteri sayısı" satirlar={p.seg.map((x) => ({ ad: x.segment, deger: x.musteri, metin: sayi(x.musteri), ek: ` ${yuzde(x.pay)}`, renk: renk(x.segment) }))} />
        </GrafikKabi>
        <GrafikKabi baslik="Hangi kampanya işe yaradı?" aciklama={`Toplam ${tlKisa(maliyet)} maliyet, ${tlKisa(gelir)} gelir; ROI ${roiYaz(maliyet === 0 ? null : (gelir - maliyet) / maliyet)}.`}
          tablo={<VeriTablosu aciklama="Kampanyaların yatırım getirisi" satirAnahtari={(x) => x.id} satirlar={p.kampanya}
            sutunlar={[{ anahtar: "a", baslik: "Kampanya", hucre: (x) => x.ad }, { anahtar: "y", baslik: "Yeni müşteri", sayi: true, hucre: (x) => sayi(x.yeniMusteri) }, { anahtar: "r", baslik: "ROI", sayi: true, hucre: (x) => roiYaz(x.roi) }]} />}>
          <Cubuklar ad="Kampanyaların yatırım getirisi" satirlar={p.kampanya.map((x) => ({
            ad: x.ad, deger: x.roi ?? 0, metin: roiYaz(x.roi), ek: ` ${sayi(x.yeniMusteri)} yeni`,
            renk: x.roi !== null && x.roi < 0 ? "var(--olumsuz)" : x.roi !== null && x.roi < 1 ? "var(--seri-2)" : "var(--seri-1)",
          }))} />
        </GrafikKabi>
      </div>
      <section className="grafik grafik--genis" aria-labelledby="geri-kazan">
        <div className="kart-ust"><h3 id="geri-kazan" className="grafik__baslik">Geri kazanılacak müşteriler</h3><a href="#/analitik">RFM haritası</a></div>
        <p className="grafik__aciklama">Risk altında, Kaybetmemeliyiz ve Uyumak üzere segmentleri; en çok harcayan önce.</p>
        <SiraliTablo aciklama="Pasifleşme riski olan müşteriler" birim="müşteri" sayfa={10} sutunlar={sutunlar} satirlar={p.riskListe} satirAnahtari={(x) => x.id}
          ilkSira={{ anahtar: "h", yon: -1 }} bosBaslik="Riskli müşteri yok" bosMetin="Bu segmentte pasifleşen müşteri görünmüyor." />
      </section>
    </div>
  );
}
