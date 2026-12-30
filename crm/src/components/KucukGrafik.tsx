import { useState } from "react";

interface Nokta {
  ad: string;
  /** null: o ay hesaplanamıyor */
  deger: number | null;
}

/** KPI kartındaki küçük aylık çubuk grafik. Son çubuk seçili dönemdir; üstüne gelince değer yazar. */
export function KucukGrafik({ ad, noktalar, yaz }: { ad: string; noktalar: Nokta[]; yaz: (x: number) => string }) {
  const [secili, setSecili] = useState<number | null>(null);
  const degerler = noktalar.map((n) => n.deger ?? 0);
  const ust = Math.max(...degerler.map(Math.abs), 0) || 1;
  const aktif = secili === null ? null : noktalar[secili]!;
  const ozet = noktalar.map((n) => `${n.ad}: ${n.deger === null ? "hesaplanamaz" : yaz(n.deger)}`).join(", ");

  return (
    <span className="kucuk-grafik">
      <span className="kucuk-grafik__cubuklar" role="img" aria-label={`${ad}. ${ozet}`} onPointerLeave={() => setSecili(null)}>
        {noktalar.map((n, i) => (
          <i
            key={n.ad}
            data-son={i === noktalar.length - 1 || undefined}
            data-secili={i === secili || undefined}
            style={{ height: `${Math.max(6, (Math.abs(n.deger ?? 0) / ust) * 100)}%` }}
            onPointerEnter={() => setSecili(i)}
          />
        ))}
      </span>
      <span className="kucuk-grafik__etiket" aria-hidden="true">
        {aktif ? `${aktif.ad}: ${aktif.deger === null ? "hesaplanamaz" : yaz(aktif.deger)}` : `Son ${noktalar.length} ay`}
      </span>
    </span>
  );
}
