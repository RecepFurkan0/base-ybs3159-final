import { useState, type ReactNode } from "react";
import type { Degisim } from "../domain/bicim";
import { DurumRozeti } from "./DurumRozeti";
import { Modal } from "./Modal";
import { Sayac } from "./Sayac";

export interface KpiTanimi {
  soru: string;
  formul: string;
  kaynak: string;
  /** Seçili filtredeki sayılarla hesap: ad ve değer */
  hesap: [string, string][];
  not?: string;
}

interface Ozellikler {
  baslik: string;
  /** Biçimlenmiş değer ya da değer listesi. null: veri yok ya da hesaplanamıyor. */
  deger: ReactNode;
  bosMetin?: string;
  /** Önceki dönemle karşılaştırma satırı */
  kiyas?: ReactNode;
  aciklama?: ReactNode;
  ikincil?: boolean;
  tanim?: KpiTanimi;
}

export function KpiKarti({ baslik, deger, bosMetin = "Veri yok", kiyas, aciklama, ikincil, tanim }: Ozellikler) {
  const [acik, setAcik] = useState(false);
  return (
    <article className={ikincil ? "kpi kpi--ikincil" : "kpi"}>
      <div className="kart-ust">
        <h3 className="kpi__baslik">{baslik}</h3>
        {tanim && (
          <button type="button" className="metin-dugme" aria-label={`Hesap: ${baslik}`} onClick={() => setAcik(true)}>
            Hesap
          </button>
        )}
      </div>
      {deger === null
        ? <p className="kpi__deger kpi__deger--yok">{bosMetin}</p>
        : typeof deger === "string" ? <p className="kpi__deger"><Sayac metin={deger} /></p> : deger}
      {kiyas && <p className="kpi__kiyas">{kiyas}</p>}
      {aciklama && <p className="kpi__aciklama">{aciklama}</p>}
      {tanim && (
        <Modal acik={acik} baslik={baslik} kapat={() => setAcik(false)}>
          <p>{tanim.soru}</p>
          <dl className="hesap">
            <dt>Formül</dt>
            <dd>{tanim.formul}</dd>
            <dt>Kaynak</dt>
            <dd>{tanim.kaynak}</dd>
            {tanim.hesap.length > 0 && <dt>Seçili filtreyle hesap</dt>}
            {tanim.hesap.map(([ad, d]) => (
              <dd key={ad} className="hesap__satir"><span>{ad}</span><strong>{d}</strong></dd>
            ))}
          </dl>
          {tanim.not && <p className="kpi__aciklama">{tanim.not}</p>}
        </Modal>
      )}
    </article>
  );
}

/** Önceki döneme göre değişim: işaret yönü, şekil ve renk ise iyi mi kötü mü olduğunu söyler. */
export function DegisimRozeti({ degisim, artisIyi }: { degisim: Degisim; artisIyi: boolean }) {
  const iyi = degisim.yon === 0 ? null : degisim.yon > 0 === artisIyi;
  return (
    // Yönü metindeki ok söyler; renk iyi mi kötü mü olduğunu gösterir
    <DurumRozeti tur={iyi === null ? "notr" : iyi ? "olumlu" : "olumsuz"} simgesiz>
      {degisim.metin}
      <span className="gorunmez">{degisim.yon > 0 ? " artış" : degisim.yon < 0 ? " azalış" : " değişmedi"}{iyi !== null && (iyi ? ", iyileşme" : ", kötüleşme")}</span>
    </DurumRozeti>
  );
}
