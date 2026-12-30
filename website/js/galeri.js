// Galeri: görseli <dialog> içinde büyütür; önceki/sonraki, ok tuşları, Escape ve odak dönüşü.
// Öğeler HTML'de hazır gelir (tools/alanlar.py); otomatik dönen carousel yok.

(() => {
  const ogeler = [...document.querySelectorAll(".galeri__oge")];
  const dialog = document.getElementById("galeri-dialog");
  if (!ogeler.length || !dialog || typeof dialog.showModal !== "function") return;

  const gorsel = dialog.querySelector(".galeri-dialog__gorsel");
  const baslik = dialog.querySelector(".galeri-dialog__baslik");
  const sayac = dialog.querySelector(".galeri-dialog__sayac");
  let sira = 0;
  let tetikleyici = null;

  function goster(i) {
    sira = (i + ogeler.length) % ogeler.length;
    const oge = ogeler[sira];
    const kaynak = oge.querySelector("img");
    gorsel.src = kaynak.currentSrc || kaynak.src;
    gorsel.alt = kaynak.alt;
    baslik.textContent = oge.dataset.ad;
    sayac.textContent = sayac.dataset.sablon
      .replace("{i}", sira + 1)
      .replace("{n}", ogeler.length);
  }

  ogeler.forEach((oge, i) => {
    oge.addEventListener("click", () => {
      tetikleyici = oge;
      goster(i);
      dialog.showModal();
    });
  });

  dialog.querySelectorAll("[data-yon]").forEach((d) => {
    d.addEventListener("click", () => goster(sira + Number(d.dataset.yon)));
  });

  dialog.querySelector("[data-kapat]").addEventListener("click", () => dialog.close());

  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goster(sira + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goster(sira - 1);
    }
  });

  // Arka plana tıklama kapatır
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  // Escape dahil her kapanışta odak, pencereyi açan görsele döner
  dialog.addEventListener("close", () => {
    if (tetikleyici) tetikleyici.focus();
  });
})();
