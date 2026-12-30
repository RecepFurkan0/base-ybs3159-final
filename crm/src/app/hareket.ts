import { useEffect, useLayoutEffect, useState, type RefObject } from "react";

/* Ekran hareketleri. Süreler ve biçimler src/styles/hareket.css dosyasındadır. */

export const hareketAz = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Grafikler ekrana girince çizilir; imlecin kart üstündeki yeri ışık için CSS'e verilir. */
export function useHareket() {
  useEffect(() => {
    const kok = document.documentElement;
    const gozcu = new IntersectionObserver((l) => {
      for (const e of l) if (e.isIntersecting) { e.target.setAttribute("data-gorundu", ""); gozcu.unobserve(e.target); }
    });
    const izle = () => { for (const el of document.querySelectorAll(".grafik:not([data-gorundu])")) gozcu.observe(el); };
    const degisim = new MutationObserver(izle);
    degisim.observe(document.body, { childList: true, subtree: true });
    izle();
    kok.classList.add("hareketli");
    const imlec = (e: PointerEvent) => {
      const kart = e.target instanceof Element ? e.target.closest<HTMLElement>(".kpi") : null;
      if (!kart) return;
      const k = kart.getBoundingClientRect();
      kart.style.setProperty("--mx", `${e.clientX - k.left}px`);
      kart.style.setProperty("--my", `${e.clientY - k.top}px`);
    };
    document.addEventListener("pointermove", imlec, { passive: true });
    return () => {
      gozcu.disconnect();
      degisim.disconnect();
      kok.classList.remove("hareketli");
      document.removeEventListener("pointermove", imlec);
    };
  }, []);
}

/** Menüde seçili satırın yeri; zemin yeni satıra kayar. */
export function useMenuIzi(nav: RefObject<HTMLElement | null>, yol: string) {
  const [iz, setIz] = useState<{ ust: number; boy: number } | null>(null);
  useLayoutEffect(() => {
    const el = nav.current;
    if (!el) return;
    const olc = () => {
      const a = el.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!a || a.offsetHeight === 0) return setIz(null);
      const ust = a.getBoundingClientRect().top - el.getBoundingClientRect().top;
      setIz((e) => (e && e.ust === ust && e.boy === a.offsetHeight ? e : { ust, boy: a.offsetHeight }));
    };
    olc();
    const g = new ResizeObserver(olc);
    g.observe(el);
    return () => g.disconnect();
  }, [nav, yol]);
  return iz;
}
