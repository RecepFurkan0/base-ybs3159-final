import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";

interface AlanOzellikleri extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  etiket: string;
  ipucu?: string;
  hata?: string;
}

export function FormAlani({ etiket, ipucu, hata, ...girdi }: AlanOzellikleri) {
  const id = useId();
  const aciklayan = [ipucu && `${id}-ipucu`, hata && `${id}-hata`].filter(Boolean).join(" ");
  return (
    <div className="alan">
      <label htmlFor={id}>{etiket}</label>
      <input id={id} aria-invalid={hata ? true : undefined} aria-describedby={aciklayan || undefined} {...girdi} />
      {ipucu && <p id={`${id}-ipucu`} className="alan__ipucu">{ipucu}</p>}
      {hata && <p id={`${id}-hata`} className="alan__hata">{hata}</p>}
    </div>
  );
}

export function MetinAlani({ etiket, ipucu, ...girdi }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & { etiket: string; ipucu?: string }) {
  const id = useId();
  return (
    <div className="alan">
      <label htmlFor={id}>{etiket}</label>
      <textarea id={id} aria-describedby={ipucu && `${id}-ipucu`} {...girdi} />
      {ipucu && <p id={`${id}-ipucu`} className="alan__ipucu">{ipucu}</p>}
    </div>
  );
}

interface AramaOzellikleri {
  etiket: string;
  deger: string;
  degisti: (deger: string) => void;
}

export function Arama({ etiket, deger, degisti }: AramaOzellikleri) {
  return <FormAlani type="search" etiket={etiket} value={deger} onChange={(e) => degisti(e.target.value)} />;
}

interface FiltreOzellikleri<T extends string> {
  etiket: string;
  deger: T;
  secenekler: { deger: T; etiket: string }[];
  degisti: (deger: T) => void;
}

export function Filtre<T extends string>({ etiket, deger, secenekler, degisti }: FiltreOzellikleri<T>) {
  const id = useId();
  return (
    <div className="alan">
      <label htmlFor={id}>{etiket}</label>
      <select id={id} value={deger} onChange={(e) => degisti(e.target.value as T)}>
        {secenekler.map((s) => (
          <option key={s.deger} value={s.deger}>{s.etiket}</option>
        ))}
      </select>
    </div>
  );
}
