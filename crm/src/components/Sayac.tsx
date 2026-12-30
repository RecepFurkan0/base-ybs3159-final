import { useLayoutEffect, useRef } from "react";
import { hareketAz } from "../app/hareket";
import { sayacParcala, sayacYaz } from "../domain/sayac";

const SURE = 900;

/** Sayı yerine sayarak gelir; filtre değişince eski değerden yenisine gider. Ekran okuyucu yalnız son değeri okur. */
export function Sayac({ metin }: { metin: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const onceki = useRef<{ deger: number; son: string } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const p = sayacParcala(metin);
    if (!el || !p || hareketAz()) return;
    // Birim ya da işaret değiştiyse (bin TL, Mn TL) eski sayıdan devam etmek yanıltır
    const bicim = p.on + p.son;
    const bas = onceki.current?.son === bicim ? onceki.current.deger : 0;
    let su = bas;
    const bitir = () => { el.textContent = metin; su = p.deger; };
    const t0 = performance.now();
    let kare = 0;
    const adim = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / SURE));
      if (k === 1) return bitir();
      su = bas + (p.deger - bas) * (1 - (1 - k) ** 3);
      el.textContent = sayacYaz(p, su);
      kare = requestAnimationFrame(adim);
    };
    el.textContent = sayacYaz(p, bas);
    kare = requestAnimationFrame(adim);
    // Sekme arka plandayken kare çizilmez; değer yine de yerine oturur
    const yedek = window.setTimeout(bitir, SURE + 200);
    return () => {
      cancelAnimationFrame(kare);
      window.clearTimeout(yedek);
      onceki.current = { deger: su, son: bicim };
    };
  }, [metin]);
  return <><span ref={ref} aria-hidden="true">{metin}</span><span className="gorunmez">{metin}</span></>;
}
