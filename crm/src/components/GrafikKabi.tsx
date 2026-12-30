import { useId, useState, type ReactNode } from "react";

interface Ozellikler {
  baslik: string;
  aciklama?: string;
  /** Aynı verinin tablosu; verilirse grafik ile tablo arasında geçiş düğmesi çıkar */
  tablo?: ReactNode;
  /** Izgarada bütün satırı kaplar */
  genis?: boolean;
  children: ReactNode;
}

/** Grafiğin başlığı, açıklaması ve çerçevesi. Grafiğin kendisi children olarak gelir. */
export function GrafikKabi({ baslik, aciklama, tablo, genis, children }: Ozellikler) {
  const id = useId();
  const [tabloda, setTabloda] = useState(false);
  const gosterilecek = tabloda ? "Grafik" : "Tablo";
  return (
    <section className={genis ? "grafik grafik--genis" : "grafik"} aria-labelledby={id}>
      <div className="kart-ust">
        <h3 id={id} className="grafik__baslik">{baslik}</h3>
        {tablo && (
          <button type="button" className="metin-dugme" aria-label={`${gosterilecek}: ${baslik}`} onClick={() => setTabloda(!tabloda)}>
            {gosterilecek}
          </button>
        )}
      </div>
      {aciklama && <p className="grafik__aciklama">{aciklama}</p>}
      <div className="grafik__alan">{tablo && tabloda ? tablo : children}</div>
    </section>
  );
}
