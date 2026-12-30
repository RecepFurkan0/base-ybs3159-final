// Ana sayfa dron sahnesi: kaydırdıkça dış cepheden camdan içeri, iç mekândan masaya ilerleyen kamera.
// Aşama 1 (yedek): üç kare arasında uzaktan yakına ölçek + çapraz geçiş.
// Aşama 2 (film, js/film.js): data-film klasöründeki kare dizisi aynı ilerleme değeriyle
// canvas'a çizilir. İlk kare yüklenince sahne--film eklenir ve
// sabit görseller gizlenir; o zamana kadar (ya da veri tasarrufunda) Aşama 1 çalışır.
// Her karenin yazısı kendi bölümünün ortasında belirir, sonunda kaybolur; son yazı kalır.

(() => {
  const sahne = document.querySelector(".sahne--dron");
  if (!sahne || !window.BASE_SAHNE) return;

  const adimlar = [...sahne.querySelectorAll(".sahne__adim")];
  const n = adimlar.length;
  const BOLUM = 1 / n;
  const GECIS = 0.09; // çapraz geçiş uzunluğu (toplam ilerlemenin payı)
  const YAKIN = 1.32; // karenin vardığı yakınlık; 1'den büyüyerek "ileri gider"

  const sinirla = (v) => Math.min(1, Math.max(0, v));
  const yumusak = (t) => t * t * (3 - 2 * t);

  // ---- Film (kare dizisi, js/film.js) ----
  // Son kare %92'de gelir, kalan kaydırmada masa karesi durur. Dikey ekranda dış cephe
  // karelerinde (filmin ilk %40'ı) kamera biraz uzak durur ki tabela sığsın (mobil kare 640 px'in %88'i).
  // Sahne header'ın altına uzanır (tam ekran); geniş ekranda kare üstten kırpılmaz ki tabela
  // header'ın altında nefes alsın, dikey ekranda kare header'ın altından başlar.
  const ust = document.querySelector(".site-ust");
  const film = window.BASE_FILM?.kur(sahne, {
    sonP: 0.92,
    odakY: 0.15,
    ustPay: () => ust?.offsetHeight ?? 0,
    // Kaydırmadan dururken açılış karesi nefes alır: 14 sn'de %4 yakınlaşma, hafif yatay
    // salınım; tabelaya doğru (odak). İlk ~80 px kaydırmada yumuşakça durur.
    nefes: { genlik: 0.04, kayma: 0.006, sure: 14000, bitisP: 0.03, odakX: 0.5, odakY: 0.25 },
    mobilHedef: 0.88,
    mobilKarisim: (t) => yumusak(sinirla((0.4 - t) / 0.4)),
  });

  function ciz(p) {
    film?.ciz(p);
    adimlar.forEach((adim, i) => {
      const bas = i * BOLUM;
      const son = bas + BOLUM;

      // Görünürlük: ilk kare hep görünür; sonrakiler bölüm başlamadan hemen önce belirir
      const g = i === 0 ? 1 : yumusak(sinirla((p - (bas - GECIS)) / GECIS));

      // Ölçek: kare belirmeye başladığı andan bölüm sonuna kadar 1 → YAKIN (kamera ilerler)
      const q = sinirla((p - (i === 0 ? 0 : bas - GECIS)) / (son - (i === 0 ? 0 : bas - GECIS)));
      const z = 1 + (YAKIN - 1) * yumusak(q);

      // Yazı: ilki başta görünür; diğerleri bölüme girerken belirir; son yazı sonda kalır
      const giris = i === 0 ? 1 : yumusak(sinirla((p - (bas + 0.02)) / 0.07));
      const cikis = i === n - 1 ? 1 : 1 - yumusak(sinirla((p - (son - 0.1)) / 0.06));
      const m = Math.min(giris, cikis);

      adim.style.setProperty("--g", g.toFixed(3));
      adim.style.setProperty("--z", z.toFixed(4));
      adim.style.setProperty("--m", m.toFixed(3));
      adim.classList.toggle("sahne__adim--pasif", m < 0.5);
    });
  }

  function sifirla() {
    // Hareket azaltma: film bırakılır, sabit görseller alt alta okunur
    film?.sifirla();
    for (const adim of adimlar) {
      adim.style.removeProperty("--g");
      adim.style.removeProperty("--z");
      adim.style.removeProperty("--m");
      adim.classList.remove("sahne__adim--pasif");
    }
  }

  // Klavyeyle sahnedeki bir bağlantıya gelinirse, o karenin yazısı görünene kadar kaydır
  sahne.addEventListener("focusin", (e) => {
    if (!sahne.classList.contains("sahne--canli")) return;
    const adim = e.target.closest(".sahne__adim");
    if (!adim?.classList.contains("sahne__adim--pasif")) return; // görünen düğmeye tıklayınca sayfa kaymasın
    const i = adimlar.indexOf(adim);
    const hedefP = i === n - 1 ? 1 : (i + 0.5) * BOLUM;
    window.scrollTo({ top: window.BASE_SAHNE.konum(sahne, hedefP), behavior: "instant" });
  });

  // Header sahnenin üstündeyken şeffaf (koyu geçişli); sahne geçince normal zemine döner.
  // Yalnız JS varken: JS yokken header her zaman dolu, sahne header'ın altından başlar.
  if (ust) {
    document.documentElement.classList.add("ust-sahne");
    let bekliyor = false;
    const ustGuncelle = () => {
      bekliyor = false;
      const seffaf = sahne.getBoundingClientRect().bottom > ust.offsetHeight + 1;
      ust.classList.toggle("site-ust--seffaf", seffaf);
    };
    const iste = () => {
      if (!bekliyor) { bekliyor = true; requestAnimationFrame(ustGuncelle); }
    };
    window.addEventListener("scroll", iste, { passive: true });
    window.addEventListener("resize", iste);
    ustGuncelle();
  }

  window.BASE_SAHNE.izle(sahne, ciz, sifirla, { tamEkran: true });
})();
