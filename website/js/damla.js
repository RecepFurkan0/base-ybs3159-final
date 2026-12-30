// Arka plan damlaları: sağ üstten sol alta çapraz, yavaş süzülen soluk kahve damlaları.
// Sayfanın arkasında sabit bir <canvas>'a çizilir; içerik ve tıklamalar etkilenmez.
// Hareket azaltma tercihinde hiç çalışmaz, sekme arka plandayken durur.
(() => {
  "use strict";

  const hareketAz = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (hareketAz.matches) return;

  const tuval = document.createElement("canvas");
  tuval.className = "damlalar";
  tuval.setAttribute("aria-hidden", "true");
  document.body.prepend(tuval);
  const baglam = tuval.getContext("2d");
  if (!baglam) return;

  // Marka renkleri: karamel, terracotta, krem (tokens.css)
  const RENKLER = ["183 120 74", "189 112 88", "234 216 191"];
  const ACI = 0.38; // dikeyden sapma (radyan): sağ üstten sol alta
  const DX = -Math.sin(ACI);
  const DY = Math.cos(ACI);

  let gen = 0;
  let yuk = 0;
  let damlalar = [];
  let onceki = 0;
  let istek = 0;

  const rastgele = (a, b) => a + Math.random() * (b - a);

  function yeniDamla(ilk) {
    const boy = rastgele(22, 54);
    return {
      // Çapraz gittiği için sağ kenarın biraz dışından da doğar
      x: rastgele(0, gen + yuk * 0.45),
      y: ilk ? rastgele(-yuk, yuk) : rastgele(-yuk * 0.3, -boy),
      boy,
      kalinlik: rastgele(1.4, 2.6),
      hiz: rastgele(26, 62), // px/sn
      saydam: rastgele(0.16, 0.32),
      renk: RENKLER[Math.floor(Math.random() * RENKLER.length)],
    };
  }

  function boyutla() {
    const oran = Math.min(window.devicePixelRatio || 1, 2);
    gen = window.innerWidth;
    yuk = window.innerHeight;
    tuval.width = Math.round(gen * oran);
    tuval.height = Math.round(yuk * oran);
    baglam.setTransform(oran, 0, 0, oran, 0, 0);
    // Yoğunluk ekran alanına göre: seyrek, yağmur gibi değil
    const adet = Math.min(42, Math.max(12, Math.round((gen * yuk) / 38000)));
    while (damlalar.length < adet) damlalar.push(yeniDamla(true));
    damlalar.length = adet;
  }

  function ciz(zaman) {
    const dt = onceki ? Math.min((zaman - onceki) / 1000, 0.05) : 0;
    onceki = zaman;
    baglam.clearRect(0, 0, gen, yuk);
    for (let i = 0; i < damlalar.length; i++) {
      const d = damlalar[i];
      d.x += DX * d.hiz * dt;
      d.y += DY * d.hiz * dt;
      if (d.y - d.boy > yuk || d.x + d.boy < 0) {
        damlalar[i] = yeniDamla(false);
        continue;
      }
      // Kuyruk soluk, baş dolu: damla yönünde akan ince çizgi
      const kx = d.x - DX * d.boy;
      const ky = d.y - DY * d.boy;
      const g = baglam.createLinearGradient(kx, ky, d.x, d.y);
      g.addColorStop(0, `rgb(${d.renk} / 0)`);
      g.addColorStop(1, `rgb(${d.renk} / ${d.saydam})`);
      baglam.strokeStyle = g;
      baglam.lineWidth = d.kalinlik;
      baglam.lineCap = "round";
      baglam.beginPath();
      baglam.moveTo(kx, ky);
      baglam.lineTo(d.x, d.y);
      baglam.stroke();
      // Damlanın yuvarlak başı
      baglam.fillStyle = `rgb(${d.renk} / ${d.saydam * 1.2})`;
      baglam.beginPath();
      baglam.arc(d.x, d.y, d.kalinlik * 0.9, 0, Math.PI * 2);
      baglam.fill();
    }
    istek = requestAnimationFrame(ciz);
  }

  function baslat() {
    if (istek) return;
    onceki = 0;
    istek = requestAnimationFrame(ciz);
  }
  function durdur() {
    cancelAnimationFrame(istek);
    istek = 0;
  }

  boyutla();
  baslat();
  window.addEventListener("resize", boyutla);
  document.addEventListener("visibilitychange", () => (document.hidden ? durdur() : baslat()));
  hareketAz.addEventListener("change", (e) => {
    if (e.matches) {
      durdur();
      tuval.remove();
    }
  });
})();
