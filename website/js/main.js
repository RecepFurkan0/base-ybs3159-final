// BASE ortak davranışlar: mobil menü (< 981 px).
// JS yoksa menü header içinde sarılı görünür; bu betik düğmeyi açar ve paneli gizler.

(() => {
  const dugme = document.getElementById("menu-dugme");
  const panel = document.getElementById("ana-menu");
  if (!dugme || !panel) return;

  const genis = window.matchMedia("(min-width: 1181px)");

  document.documentElement.classList.add("menu-hazir");
  dugme.hidden = false;

  const acikMi = () => dugme.getAttribute("aria-expanded") === "true";

  function ayarla(ac, odakDugmeye = false) {
    dugme.setAttribute("aria-expanded", String(ac));
    panel.toggleAttribute("data-acik", ac);
    if (!ac && odakDugmeye) dugme.focus();
  }

  dugme.addEventListener("click", () => ayarla(!acikMi()));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && acikMi()) {
      ayarla(false, true);
    }
  });

  // Menü ve düğme dışına tıklama kapatır
  document.addEventListener("click", (e) => {
    if (!acikMi()) return;
    if (panel.contains(e.target) || dugme.contains(e.target)) return;
    ayarla(false);
  });

  // Odak panelden dışarı çıkarsa (Tab ile) kapat
  panel.addEventListener("focusout", (e) => {
    if (!acikMi() || genis.matches) return;
    const yeni = e.relatedTarget;
    if (yeni && !panel.contains(yeni) && yeni !== dugme) ayarla(false);
  });

  // Geniş ekrana geçişte durumu sıfırla
  genis.addEventListener("change", () => ayarla(false));
})();

// KVKK metni: bağlantıya basınca metin sayfanın üstünde pencerede açılır; yazılan form yerinde kalır.
// JS yoksa ya da bağlantı yeni sekmede istenirse (Ctrl, orta tuş) metnin kendi sayfası açılır.
(() => {
  const SAYFA = /\/(kvkk|privacy)\.html$/;
  if (SAYFA.test(location.pathname)) return;
  const EN = document.documentElement.lang === "en";
  let pencere, metin, hazir;

  function kur() {
    pencere = document.createElement("dialog");
    pencere.className = "kvkk-dialog";
    pencere.setAttribute("aria-labelledby", "kvkk-dialog-baslik");
    pencere.innerHTML = `<div class="kvkk-dialog__ust"><h2 id="kvkk-dialog-baslik">${EN ? "Privacy notice" : "KVKK aydınlatma metni"}</h2><button type="button" class="kvkk-dialog__kapat">${EN ? "Close" : "Kapat"}</button></div><div class="kvkk-dialog__metin" tabindex="0" role="region" aria-labelledby="kvkk-dialog-baslik"></div>`;
    metin = pencere.querySelector(".kvkk-dialog__metin");
    pencere.querySelector("button").addEventListener("click", () => pencere.close());
    pencere.addEventListener("click", (e) => {
      if (e.target === pencere) pencere.close(); // dışına basınca
      const a = e.target.closest("a");
      // Zaten açık olan sayfaya giden bağlantı formu silmesin
      if (a && a.origin === location.origin && a.pathname === location.pathname) {
        e.preventDefault();
        pencere.close();
      }
    });
    document.body.append(pencere);
  }

  async function doldur(adres) {
    if (hazir) return;
    metin.textContent = EN ? "Loading…" : "Yükleniyor…";
    try {
      const y = await fetch(adres);
      if (!y.ok) throw new Error(String(y.status));
      const kaynak = new DOMParser().parseFromString(await y.text(), "text/html").querySelector(".yasal-metin");
      for (const h of kaynak.querySelectorAll("h2")) {
        const h3 = document.createElement("h3");
        h3.append(...h.childNodes);
        h.replaceWith(h3);
      }
      metin.replaceChildren(...kaynak.childNodes);
      hazir = true;
    } catch {
      const a = document.createElement("a");
      a.href = adres;
      a.target = "_blank"; // yalnız metin yüklenemezse: yazılan form silinmesin
      a.rel = "noopener";
      a.textContent = EN ? "Open the notice in a new tab" : "Metni yeni sekmede aç";
      metin.replaceChildren(EN ? "The notice could not be loaded. " : "Metin yüklenemedi. ", a);
    }
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || a.origin !== location.origin || !SAYFA.test(a.pathname) || pencere?.contains(a)) return;
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!pencere) kur();
    pencere.showModal();
    metin.scrollTop = 0;
    void doldur(a.href);
  });
})();
