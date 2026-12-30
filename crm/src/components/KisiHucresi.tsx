import type { ReactNode } from "react";
import { DurumRozeti } from "./DurumRozeti";

/** Müşterinin adı; gerçek kişi ile sentetik kayıt yazıyla ayrılır. */
export function KisiHucresi({ ad, sentetik, children }: { ad: ReactNode; sentetik: boolean; children?: ReactNode }) {
  return (
    <div className="hucre-ad">
      <div>{ad}</div>
      {children}
      <DurumRozeti tur={sentetik ? "notr" : "olumlu"}>{sentetik ? "Sentetik" : "Siteden"}</DurumRozeti>
    </div>
  );
}
