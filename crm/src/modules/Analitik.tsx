import { useMemo, useState } from "react";
import { useFiltre, usePano } from "../app/PanoFiltresi";
import { Filtre } from "../components/Form";
import { GrafikKabi } from "../components/GrafikKabi";
import { Cubuklar } from "../components/PanoGrafik";
import { MusteriAdi } from "../components/MusteriProfili";
import { Rfm3B } from "../components/Rfm3B";
import { SiraliTablo, type SiraliSutun } from "../components/SiraliTablo";
import { VeriTablosu } from "../components/VeriTablosu";
import { donemAdi, sayi, tl, tlKisa, yuzde } from "../domain/bicim";
import { musteriSayilari, PANO_BUGUN, RFM_SEGMENTLERI, RISK_AKSIYONU, rfmHaritasi, rfmSatirlari, rfmSegmentOzeti, riskOzeti, type RfmSatiri, type RfmSegmenti } from "../domain/pano";

import { KohortTablosu } from "./KohortTablosu";

/** Segment rengi tokens.css'teki --rfm-1 … --rfm-10; ilk üç ve son iki koyu zemindir */
const renk = (s: RfmSegmenti) => `var(--rfm-${RFM_SEGMENTLERI.indexOf(s) + 1})`;
const KOYU = new Set<RfmSegmenti>(["Şampiyonlar", "Sadık müşteriler", "Potansiyel sadıklar", "Risk altında", "Kaybetmemeliyiz"]);

function Harita({ l }: { l: readonly RfmSatiri[] }) {
  const h = rfmHaritasi(l);
  const yazildi = new Set<string>();
  return (
    <div className="rfm-izgara" role="img" aria-label="Yakınlık (R) ve sıklık (F) puanına göre müşteri sayıları ve segmentler. Aynı bilgi tablo görünümünde de var.">
      {h.map((x) => {
        const ilk = !yazildi.has(x.segment);
        yazildi.add(x.segment);
        return (
          <div key={`${x.r}-${x.f}`} className={KOYU.has(x.segment) ? "rfm-h rfm-h--koyu" : "rfm-h"} style={{ background: renk(x.segment), gridColumn: x.r + 1, gridRow: 6 - x.f }}
            title={`${x.segment} · R ${x.r} · F ${x.f} · ${x.musteri} müşteri`}>
            <b>{x.musteri}</b>
            {ilk && <span>{x.segment}</span>}
          </div>
        );
      })}
      {[5, 4, 3, 2, 1].map((f) => <div key={`f${f}`} className="rfm-eks" style={{ gridColumn: 1, gridRow: 6 - f }}>F{f}</div>)}
      {[1, 2, 3, 4, 5].map((r) => <div key={`r${r}`} className="rfm-eks" style={{ gridColumn: r + 1, gridRow: 6 }}>R{r}</div>)}
    </div>
  );
}

