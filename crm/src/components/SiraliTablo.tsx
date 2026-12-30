import { useEffect, useMemo, useState, type ReactNode } from "react";
import { sayi } from "../domain/bicim";
import { BosDurum } from "./Durumlar";

export interface SiraliSutun<T> {
  anahtar: string;
  baslik: string;
  hucre: (satir: T) => ReactNode;
  /** Verilirse başlığa tıklayınca bu değere göre sıralanır */
  sirala?: (satir: T) => number | string | null;
  sayi?: boolean;
}

interface Ozellikler<T> {
  aciklama: string;
  sutunlar: SiraliSutun<T>[];
  satirlar: T[];
  satirAnahtari: (satir: T) => string;
  /** Kayıt adı, ör. "müşteri" */
  birim: string;
  sayfa?: number;
  ilkSira?: { anahtar: string; yon: 1 | -1 };
  bosBaslik?: string;
  bosMetin?: string;
}

/** Başlığa tıklayınca sıralanan, sayfalı tablo */
export function SiraliTablo<T>({ aciklama, sutunlar, satirlar, satirAnahtari, birim, sayfa = 25, ilkSira, bosBaslik = "Kayıt yok", bosMetin = "Bu seçimde kayıt yok." }: Ozellikler<T>) {
  const [sira, setSira] = useState(ilkSira ?? null);
  const [no, setNo] = useState(0);
  const sirali = useMemo(() => {
    const s = sira && sutunlar.find((x) => x.anahtar === sira.anahtar)?.sirala;
    if (!s) return satirlar;
    return [...satirlar].sort((a, b) => {
      const x = s(a), y = s(b);
      if (x === y) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "tr")) * sira.yon;
    });
  }, [satirlar, sira, sutunlar]);
  const sayfaSayisi = Math.max(1, Math.ceil(sirali.length / sayfa));
  useEffect(() => { setNo(0); }, [satirlar]);
  const n = Math.min(no, sayfaSayisi - 1);

  if (satirlar.length === 0) return <BosDurum baslik={bosBaslik}>{bosMetin}</BosDurum>;
  const tikla = (anahtar: string) => {
    setSira((o) => ({ anahtar, yon: o?.anahtar === anahtar ? (o.yon === 1 ? -1 : 1) : -1 }));
    setNo(0);
  };
  return (
    <>
      <div className="tablo-kap" role="region" aria-label={aciklama} tabIndex={0}>
        <table className="tablo">
          <caption className="gorunmez">{aciklama}</caption>
          <thead>
            <tr>
              {sutunlar.map((s) => (
                <th key={s.anahtar} scope="col" className={s.sayi ? "sayi" : undefined}
                  aria-sort={sira?.anahtar === s.anahtar ? (sira.yon === 1 ? "ascending" : "descending") : s.sirala ? "none" : undefined}>
                  {s.sirala ? (
                    <button type="button" className="tablo__sirala" onClick={() => tikla(s.anahtar)}>
                      {s.baslik}<span aria-hidden="true">{sira?.anahtar === s.anahtar ? (sira.yon === 1 ? " ↑" : " ↓") : ""}</span>
                    </button>
                  ) : s.baslik}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sirali.slice(n * sayfa, (n + 1) * sayfa).map((satir) => (
              <tr key={satirAnahtari(satir)}>
                {sutunlar.map((s) => <td key={s.anahtar} className={s.sayi ? "sayi" : undefined}>{s.hucre(satir)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sayfalama">
        <span>{sayi(sirali.length)} {birim}{sayfaSayisi > 1 && ` · sayfa ${n + 1} / ${sayfaSayisi}`}</span>
        {sayfaSayisi > 1 && <>
        <button type="button" className="dugme dugme--ikincil" disabled={n === 0} onClick={() => setNo(n - 1)}>Önceki</button>
        <button type="button" className="dugme dugme--ikincil" disabled={n >= sayfaSayisi - 1} onClick={() => setNo(n + 1)}>Sonraki</button>
        </>}
      </div>
    </>
  );
}
