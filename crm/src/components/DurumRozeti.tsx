import type { ReactNode } from "react";

export type RozetTuru = "notr" | "olumlu" | "uyari" | "olumsuz";

const SEKILLER: Record<RozetTuru, string> = {
  notr: "M6 1.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Z",
  olumlu: "M2 6.5 5 9.5 10 3",
  uyari: "M6 1.5v5.5M6 10v.5",
  olumsuz: "M2.5 2.5l7 7M9.5 2.5l-7 7",
};

/** Durumu yazı söyler; şekil ve renk yalnız destektir. */
export function DurumRozeti({ tur = "notr", simgesiz = false, children }: { tur?: RozetTuru; simgesiz?: boolean; children: ReactNode }) {
  return (
    <span className={`rozet rozet--${tur}`}>
      {!simgesiz && <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={SEKILLER[tur]} />
      </svg>}
      {children}
    </span>
  );
}