export function Analitik() {
  const v = usePano();
  const { segment } = useFiltre();
  const [gorunum, setGorunum] = useState<"2b" | "3b">("2b");
  const [riskSeg, setRiskSeg] = useState("");
  const l = useMemo(() => rfmSatirlari(v, segment), [v, segment]);
  const seg = useMemo(() => rfmSegmentOzeti(l), [l]);
  const risk = riskOzeti(l);
  const n = useMemo(() => musteriSayilari(v, segment), [v, segment]);
  const ucb = useMemo(() => rfmHaritasi(l).map((x) => {
    const s = l.filter((y) => y.r === x.r && y.f === x.f);
    return { r: x.r, f: x.f, kisi: s.length, ortalama: s.length === 0 ? 0 : Math.round(s.reduce((t, y) => t + y.harcama, 0) / s.length) };
  }), [l]);
  const riskli = useMemo(() => l.filter((x) => RISK_AKSIYONU[x.rfm] && (!riskSeg || x.rfm === riskSeg)), [l, riskSeg]);

  const sutunlar: SiraliSutun<RfmSatiri>[] = [
    { anahtar: "ad", baslik: "Müşteri", sirala: (x) => x.ad, hucre: (x) => <div className="hucre-ad"><MusteriAdi id={x.id} ad={x.ad} /></div> },
    { anahtar: "tur", baslik: "Tür", sirala: (x) => x.segment, hucre: (x) => x.segment },
    { anahtar: "rfm", baslik: "RFM segmenti", sirala: (x) => x.rfm, hucre: (x) => <span className="tek-satir"><i className="seg-nokta" style={{ background: renk(x.rfm) }} />{x.rfm}</span> },
    { anahtar: "son", baslik: "Son ziyaret", sirala: (x) => x.sonZiyaret, hucre: (x) => <span className="tek-satir">{donemAdi(x.sonZiyaret, x.sonZiyaret)} {x.sonZiyaret.slice(0, 4)}</span> },
    { anahtar: "gun", baslik: "Gün önce", sayi: true, sirala: (x) => x.gunOnce, hucre: (x) => sayi(x.gunOnce) },
    { anahtar: "z", baslik: "Ziyaret", sayi: true, sirala: (x) => x.ziyaret, hucre: (x) => sayi(x.ziyaret) },
    { anahtar: "s", baslik: "Saat", sayi: true, sirala: (x) => x.saat, hucre: (x) => sayi(x.saat) },
    { anahtar: "h", baslik: "Harcama", sayi: true, sirala: (x) => x.harcama, hucre: (x) => <span className="tek-satir">{tl(x.harcama)}</span> },
    { anahtar: "a", baslik: "Önerilen aksiyon", hucre: (x) => <span className="hucre-metin">{RISK_AKSIYONU[x.rfm]}</span> },
  ];

  return (
    <div className="yigin">
      <p className="pano-ozet">
        RFM: <strong>R</strong> son ziyaretin yakınlığı, <strong>F</strong> ziyaret sıklığı, <strong>M</strong> toplam harcama.
        R son ziyaretin {donemAdi(PANO_BUGUN, PANO_BUGUN)} tarihinden kaç gün önce olduğuna göre (7 gün içinde 5 … 60 günden eski 1), F ve M müşteriler arasındaki sıraya göre 1–5 puan alır.
        Bu ekran en az bir kez gelen <strong>{sayi(n.gelen)}</strong> müşteriyi kapsar; kayıtlı {sayi(n.kayitli)} müşterinin {sayi(n.gelmeyen)} tanesi henüz gelmedi.
      </p>
      <div className="grafik-izgara">
        <section className="grafik" aria-labelledby="rfm-baslik">
          <div className="kart-ust">
            <h3 id="rfm-baslik" className="grafik__baslik">RFM haritası</h3>
            <div className="hap-grup" role="group" aria-label="Harita görünümü">
              <button type="button" className="hap" aria-pressed={gorunum === "2b"} onClick={() => setGorunum("2b")}>Segmentler</button>
              <button type="button" className="hap" aria-pressed={gorunum === "3b"} onClick={() => setGorunum("3b")}>3B</button>
            </div>
          </div>
          <p className="grafik__aciklama">Sütun R (sağa doğru daha yakın zamanda geldi), satır F (yukarı doğru daha sık geliyor). Hücredeki sayı müşteri sayısı.</p>
          <div className="grafik__alan">{gorunum === "2b" ? <Harita l={l} /> : <Rfm3B hucreler={ucb} />}</div>
        </section>
        <GrafikKabi baslik="Davranış segmentleri" aciklama="Renkler haritadaki bölgelerle aynı." tablo={
          <VeriTablosu aciklama="Davranış segmentleri" satirAnahtari={(x) => x.segment} satirlar={seg} sutunlar={[
            { anahtar: "s", baslik: "Segment", hucre: (x) => x.segment },
            { anahtar: "m", baslik: "Müşteri", sayi: true, hucre: (x) => sayi(x.musteri) },
            { anahtar: "p", baslik: "Pay", sayi: true, hucre: (x) => yuzde(x.pay) },
            { anahtar: "h", baslik: "Ort. harcama", sayi: true, hucre: (x) => tl(x.ortHarcama) },
            { anahtar: "g", baslik: "Ort. gün", sayi: true, hucre: (x) => sayi(x.ortGun) },
          ]} />
        }>
          <Cubuklar ad="Davranış segmentlerine göre müşteri sayısı" satirlar={seg.map((x) => ({ ad: x.segment, deger: x.musteri, metin: sayi(x.musteri), ek: ` ${yuzde(x.pay)}`, renk: renk(x.segment) }))} />
        </GrafikKabi>
      </div>
      <KohortTablosu segment={segment} />
      <section className="grafik grafik--genis" aria-labelledby="risk-baslik">
        <div className="kart-ust"><h3 id="risk-baslik" className="grafik__baslik">Pasifleşme riski olan müşteriler</h3></div>
        <p className="grafik__aciklama">Kaybetmemeliyiz, Risk altında ve Uyumak üzere segmentleri. Sözleşmesiz bir işletme olduğumuz için bu müşteriler “kaybedildi” değil, “pasifleşme riski” olarak izlenir.</p>
        <div className="mini-izgara">
          <div className="mini"><span>Müşteri</span><b>{sayi(risk.musteri)}</b></div>
          <div className="mini"><span>Gelen müşterilere oranı</span><b>{risk.pay === null ? "—" : yuzde(risk.pay)}</b></div>
          <div className="mini"><span>Öğrenci payı</span><b>{risk.ogrenciPay === null ? "—" : yuzde(risk.ogrenciPay)}</b></div>
          <div className="mini"><span>Son ziyaretten bu yana ort.</span><b>{risk.ortGun === null ? "—" : `${sayi(risk.ortGun)} gün`}</b></div>
          <div className="mini"><span>Geçmiş harcamaları</span><b>{tlKisa(risk.harcama)}</b></div>
        </div>
        <div className="filtreler">
          <Filtre etiket="Risk segmenti" deger={riskSeg} degisti={setRiskSeg} secenekler={[{ deger: "", etiket: "Üç segment birlikte" }, ...Object.keys(RISK_AKSIYONU).map((s) => ({ deger: s, etiket: s }))]} />
        </div>
        <SiraliTablo aciklama="Pasifleşme riski olan müşteriler" birim="müşteri" sutunlar={sutunlar} satirlar={riskli} satirAnahtari={(x) => x.id} sayfa={15} ilkSira={{ anahtar: "h", yon: -1 }} />
      </section>
    </div>
  );
}
