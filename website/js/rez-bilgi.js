// Rezervasyon: alan kartlarının sağ üstündeki bilgi düğmesi. Alanın 3D maketini (js/alan3d.js)
// ve örnek fotoğraflarını gösteren pencere açar; "Bu alanı seç" ilgili radyoyu işaretler.

(() => {
  const dialog = document.getElementById("rez-bilgi");
  if (!dialog || typeof dialog.showModal !== "function") return;
  const en = document.documentElement.lang === "en";
  const dil = en ? "en" : "tr";
  const kok = en ? "../" : "";
  const veri = window.BASE_ALANLAR || [];
  const kayit = (id) => veri.find((a) => a.id === id);

  const DRON = {
    ic: {
      src: "assets/images/dron/ic-genis.webp",
      tr: "BASE'in iç mekânı girişten: ortada keçe paravanlı uzun çalışma masaları, solda sessiz kabinler, sağda kahve barı, arkada cam toplantı odaları",
      en: "Inside BASE from the entrance: long desks with felt privacy screens in the middle, quiet booths on the left, the coffee bar on the right, glass meeting rooms at the back",
    },
    masa: {
      src: "assets/images/dron/masa-genis.webp",
      tr: "Gün batımı ışığında keçe paravanlı çalışma masası: açık laptop, defter, köpüklü kahve ve masa lambası; arkada cam toplantı odaları",
      en: "A desk with felt privacy screens at sunset: an open laptop, a notebook, a latte and a desk lamp, with glass meeting rooms behind",
    },
  };
  const alanGorseli = (id) => {
    const k = kayit(id);
    return k ? { src: k.gorsel, alt: k.alt[dil] } : null;
  };
  const dron = (ad) => ({ src: DRON[ad].src, alt: DRON[ad][dil] });

  // Rezervasyondaki alan türü -> metni veren alan kaydı, maket(ler) ve örnek görseller
  const ALANLAR = {
    kabin: { veri: "g01", modeller: ["g01"], gorseller: () => [alanGorseli("g01"), dron("masa")] },
    // Her oda boyutunun kendi maketi ve kendi fotoğrafı var; ilk açılan 4 kişilik oda
    oda: {
      veri: "g05",
      modeller: ["g05", "g04", "g06"],
      aciklama: {
        tr: "Ekibinin sesini diğer alanlardan ayıran, kapalı ve camlı odalar. 2, 4, 8 ve 12 kişilik seçenekler var; kişi sayına yeten en küçük oda verilir, saatle ayrılır.",
        en: "Closed glass rooms that keep your team's voices apart from the other areas. There are rooms for 2, 4, 8 and 12; you get the smallest one that fits your group, booked by the hour.",
      },
      gorseller: () => ["g04", "g05", "g06"].map((id) => ({ ...alanGorseli(id), model: id })),
    },
    masa: { veri: "g02", modeller: ["g02"], gorseller: () => [alanGorseli("g02"), dron("ic"), alanGorseli("g07")] },
  };

  const q = (s) => dialog.querySelector(s);
  const gorsel = q(".alan-dialog__gorsel");
  const kap3d = q("[data-3d]");
  const arac = q("[data-3d-arac]");
  const odaBoyu = q("[data-oda-boyu]");
  const kucukler = q("[data-kucukler]");
  const hareketAz = window.matchMedia("(prefers-reduced-motion: reduce)");
  const bas = (el, deger) => el.setAttribute("aria-pressed", String(deger));

  let secili = null; // "kabin" | "oda" | "masa"
  let tetikleyici = null;
  let modul = null;
  let sahne3d = null;
  let gorseller = []; // açık pencerenin örnek görselleri
  let donuyor = !hareketAz.matches;
  let acilis = 0;

  function gorunum(tur) {
    const ucBoyut = tur === "3d";
    kap3d.hidden = !ucBoyut;
    gorsel.hidden = ucBoyut;
    bas(q('[data-gorunum="3d"]'), ucBoyut);
    bas(q('[data-gorunum="foto"]'), !ucBoyut);
    for (const d of arac.querySelectorAll("[data-dondur], [data-durdur]")) d.disabled = !ucBoyut;
  }

  function dondur(acik) {
    donuyor = acik;
    sahne3d?.dondur(acik);
    bas(q("[data-dondur]"), acik);
    bas(q("[data-durdur]"), !acik);
  }

  function maketKur(id) {
    sahne3d?.kapat();
    sahne3d = modul.sahneKur(kap3d, id, { donsun: donuyor });
    const k = kayit(id);
    kap3d.setAttribute("role", "img");
    kap3d.setAttribute("aria-label", (en ? "3D model: " : "3D maket: ") + (k ? k.ad[dil] : ""));
    for (const d of odaBoyu.querySelectorAll("[data-model]")) bas(d, d.dataset.model === id);
  }

  /** Oda boyutu: maket, fotoğraf ve düğmeler birlikte değişir */
  function boyutSec(id) {
    const g = gorseller.find((x) => x.model === id);
    if (g) fotoGoster(g);
    if (sahne3d) maketKur(id);
  }

  function fotoGoster(g) {
    gorsel.src = kok + g.src;
    gorsel.alt = g.alt;
    for (const d of kucukler.querySelectorAll("button")) bas(d, d.dataset.src === g.src);
  }

  function kucukleriKur(liste) {
    kucukler.replaceChildren(
      ...liste.map((g, i) => {
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button";
        b.className = "rez-bilgi__kucuk";
        b.dataset.src = g.src;
        b.setAttribute("aria-label", `${en ? "Show photo" : "Fotoğrafı göster"} ${i + 1}: ${g.alt}`);
        const img = document.createElement("img");
        img.src = kok + g.src;
        img.alt = "";
        img.width = 160;
        img.height = 120;
        img.loading = "lazy";
        img.decoding = "async";
        b.append(img);
        b.addEventListener("click", () => {
          if (g.model) boyutSec(g.model);
          else fotoGoster(g);
          gorunum("foto");
        });
        li.append(b);
        return li;
      }),
    );
  }

  function kapat3d() {
    sahne3d?.kapat();
    sahne3d = null;
    kap3d.hidden = true;
    gorsel.hidden = false;
    arac.hidden = true;
  }

  async function ac3d(alan) {
    const no = ++acilis;
    try {
      modul ??= await import("./alan3d.js");
    } catch {
      return; // kütüphane yüklenemedi: fotoğraflar kalır
    }
    if (no !== acilis || !dialog.open || !modul.webglVar()) return;
    odaBoyu.hidden = alan.modeller.length < 2;
    arac.hidden = false;
    gorunum("3d");
    maketKur(alan.modeller[0]);
    dondur(donuyor);
  }

  function ac(dugme) {
    secili = dugme.dataset.bilgi;
    const alan = ALANLAR[secili];
    const k = kayit(alan.veri);
    if (!k) return;
    tetikleyici = dugme;
    q('[data-alan="ad"]').textContent = dugme.closest(".secenek-sar").querySelector("strong").textContent.trim();
    q('[data-alan="aciklama"]').textContent = (alan.aciklama ?? k.aciklama)[dil];
    gorseller = alan.gorseller().filter(Boolean);
    kucukleriKur(gorseller);
    kapat3d();
    const ilk = gorseller.find((g) => g.model === alan.modeller[0]) ?? gorseller[0];
    if (ilk) fotoGoster(ilk);
    dialog.showModal();
    ac3d(alan);
  }

  for (const d of document.querySelectorAll(".secenek__bilgi")) {
    d.hidden = false;
    d.addEventListener("click", () => ac(d));
  }

  q('[data-gorunum="3d"]').addEventListener("click", () => gorunum("3d"));
  q('[data-gorunum="foto"]').addEventListener("click", () => gorunum("foto"));
  q("[data-dondur]").addEventListener("click", () => dondur(true));
  q("[data-durdur]").addEventListener("click", () => dondur(false));
  for (const d of odaBoyu.querySelectorAll("[data-model]")) d.addEventListener("click", () => boyutSec(d.dataset.model));

  // "Bu alanı seç": radyoyu işaretler, formun alan değişikliği akışını tetikler
  q("[data-sec]").addEventListener("click", () => {
    const radyo = document.querySelector(`input[name="alan"][value="${secili}"]`);
    tetikleyici = radyo;
    dialog.close();
    if (radyo) {
      radyo.checked = true;
      radyo.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });

  q("[data-kapat]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    acilis++;
    kapat3d();
    tetikleyici?.focus();
  });
})();
