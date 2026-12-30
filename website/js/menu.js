// Kafe menüsü: şeritten seçilen bölüm tek başına görünür, "Tümü" hepsini geri getirir.
// Seçim adreste durur (menu.html#kahveler): geri tuşu ve paylaşılan bağlantı çalışır. JS yoksa düğmeler bölüme kaydırır.
(() => {
  const serit = document.querySelector(".menu-serit");
  const liste = document.querySelector(".menu-cipler");
  const sayfa = document.getElementById("tumu");
  if (!serit || !liste || !sayfa) return;
  const cip = new Map([...liste.querySelectorAll(".menu-cip")].map((a) => [a.hash.slice(1), a]));
  const bolumler = [...sayfa.querySelectorAll(".menu-bolum")];
  const header = document.querySelector(".site-ust");
  const duyuru = document.createElement("p");
  duyuru.className = "gorsel-gizli";
  duyuru.setAttribute("role", "status");
  serit.append(duyuru);

  const headerBoyu = () => (header && ["sticky", "fixed"].includes(getComputedStyle(header).position) ? header.offsetHeight : 0);
  const olc = () => serit.style.setProperty("--menu-ust", `${headerBoyu()}px`);
  olc();
  window.addEventListener("resize", olc);

  const secili = () => (cip.has(location.hash.slice(1)) ? location.hash.slice(1) : "tumu");

  function uygula(kaydir) {
    const id = secili();
    for (const b of bolumler) b.hidden = id !== "tumu" && b.id !== id;
    sayfa.toggleAttribute("data-tek", id !== "tumu");
    for (const [k, a] of cip) k === id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    const a = cip.get(id);
    // Yalnız şerit kayar
    if (liste.scrollWidth > liste.clientWidth) liste.scrollTo({ left: a.offsetLeft - liste.offsetLeft - (liste.clientWidth - a.offsetWidth) / 2 });
    if (!kaydir) return;
    duyuru.textContent = a.textContent;
    // Liste şeridin hemen altından başlar; yukarıdaysak sayfa yerinde kalır
    const bas = sayfa.getBoundingClientRect().top + window.scrollY - headerBoyu() - serit.offsetHeight;
    if (window.scrollY > bas) window.scrollTo({ top: bas, behavior: "instant" });
  }

  // Şerit ve ürünlerdeki "Sütünü seç" bağlantıları
  document.getElementById("icerik").addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || !cip.has(a.hash.slice(1)) || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (a.hash.slice(1) !== secili()) history.pushState(null, "", a.hash);
    uygula(true);
    // Basılan bağlantı gizlendiyse odak seçilen düğmeye geçer
    if (!liste.contains(a)) cip.get(a.hash.slice(1)).focus({ preventScroll: true });
  });
  window.addEventListener("popstate", () => uygula(true));
  uygula(false);
})();
