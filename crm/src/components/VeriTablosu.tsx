import type { ReactNode } from "react";
import { BosDurum } from "./Durumlar";

export interface Sutun<T> {
  anahtar: string;
  baslik: string;
  hucre: (satir: T) => ReactNode;
  /** Sayı sütunları sağa hizalanır. */
  sayi?: boolean;
}

interface Ozellikler<T> {
  aciklama: string;
  sutunlar: Sutun<T>[];
  satirlar: T[];
  satirAnahtari: (satir: T) => string;
  bosBaslik?: string;
  bosMetin?: string;
}

export function VeriTablosu<T>({
  aciklama,
  sutunlar,
  satirlar,
  satirAnahtari,
  bosBaslik = "Kayıt yok",
  bosMetin = "Bu görünümde gösterilecek kayıt bulunmuyor.",
}: Ozellikler<T>) {
  if (satirlar.length === 0) return <BosDurum baslik={bosBaslik}>{bosMetin}</BosDurum>;

  return (
    // Dar ekranda tablo kendi içinde kayar; tabIndex klavyeyle kaydırmayı sağlar
    <div className="tablo-kap" role="region" aria-label={aciklama} tabIndex={0}>
      <table className="tablo">
        <caption className="gorunmez">{aciklama}</caption>
        <thead>
          <tr>
            {sutunlar.map((s) => (
              <th key={s.anahtar} scope="col" className={s.sayi ? "sayi" : undefined}>
                {s.baslik}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((satir) => (
            <tr key={satirAnahtari(satir)}>
              {sutunlar.map((s) => (
                <td key={s.anahtar} className={s.sayi ? "sayi" : undefined}>
                  {s.hucre(satir)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
