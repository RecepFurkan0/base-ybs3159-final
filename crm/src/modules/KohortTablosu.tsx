import { useMemo } from "react";
import { usePano } from "../app/PanoFiltresi";
import { geriDonusOrtalamasi, kohortlar } from "../domain/analitik";
import { ayAdi, sayi, yuzde } from "../domain/bicim";
import { kpiVerisi } from "../domain/kpi";
import { PANO_BASI, PANO_BUGUN, type PanoSegmenti } from "../domain/pano";

/** Aylık kohort: ilk ziyareti aynı ayda olan müşterilerin sonraki aylarda ne kadarı geri döndü? */
export function KohortTablosu({ segment }: { segment: PanoSegmenti | null }) {
  const v = usePano();
  const l = useMemo(() => {
    const veri = segment === null ? v.veri : { ...v.veri, bookings: v.veri.bookings.filter((b) => v.segment.get(b.CustomerID) === segment) };
    return kohortlar(kpiVerisi(veri), PANO_BASI, PANO_BUGUN);
  }, [v, segment]);
  const aySayisi = Math.max(0, ...l.map((x) => x.oranlar.length - 1));
  const aylar = Array.from({ length: aySayisi }, (_, i) => i + 1);
  const ilk = geriDonusOrtalamasi(l, 1);
  return (
    <section className="grafik grafik--genis" aria-labelledby="kohort-baslik">
      <div className="kart-ust"><h3 id="kohort-baslik" className="grafik__baslik">Geri dönme tablosu (kohort)</h3></div>
      <p className="grafik__aciklama">
        Her satır, ilk ziyaretini o ay yapan müşteriler. Sütunlar, kaçının sonraki aylarda yeniden geldiğini gösterir. Boş hücre henüz yaşanmamış aydır.
        {ilk !== null && <> Müşterilerin ortalama <strong>{yuzde(ilk)}</strong> kadarı bir sonraki ay geri geldi.</>}
      </p>
      <div className="tablo-kap" role="region" aria-label="Geri dönme tablosu" tabIndex={0}>
        <table className="tablo kohort">
          <caption className="gorunmez">İlk ziyaret ayına göre müşterilerin sonraki aylarda geri dönme oranı</caption>
          <thead><tr><th scope="col">İlk ziyaret</th><th scope="col" className="sayi">Müşteri</th>{aylar.map((n) => <th key={n} scope="col">{n}. ay</th>)}</tr></thead>
          <tbody>
            {l.map((x) => (
              <tr key={x.ay}>
                <th scope="row">{ayAdi(x.ay)}</th>
                <td className="sayi">{sayi(x.kisi)}</td>
                {aylar.map((n) => {
                  const o = x.oranlar[n] ?? null;
                  return <td key={n} className="kohort__hucre">{o === null ? <span className="gorunmez">Henüz yaşanmadı</span> : <>{yuzde(o)}<span className="kohort__cubuk" aria-hidden="true"><i style={{ width: `${o * 100}%` }} /></span></>}</td>;
                })}
              </tr>
            ))}
            <tr className="kohort__toplam">
              <th scope="row">Toplam ve ortalama</th><td className="sayi">{sayi(l.reduce((t, x) => t + x.kisi, 0))}</td>
              {aylar.map((n) => { const o = geriDonusOrtalamasi(l, n); return <td key={n} className="kohort__hucre">{o === null ? "" : yuzde(o)}</td>; })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
