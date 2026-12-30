// Kaydırmalı sahneler için ortak yardımcı.
// BASE_SAHNE.izle(el, cb): el uzun bir sahne kabıdır (içinde sticky bölüm). Kaydırdıkça
// cb(p) çağrılır; p = 0 (sahnenin başı) ... 1 (sahnenin sonu). el üzerine --p de yazılır.
// Hareket azaltma tercihinde hiçbir şey canlandırılmaz: el'e data-sabit konur, sahne
// normal akışta, alt alta okunur.

(() => {
  const azalt = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sahneler = [];
  let bekliyor = false;

  const sinirla = (v) => Math.min(1, Math.max(0, v));

  // Sticky bölüm header'ın altında durur: kaydırma yolu = kap yüksekliği - görünür alan
  // Tam ekran sahne (secenek.tamEkran) header'ın altına da uzanır: sticky bölüm en üstte durur.
  let ustH = 0;
  const ustPayi = (s) => (s.tamEkran ? 0 : ustH);
  const yolUzunlugu = (kapYuksekligi, u) => kapYuksekligi - (window.innerHeight - u);

  function hesapla() {
    bekliyor = false;
    if (azalt.matches) return; // sabit kipte değişken yazılmaz; CSS son hâli gösterir
    // Önce hepsini oku, sonra yaz (düzen hesaplamasını tek seferde tut)
    const olcumler = sahneler.map((s) => {
      const r = s.el.getBoundingClientRect();
      const u = ustPayi(s);
      const yol = yolUzunlugu(r.height, u);
      return yol > 0 ? sinirla((u - r.top) / yol) : 0;
    });
    sahneler.forEach((s, i) => {
      const p = olcumler[i];
      if (p === s.son) return;
      s.son = p;
      s.el.style.setProperty("--p", p.toFixed(4));
      s.cb(p);
    });
  }

  function iste() {
    if (!bekliyor) {
      bekliyor = true;
      requestAnimationFrame(hesapla);
    }
  }

  function kipUygula() {
    for (const s of sahneler) {
      if (azalt.matches) {
        s.el.classList.remove("sahne--canli");
        s.el.setAttribute("data-sabit", "");
        s.el.style.removeProperty("--p");
        s.son = null;
        s.sifirla?.();
      } else {
        s.el.removeAttribute("data-sabit");
        s.el.classList.add("sahne--canli");
      }
    }
    if (!azalt.matches) iste();
  }

  // Yapışkan header'ın yüksekliği: sahne onun altındaki alana sığsın (--ust-h)
  const ust = document.querySelector(".site-ust");
  if (ust && "ResizeObserver" in window) {
    // İlk değer hemen yazılsın (ilk çizimde sahne yerinden kaymasın)
    ustH = ust.offsetHeight;
    document.documentElement.style.setProperty("--ust-h", `${ustH}px`);
    new ResizeObserver(() => {
      ustH = ust.offsetHeight;
      document.documentElement.style.setProperty("--ust-h", `${ustH}px`);
      iste();
    }).observe(ust);
  }

  window.addEventListener("scroll", iste, { passive: true });
  window.addEventListener("resize", iste);
  azalt.addEventListener("change", kipUygula);

  window.BASE_SAHNE = {
    izle(el, cb, sifirla, secenek = {}) {
      if (!el) return;
      sahneler.push({ el, cb, sifirla, tamEkran: !!secenek.tamEkran, son: null });
      kipUygula();
    },
    // Sahnenin p ilerlemesine denk gelen sayfa kaydırma konumu
    konum(el, p) {
      const s = sahneler.find((x) => x.el === el);
      const u = s ? ustPayi(s) : ustH;
      const r = el.getBoundingClientRect();
      return window.scrollY + r.top - u + p * yolUzunlugu(r.height, u);
    },
  };
})();
