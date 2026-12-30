// Ana sayfa kahve sahnesi: kaydırdıkça barda iced latte hazırlanır (film, js/film.js):
// boş bardak → süt → espresso → buz ve kapak. Üç not aynı yerde sırayla değişir:
// barista (süt, p 0–0,3), çekirdek (espresso, 0,3–0,6), BASE ve kahve (buz + kapak, 0,6–1).
// Not görünürlükleri --n1..3 olarak bölüm üzerine yazılır; görünüm css/style.css'te.
// Hareket azaltmada / JS yokken: sabit son kare (C4) ve üç not alt alta.

(() => {
  const sahne = document.querySelector(".sahne--kahve");
  if (!sahne || !window.BASE_SAHNE) return;

  const sinirla = (v) => Math.min(1, Math.max(0, v));
  const yumusak = (t) => t * t * (3 - 2 * t);
  const ara = (p, bas, son) => yumusak(sinirla((p - bas) / (son - bas)));

  // Bardak sağda (genişliğin ~%68'i); dikey ekranda kare tam genişlikte, üstte çizilir.
  const film = window.BASE_FILM?.kur(sahne, {
    sonP: 0.94,
    odakX: 0.68,
    mobilHedef: 1,
  });

  // Notların giriş/çıkış aralıkları (film: süt ~0–0,3, espresso ~0,33–0,56, buz + kapak ~0,57–0,94)
  const NOTLAR = [
    [null, [0.27, 0.32]],
    [[0.31, 0.36], [0.56, 0.61]],
    [[0.6, 0.65], null],
  ];

  function ciz(p) {
    film?.ciz(p);
    NOTLAR.forEach(([giris, cikis], i) => {
      const g = giris ? ara(p, ...giris) : 1;
      const c = cikis ? 1 - ara(p, ...cikis) : 1;
      sahne.style.setProperty(`--n${i + 1}`, Math.min(g, c).toFixed(3));
    });
  }

  function sifirla() {
    film?.sifirla();
    for (let i = 1; i <= NOTLAR.length; i++) sahne.style.removeProperty(`--n${i}`);
  }

  window.BASE_SAHNE.izle(sahne, ciz, sifirla);
})();
