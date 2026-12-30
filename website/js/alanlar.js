// Alanlar sayfası: kategori filtresi ve ayrıntı penceresi (fotoğraf + 3D maket).
// Kartlar HTML'de hazır gelir (tools/alanlar.py); bu betik yalnız davranış ekler.

(() => {
  const veri = window.BASE_ALANLAR || [];
  const dil = document.documentElement.lang === "en" ? "en" : "tr";
  const filtre = document.querySelector(".filtre");
  const durum = document.getElementById("filtre-durum");
  const kartlar = [...document.querySelectorAll(".alan-kart")];
  const dialog = document.getElementById("alan-dialog");
  if (!filtre || !kartlar.length) return;

  // Filtre
  const dugmeler = [...filtre.querySelectorAll(".filtre__dugme")];
  filtre.hidden = false;

  function filtrele(kategori) {
    let gorunen = 0;
    for (const kart of kartlar) {
      const goster = kategori === "TUMU" || kart.dataset.kategori === kategori;
      kart.closest("li").hidden = !goster;
      if (goster) gorunen += 1;
    }
    for (const d of dugmeler) {
      d.setAttribute("aria-pressed", String(d.dataset.filtre === kategori));
    }
    durum.textContent = durum.dataset.sablon.replace("{n}", gorunen);
  }

  for (const d of dugmeler) {
    d.addEventListener("click", () => filtrele(d.dataset.filtre));
  }

  // Ayrıntı penceresi
  if (!dialog || typeof dialog.showModal !== "function") return;

  const alan = (ad) => dialog.querySelector(`[data-alan="${ad}"]`);
  const gorsel = dialog.querySelector(".alan-dialog__gorsel");
  let tetikleyici = null;

  // 3D maket (js/alan3d.js, Three.js): yalnız pencere açılınca yüklenir. Maketi olmayan alanda,
  // WebGL yoksa ya da yükleme başarısızsa fotoğraf kalır.
  const kap3d = dialog.querySelector("[data-3d]");
  const arac = dialog.querySelector("[data-3d-arac]");
  const hareketAz = window.matchMedia("(prefers-reduced-motion: reduce)");
  let sahne3d = null;
  let modul = null;
  let acilis = 0;

  const bas = (secici, deger) => arac.querySelector(secici).setAttribute("aria-pressed", String(deger));

  function gorunum(tur) {
    const ucBoyut = tur === "3d";
    kap3d.hidden = !ucBoyut;
    gorsel.hidden = ucBoyut;
    bas('[data-gorunum="3d"]', ucBoyut);
    bas('[data-gorunum="foto"]', !ucBoyut);
    for (const d of arac.querySelectorAll("[data-dondur], [data-durdur]")) d.disabled = !ucBoyut;
  }

  function dondur(acik) {
    sahne3d?.dondur(acik);
    bas("[data-dondur]", acik);
    bas("[data-durdur]", !acik);
  }

  function kapat3d() {
    sahne3d?.kapat();
    sahne3d = null;
    kap3d.hidden = true;
    gorsel.hidden = false;
    arac.hidden = true;
  }

  async function ac3d(kayit) {
    if (!kap3d || !arac) return;
    const no = ++acilis;
    try {
      modul ??= await import("./alan3d.js");
    } catch {
      return; // kütüphane yüklenemedi: fotoğraf kalır
    }
    if (no !== acilis || !dialog.open || !modul.MODEL_VAR.has(kayit.id) || !modul.webglVar()) return;
    kap3d.setAttribute("role", "img");
    kap3d.setAttribute("aria-label", (dil === "en" ? "3D model: " : "3D maket: ") + kayit.ad[dil]);
    gorunum("3d");
    arac.hidden = false;
    const donsun = !hareketAz.matches;
    sahne3d = modul.sahneKur(kap3d, kayit.id, { donsun });
    dondur(donsun);
  }

  if (arac) {
    arac.querySelector('[data-gorunum="3d"]').addEventListener("click", () => gorunum("3d"));
    arac.querySelector('[data-gorunum="foto"]').addEventListener("click", () => gorunum("foto"));
    arac.querySelector("[data-dondur]").addEventListener("click", () => dondur(true));
    arac.querySelector("[data-durdur]").addEventListener("click", () => dondur(false));
  }

  function ac(dugme) {
    const kayit = veri.find((a) => a.id === dugme.dataset.id);
    const kart = dugme.closest(".alan-kart");
    if (!kayit || !kart) return;
    const kartGorsel = kart.querySelector("img");
    gorsel.src = kartGorsel.currentSrc || kartGorsel.src;
    gorsel.alt = kartGorsel.alt;
    alan("kategori").textContent = kart.querySelector(".alan-kart__kategori").textContent;
    alan("ad").textContent = kayit.ad[dil];
    alan("aciklama").textContent = kayit.aciklama[dil];
    const fiyat = kart.querySelector(".alan-kart__fiyat")?.textContent ?? "";
    alan("fiyat").textContent = fiyat;
    alan("fiyat").hidden = !fiyat;
    tetikleyici = dugme;
    kapat3d();
    dialog.showModal();
    ac3d(kayit);
  }

  for (const kart of kartlar) {
    const dugme = kart.querySelector(".alan-kart__ac");
    if (!dugme) continue;
    dugme.hidden = false;
    dugme.addEventListener("click", () => ac(dugme));
  }

  dialog.querySelector("[data-kapat]").addEventListener("click", () => dialog.close());

  // Pencere dışındaki (arka plan) tıklama kapatır
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  // Escape dahil her kapanışta odak tetikleyiciye döner
  dialog.addEventListener("close", () => {
    acilis++;
    if (kap3d && arac) kapat3d();
    if (tetikleyici) tetikleyici.focus();
  });
})();
