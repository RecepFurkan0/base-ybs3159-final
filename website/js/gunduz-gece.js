// Ana sayfa kapanışı: güneş–ay kontrolü cepheyi gündüzden geceye çevirir. Kendiliğinden hareket etmez, gündüzle açılır.
// Gece karesi yumuşak kenarlı bir maskeyle soldan açılır; kenar bir ışık kaynağının üstünden geçerken o ışık parlar.

(() => {
  const bolum = document.querySelector(".kapanis");
  const kontrol = bolum && bolum.querySelector(".gun-gece");
  if (!kontrol) return;
  const { en } = window.BASE;
  const cubuk = kontrol.querySelector("input");
  const kare = bolum.querySelector(".kapanis__kare");
  const gece = kare.querySelector(".kapanis__gece");
  const cizgi = kare.querySelector(".kapanis__cizgi");
  const azHareket = matchMedia("(prefers-reduced-motion: reduce)");
  const PAY = 0.16; // yumuşak kenarın yarı genişliği (ekran genişliğine oran)

  // Işık kaynakları: 16:9 karedeki yer (x, y) ve parıltının çapı, kare yüksekliğine oranla
  const ISIKLAR = [
    [0.119, 0.068, 0.2], [0.329, 0.068, 0.2], [0.506, 0.068, 0.2], [0.692, 0.068, 0.2], [0.881, 0.068, 0.2],
    [0.402, 0.17, 0.42], [0.54, 0.17, 0.46], [0.976, 0.205, 0.34],
    [0.18, 0.65, 0.2], [0.358, 0.7, 0.24], [0.452, 0.7, 0.24], [0.543, 0.7, 0.24],
    [0.725, 0.58, 0.22], [0.76, 0.575, 0.22], [0.76, 0.74, 0.46], [0.87, 0.6, 0.4],
  ].map(([x, y, cap]) => {
    const el = document.createElement("i");
    el.className = "kapanis__isik";
    el.style.cssText = `--x:${x};--y:${y};--cap:${cap}`;
    kare.append(el);
    return { el, x };
  });

  let olcek = 1; // karenin ekrana göre genişliği: mobilde yanlar taşar
  new ResizeObserver(() => {
    const { width: g, height: y } = kare.getBoundingClientRect();
    if (!g) return;
    const dar = matchMedia("(max-aspect-ratio: 1/1)").matches && !matchMedia("(min-aspect-ratio: 1/1)").matches;
    olcek = (Math.max(y, dar ? g * 1.5 : (g * 9) / 16) * 16) / 9 / g;
    ciz();
  }).observe(kare);

  let goruntu = 0; // ekrandaki değer, 0 gündüz 1 gece
  let istek = 0;
  let onceki = 0;
  let gecis = null; // simgeye basınca kontrolün kendi yolculuğu

  function ciz() {
    const kenar = -PAY + goruntu * (1 + 2 * PAY);
    gece.style.visibility = goruntu > 0 ? "visible" : "hidden";
    gece.style.setProperty("--kenar", `${(kenar * 100).toFixed(2)}%`);
    gece.classList.toggle("kapanis__gece--tam", goruntu === 1);
    cizgi.style.transform = `translateX(${(kenar * 100).toFixed(2)}cqw)`;
    cizgi.style.opacity = Math.max(0, Math.min(1, goruntu * 12, (1 - goruntu) * 12)).toFixed(3);
    for (const { el, x } of ISIKLAR) {
      const k = (kenar - (0.5 + (x - 0.5) * olcek)) / PAY; // 0: kenar tam ışığın üstünde
      const yan = Math.max(0, Math.min(1, (k + 0.7) / 0.9));
      const sonum = Math.max(0, Math.min(1, (2.4 - k) / 2.2));
      el.style.opacity = goruntu === 0 || goruntu === 1 ? "0" : (yan * yan * (3 - 2 * yan) * sonum).toFixed(3);
    }
  }

  function yaz() {
    const d = Number(cubuk.value);
    kontrol.style.setProperty("--t", d / 100);
    kontrol.classList.toggle("gun-gece--gece", d >= 50);
    cubuk.setAttribute("aria-valuetext", d === 0 ? (en ? "Day" : "Gündüz") : d === 100 ? (en ? "Night" : "Gece") : en ? `${Math.round(d)}% night` : `Yüzde ${Math.round(d)} gece`);
  }

  function adim(simdi) {
    istek = 0;
    const gecen = Math.min(64, simdi - onceki);
    onceki = simdi;
    if (gecis) {
      gecis.sure += gecen / 1500;
      const s = Math.min(1, gecis.sure);
      cubuk.value = gecis.bas + (gecis.son - gecis.bas) * (s * s * (3 - 2 * s));
      if (s === 1) gecis = null;
      yaz();
    }
    const hedef = Number(cubuk.value) / 100;
    goruntu += (hedef - goruntu) * (1 - Math.exp(-gecen / 90));
    if (!gecis && Math.abs(hedef - goruntu) < 0.002) goruntu = hedef;
    ciz();
    if (gecis || goruntu !== hedef) istek = requestAnimationFrame(adim);
  }

  function baslat() {
    yaz();
    if (azHareket.matches) {
      goruntu = Number(cubuk.value) / 100;
      ciz();
    } else if (!istek) {
      onceki = performance.now();
      istek = requestAnimationFrame(adim);
    }
  }

  cubuk.addEventListener("input", () => {
    gecis = null;
    baslat();
  });
  cubuk.addEventListener("pointerdown", () => { gecis = null; });
  cubuk.addEventListener("keydown", (o) => {
    const yon = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[o.key];
    if (!yon) return;
    o.preventDefault();
    gecis = null;
    cubuk.value = Math.round(Number(cubuk.value)) + yon;
    baslat();
  });
  for (const dugme of kontrol.querySelectorAll("button")) {
    dugme.addEventListener("click", () => {
      const son = Number(dugme.dataset.deger);
      if (azHareket.matches) cubuk.value = son;
      else gecis = { bas: Number(cubuk.value), son, sure: 0 };
      baslat();
    });
  }

  cubuk.value = 0; // tarayıcı eski değeri geri getirse de gündüzle açılır
  yaz();
  ciz();
  kontrol.hidden = false;
})();
