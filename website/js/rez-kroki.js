// Rezervasyon: CRM'deki kat krokisinin aynısı (crm/src/modules/KatKrokisi.tsx).
// PODS kabinlerine, FOCUS masalarına ya da MEET odalarına tıklamak alan türünü seçer. Tarih ve saat seçilince
// /api/availability her alanda kaç yer boş olduğunu verir (kişisel bilgi yok); dolu alan soluklaşır.
// Kartlar (radyolar) yerinde kalır: dar ekranda ve klavyeyle seçim onlarla da yapılır.
// Formsuz sayfada (Rezervasyonum) plan yalnız yeri gösterir: window.BASE_KROKI.goster("oda4").

(() => {
  const kap = document.getElementById("rez-kroki");
  const form = document.getElementById("rezervasyon");
  if (!kap) return;
  const en = document.documentElement.lang === "en";
  const durum = document.getElementById("rez-kroki-durum");
  const el = form?.elements;
  const secili = (ad) => form.querySelector(`input[name="${ad}"]:checked`);

  const M = en
    ? {
        baslik: "BASE floor plan: choose a space",
        yerin: (ad) => `BASE floor plan. Your spot: ${ad}`,
        kabin: "PODS booths",
        masa: "FOCUS desks",
        oda2: "MEET rooms for 2",
        oda4: "MEET rooms for 4",
        oda8: "MEET rooms for 8",
        oda12: "MEET room for 12",
        bar: "REFRESH",
        bar2: "coffee bar",
        ofis: "Office and storage",
        giris: "Entrance",
        koridor: "Corridor",
        bos: (n, t) => `${n}/${t} free`,
        dolu: "full",
        ipucu: "Choose a date and time to see free places.",
        yukleniyor: "Checking free places…",
        hata: "Free places could not be loaded. You can still book.",
        secildi: (ad) => `${ad} selected.`,
        doluUyari: (ad) => `${ad}: no free place at this time. Try another time or space.`,
        odaUyari: (a, b) => `This room is for groups of ${a} to ${b}. Choose the number of people.`,
      }
    : {
        baslik: "BASE kat planı: alan seç",
        yerin: (ad) => `BASE kat planı. Yerin: ${ad}`,
        kabin: "PODS kabinleri",
        masa: "FOCUS masaları",
        oda2: "MEET odaları, 2 kişilik",
        oda4: "MEET odaları, 4 kişilik",
        oda8: "MEET odaları, 8 kişilik",
        oda12: "MEET odası, 12 kişilik",
        bar: "REFRESH",
        bar2: "kahve barı",
        ofis: "Ofis ve depo",
        giris: "Giriş",
        koridor: "Koridor",
        bos: (n, t) => `${n}/${t} boş`,
        dolu: "dolu",
        ipucu: "Tarih ve saat seçince boş yerler görünür.",
        yukleniyor: "Boş yerlere bakılıyor…",
        hata: "Boş yerler yüklenemedi. Yine de rezervasyon yapabilirsin.",
        secildi: (ad) => `${ad} seçildi.`,
        doluUyari: (ad) => `${ad}: bu saatte boş yer yok. Başka bir saat ya da alan seç.`,
        odaUyari: (a, b) => `Bu oda ${a}–${b} kişilik gruplar için. Kişi sayısını seç.`,
      };

  /** MEET odası boyutları: sunucu kişi sayısına yeten en küçük odayı verir (backend/lib/rezervasyon.js) */
  const ODA_ARALIGI = { oda2: [1, 2], oda4: [3, 4], oda8: [5, 8], oda12: [9, 12] };

  // ---- Çizim: koordinatlar CRM krokisiyle aynı (crm/src/modules/KatKrokisi.tsx), viewBox 1360x880 ----
  const ODA4 = { x: 80, y: 60, g: 150, h: 110 };
  const KORIDOR = 170;
  const SAG = { x: 1090, g: 190 };
  const ODA8 = { y: 225, h: 90 };
  const ODA12 = { y: 585, h: 110 };
  const OFIS = 695;
  const KABIN = { x: [80, 220], y: 361, g: 90, h: 62 };
  const MASA = { x: 472, g: 455, y: [280, 352, 424, 496, 568], kalinlik: 26, koltuk: 10 };
  const WC = { x: 80, g: 55 };
  const ODA2 = { x: 190, y: 745, g: 90, h: 95 };
  const BAR = { x: 870, y: 660, g: 150, h: 120 };
  const GIRIS = 680;

  const sandalye = (x, y, yon) => {
    const yatay = yon === "ust" || yon === "alt";
    return `<rect class="rk__sandalye" x="${x - (yatay ? 8 : 6)}" y="${y - (yatay ? 6 : 8)}" width="${yatay ? 16 : 12}" height="${yatay ? 12 : 16}" rx="4"/>`;
  };
  const tekrar = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const kapi = (d) => `<path class="rk__kapi" d="${d}"/>`;

  const masalar = MASA.y
    .map(
      (y) =>
        `<rect class="rk__masa" x="${MASA.x}" y="${y - MASA.kalinlik / 2}" width="${MASA.g}" height="${MASA.kalinlik}" rx="3"/>` +
        tekrar(MASA.koltuk * 2, (k) => {
          const alt = k >= MASA.koltuk;
          const cx = MASA.x + 22 + (k % MASA.koltuk) * ((MASA.g - 44) / (MASA.koltuk - 1));
          const cy = y + (alt ? 1 : -1) * (MASA.kalinlik / 2 + 10);
          return sandalye(cx, cy, alt ? "alt" : "ust");
        }),
    )
    .join("");

  const odalar4 = tekrar(8, (u) => {
    const x = ODA4.x + u * ODA4.g;
    const cx = x + ODA4.g / 2;
    return (
      `<rect class="rk__oda" x="${x + 3}" y="${ODA4.y + 3}" width="${ODA4.g - 6}" height="${ODA4.h - 6}"/>` +
      `<rect class="rk__masa" x="${cx - 24}" y="${ODA4.y + 46}" width="48" height="22" rx="2"/>` +
      sandalye(cx - 12, ODA4.y + 34, "ust") + sandalye(cx + 12, ODA4.y + 34, "ust") +
      sandalye(cx - 12, ODA4.y + 80, "alt") + sandalye(cx + 12, ODA4.y + 80, "alt")
    );
  });

  const odalar8 = tekrar(4, (u) => {
    const y = ODA8.y + u * ODA8.h;
    const cy = y + ODA8.h / 2;
    const cx = SAG.x + SAG.g / 2 + 10;
    return (
      `<rect class="rk__oda" x="${SAG.x + 3}" y="${y + 3}" width="${SAG.g - 6}" height="${ODA8.h - 6}"/>` +
      `<rect class="rk__masa" x="${cx - 48}" y="${cy - 12}" width="96" height="24" rx="2"/>` +
      tekrar(4, (i) => sandalye(cx - 36 + i * 24, cy - 22, "ust")) +
      tekrar(4, (i) => sandalye(cx - 36 + i * 24, cy + 22, "alt"))
    );
  });

  const oda12 =
    `<rect class="rk__oda" x="${SAG.x + 3}" y="${ODA12.y + 3}" width="${SAG.g - 6}" height="${ODA12.h - 6}"/>` +
    `<rect class="rk__masa" x="${SAG.x + 25}" y="${ODA12.y + 48}" width="150" height="24" rx="2"/>` +
    tekrar(6, (i) => sandalye(SAG.x + 40 + i * 24, ODA12.y + 38, "ust")) +
    tekrar(6, (i) => sandalye(SAG.x + 40 + i * 24, ODA12.y + 82, "alt"));

  const odalar2 = tekrar(4, (u) => {
    const x = ODA2.x + u * ODA2.g;
    const cx = x + ODA2.g / 2;
    const cy = ODA2.y + ODA2.h / 2 + 10;
    return (
      `<rect class="rk__oda" x="${x + 3}" y="${ODA2.y + 3}" width="${ODA2.g - 6}" height="${ODA2.h - 6}"/>` +
      `<rect class="rk__masa" x="${cx - 11}" y="${cy - 14}" width="22" height="28" rx="2"/>` +
      sandalye(cx - 22, cy, "sol") + sandalye(cx + 22, cy, "sag")
    );
  });

  // PODS: 4 + 4, aradaki geçide bakan karşılıklı iki sıra
  const kabinler = tekrar(8, (u) => {
    const sutun = Math.floor(u / 4);
    const x = KABIN.x[sutun];
    const y = KABIN.y + (u % 4) * KABIN.h;
    const solda = sutun === 0;
    return (
      `<rect class="rk__oda" x="${x + 2}" y="${y + 2}" width="${KABIN.g - 4}" height="${KABIN.h - 4}"/>` +
      `<rect class="rk__masa" x="${solda ? x + 6 : x + KABIN.g - 22}" y="${y + 12}" width="16" height="38" rx="2"/>` +
      sandalye(solda ? x + 34 : x + KABIN.g - 36, y + 31, solda ? "sol" : "sag")
    );
  });

  // Tıklanabilir bölge: içerik ve üstünde vurgu yüzeyi (seçilince boyanır)
  const bolge = (ad, alan, [x, y, g, h], ic) =>
    `<g class="rk__bolge" data-bolge="${ad}" data-alan="${alan}" role="button" tabindex="0">` +
    `<title></title>${ic}<rect class="rk__yuzey" x="${x}" y="${y}" width="${g}" height="${h}" rx="6"/></g>`;
  // Boş yer rozeti: duvarların üstünde ayrı katmanda, tıklamayı engellemez
  const rozet = (ad, [x, y]) =>
    `<g class="rk__rozet" data-rozet="${ad}" transform="translate(${x} ${y})" aria-hidden="true"><rect x="-62" y="-17" width="124" height="34" rx="17"/><text text-anchor="middle" dy="6"></text></g>`;

  kap.innerHTML = `
    <svg class="rk" viewBox="0 0 1360 880" role="group" aria-label="${M.baslik}">
      <defs>
        <pattern id="rk-parke" width="60" height="14" patternUnits="userSpaceOnUse">
          <rect width="60" height="14" class="rk__parke"/><path d="M0 13.5H60M30 0V14" class="rk__parke-cizgi"/>
        </pattern>
      </defs>
      <rect x="80" y="60" width="1200" height="780" fill="url(#rk-parke)"/>
      <path class="rk__pencere" d="${tekrar(8, (i) => `M${ODA4.x + i * ODA4.g + 45} 60h60`)}M1280 250v45M1280 430v45M1280 610v45M80 255v70M80 650v60M760 840h60"/>
      ${bolge("oda4", "oda", [80, 60, 1200, 110], odalar4)}
      ${bolge("kabin", "kabin", [80, KABIN.y, 230, 4 * KABIN.h], kabinler)}
      ${bolge("masa", "masa", [MASA.x - 12, 250, MASA.g + 24, 345], masalar)}
      ${bolge("oda8", "oda", [SAG.x, ODA8.y, SAG.g, 4 * ODA8.h], odalar8)}
      ${bolge("oda12", "oda", [SAG.x, ODA12.y, SAG.g, ODA12.h], oda12)}
      ${bolge("oda2", "oda", [ODA2.x, ODA2.y, 4 * ODA2.g, ODA2.h], odalar2)}
      <path class="rk__ic-duvar" d="M80 ${KORIDOR}H1280${tekrar(7, (i) => `M${ODA4.x + (i + 1) * ODA4.g} 60V${KORIDOR}`)}"/>
      <path class="rk__ic-duvar" d="${KABIN.x.map((x) => `M${x} ${KABIN.y}h${KABIN.g}v${4 * KABIN.h}h${-KABIN.g}Z${[1, 2, 3].map((i) => `M${x} ${KABIN.y + i * KABIN.h}h${KABIN.g}`).join("")}`).join("")}"/>
      <path class="rk__ic-duvar" d="M${SAG.x} ${ODA8.y}H1280M${SAG.x} ${ODA8.y}V840${tekrar(4, (i) => `M${SAG.x} ${ODA8.y + (i + 1) * ODA8.h}H1280`)}M${SAG.x} ${OFIS}H1280"/>
      <path class="rk__ic-duvar" d="M${WC.x} ${ODA2.y}H${ODA2.x + 4 * ODA2.g}V840${tekrar(4, (i) => `M${ODA2.x + i * ODA2.g} ${ODA2.y}V840`)}M${WC.x + WC.g} ${ODA2.y}V840"/>
      <g aria-hidden="true">
        ${tekrar(8, (u) => kapi(`M${ODA4.x + u * ODA4.g + ODA4.g - 36} ${KORIDOR}h24a24 24 0 0 1 -24 24`))}
        ${tekrar(4, (i) => kapi(`M${KABIN.x[0] + KABIN.g} ${KABIN.y + i * KABIN.h + 8}v20a20 20 0 0 0 20 -20`) + kapi(`M${KABIN.x[1]} ${KABIN.y + i * KABIN.h + 8}v20a20 20 0 0 1 -20 -20`))}
        ${[...[0, 1, 2, 3].map((u) => ODA8.y + u * ODA8.h + 8), ODA12.y + 8, OFIS + 10].map((y) => kapi(`M${SAG.x} ${y}v22a22 22 0 0 1 -22 -22`)).join("")}
        ${[...[0, 1, 2, 3].map((u) => ODA2.x + u * ODA2.g + 8), WC.x + 6, WC.x + WC.g + 6].map((x) => kapi(`M${x} ${ODA2.y}h20a20 20 0 0 0 -20 -20`)).join("")}
        <rect class="rk__wc" x="${WC.x}" y="${ODA2.y}" width="${2 * WC.g}" height="${ODA2.h}"/>
        <text class="rk__yazi" x="${WC.x + WC.g / 2}" y="${ODA2.y + 60}" text-anchor="middle">WC</text>
        <text class="rk__yazi" x="${WC.x + 1.5 * WC.g}" y="${ODA2.y + 60}" text-anchor="middle">WC</text>
        <rect class="rk__wc" x="${SAG.x}" y="${OFIS}" width="${SAG.g}" height="${840 - OFIS}"/>
        <text class="rk__yazi" x="${SAG.x + SAG.g / 2 + 12}" y="${OFIS + 78}" text-anchor="middle">${M.ofis}</text>
        <rect class="rk__bar-zemin" x="${BAR.x}" y="${BAR.y}" width="${BAR.g}" height="${BAR.h}" rx="4"/>
        <path class="rk__masa" d="M${BAR.x - 12} ${BAR.y - 12}H${BAR.x + BAR.g + 12}V${BAR.y + 14}H${BAR.x + 14}V${BAR.y + BAR.h + 12}H${BAR.x - 12}Z"/>
        ${tekrar(4, (i) => `<circle class="rk__sandalye" cx="${BAR.x - 32}" cy="${BAR.y + 18 + i * 32}" r="8"/>`)}
        <text class="rk__yazi rk__yazi--bar" x="${BAR.x + BAR.g / 2 + 8}" y="${BAR.y + 64}" text-anchor="middle">${M.bar}</text>
        <text class="rk__yazi rk__yazi--bar" x="${BAR.x + BAR.g / 2 + 8}" y="${BAR.y + 86}" text-anchor="middle">${M.bar2}</text>
        <path class="rk__kapi" d="M${GIRIS - 36} 840h28a28 28 0 0 0 -28 -28M${GIRIS + 36} 840h-28a28 28 0 0 1 28 -28"/>
        <text class="rk__yazi rk__yazi--dis" x="680" y="42" text-anchor="middle">${M.oda4}</text>
        <text class="rk__yazi rk__yazi--koridor" x="680" y="${KORIDOR + 34}" text-anchor="middle">${M.koridor}</text>
        <text class="rk__yazi rk__yazi--dis" x="52" y="${KABIN.y + 2 * KABIN.h}" text-anchor="middle" transform="rotate(-90 52 ${KABIN.y + 2 * KABIN.h})">${M.kabin}</text>
        <text class="rk__yazi rk__yazi--dis" x="1316" y="${ODA8.y + 2 * ODA8.h}" text-anchor="middle" transform="rotate(90 1316 ${ODA8.y + 2 * ODA8.h})">${M.oda8}</text>
        <text class="rk__yazi" x="${SAG.x + 25}" y="${ODA12.y + 22}">12</text>
        <text class="rk__yazi rk__yazi--dis" x="${ODA2.x + 2 * ODA2.g}" y="866" text-anchor="middle">${M.oda2}</text>
        <text class="rk__yazi rk__yazi--dis" x="${GIRIS}" y="866" text-anchor="middle">${M.giris}</text>
        <text class="rk__yazi" x="${MASA.x + MASA.g / 2}" y="246" text-anchor="middle">${M.masa}</text>
      </g>
      <rect class="rk__dis-duvar" x="80" y="60" width="1200" height="780"/>
      <path class="rk__giris" d="M${GIRIS - 34} 840H${GIRIS + 34}"/>
      ${rozet("oda4", [680, 115])}${rozet("kabin", [195, KABIN.y + 2 * KABIN.h])}${rozet("masa", [MASA.x + MASA.g / 2, 424])}${rozet("oda8", [SAG.x + SAG.g / 2, ODA8.y + 2 * ODA8.h])}${rozet("oda12", [SAG.x + SAG.g / 2, ODA12.y + ODA12.h / 2])}${rozet("oda2", [ODA2.x + 2 * ODA2.g, ODA2.y + ODA2.h / 2])}
    </svg>`;
  kap.hidden = false;

  const bolgeler = [...kap.querySelectorAll(".rk__bolge")];
  if (!form) {
    for (const r of kap.querySelectorAll(".rk__rozet")) r.remove();
    for (const b of bolgeler) {
      b.removeAttribute("role");
      b.removeAttribute("tabindex");
      b.querySelector("title").textContent = M[b.dataset.bolge];
    }
    const svg = kap.querySelector("svg");
    svg.classList.add("rk--salt");
    svg.setAttribute("role", "img");
    // Seçili alanın çerçevesi ve iğnesi duvarların üstünde durur
    svg.insertAdjacentHTML(
      "beforeend",
      '<rect class="rk__yerin" rx="8"/><g class="rk__igne"><path d="M0 0C-9-20-26-30-26-50a26 26 0 0 1 52 0C26-30 9-20 0 0Z"/><circle cy="-50" r="10"/></g>',
    );
    const cerceve = svg.querySelector(".rk__yerin");
    const igne = svg.querySelector(".rk__igne");
    window.BASE_KROKI = {
      goster(ad) {
        for (const b of bolgeler) b.toggleAttribute("data-secili", b.dataset.bolge === ad);
        const yuzey = kap.querySelector(`[data-bolge="${ad}"] .rk__yuzey`);
        const [x, y, g, h] = ["x", "y", "width", "height"].map((k) => Number(yuzey.getAttribute(k)));
        for (const [k, v] of Object.entries({ x, y, width: g, height: h })) cerceve.setAttribute(k, v);
        igne.setAttribute("transform", `translate(${x + g / 2} ${y + h / 2 + 10})`);
        svg.setAttribute("aria-label", M.yerin(M[ad]));
      },
    };
    return;
  }
  let musait = null; // { kabin: {bos, toplam}, ... } ya da null

  function durumYaz(metin) {
    durum.textContent = metin;
    durum.hidden = !metin;
  }

  const kisi = () => Number(el.kisi.value) || 0;
  // Formdaki alan + kişi sayısından krokide hangi bölge seçili görünür
  function seciliBolge() {
    const a = secili("alan")?.value;
    if (a === "oda") {
      const n = Math.max(1, kisi());
      return Object.keys(ODA_ARALIGI).find((ad) => n <= ODA_ARALIGI[ad][1]) ?? "oda12";
    }
    return a ?? null;
  }
  const yeterli = (ad) => {
    const m = musait?.[ad];
    if (!m) return true;
    const gerek = ad === "kabin" || ad === "masa" ? Math.max(1, kisi()) : 1;
    return m.bos >= gerek;
  };

  function ciz() {
    const sec = seciliBolge();
    for (const b of bolgeler) {
      const ad = b.dataset.bolge;
      const m = musait?.[ad];
      const etiket = m ? (m.bos === 0 ? M.dolu : M.bos(m.bos, m.toplam)) : "";
      const r = kap.querySelector(`[data-rozet="${ad}"]`);
      r.querySelector("text").textContent = etiket;
      r.style.display = etiket ? "" : "none";
      r.toggleAttribute("data-dolu", !yeterli(ad));
      b.toggleAttribute("data-secili", sec === ad);
      b.toggleAttribute("data-dolu", !yeterli(ad));
      b.setAttribute("aria-pressed", String(sec === ad));
      const ad2 = M[ad] + (etiket ? `, ${etiket}` : "");
      b.setAttribute("aria-label", ad2);
      b.querySelector("title").textContent = ad2;
    }
  }

  function bolgeSec(b) {
    const ad = b.dataset.bolge;
    const radyo = form.querySelector(`input[name="alan"][value="${b.dataset.alan}"]`);
    if (!radyo) return;
    // PODS kabini tek kişilik: kişi sayısı 1'e çekilir
    if (ad === "kabin") el.kisi.value = "1";
    radyo.checked = true;
    radyo.dispatchEvent(new Event("change", { bubbles: true }));
    if (!yeterli(ad)) durumYaz(M.doluUyari(M[ad]));
    else if (ODA_ARALIGI[ad] && seciliBolge() !== ad) durumYaz(M.odaUyari(...ODA_ARALIGI[ad]));
    else durumYaz(M.secildi(M[ad]));
    ciz();
  }

  for (const b of bolgeler) {
    b.addEventListener("click", () => bolgeSec(b));
    b.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        bolgeSec(b);
      }
    });
  }

  // ---- Boş yer sayıları ----
  let istekNo = 0;
  let zamanlayici = 0;
  function sorgu() {
    const tarih = el.tarih.value;
    if (!tarih) return null;
    const a = secili("alan")?.value;
    const saatli = (a && a !== "masa") || secili("dilim")?.value === "ozel";
    if (saatli) {
      if (!el.baslangic.value || !el.saat.value) return null;
      return `tarih=${tarih}&baslangic=${el.baslangic.value}&saat=${el.saat.value}`;
    }
    const d = secili("dilim")?.value;
    return d ? `tarih=${tarih}&dilim=${d}` : null;
  }

  async function yenile() {
    const q = sorgu();
    const no = ++istekNo;
    if (!q) {
      musait = null;
      ciz();
      durumYaz(M.ipucu);
      return;
    }
    durumYaz(M.yukleniyor);
    try {
      const y = await fetch(`/api/availability?${q}`, { headers: { accept: "application/json" } });
      if (!y.ok) throw new Error(String(y.status));
      const veri = await y.json();
      if (no !== istekNo) return;
      musait = veri.alanlar;
      durumYaz("");
    } catch {
      if (no !== istekNo) return;
      musait = null;
      durumYaz(M.hata);
    }
    ciz();
  }

  const zamanla = () => {
    clearTimeout(zamanlayici);
    zamanlayici = setTimeout(yenile, 250);
  };

  form.addEventListener("change", (e) => {
    if (["tarih", "dilim", "baslangic", "saat", "alan"].includes(e.target.name)) zamanla();
    else ciz();
  });
  ciz();
  durumYaz(M.ipucu);
})();
