// BASE Asistan: her sayfada sağ alttaki düğme, asistan.html'de sayfanın kendisi. Masaüstü uygulaması da asistan.html'i açar.
// Sorular /api/assistant'a gider. Asistan kayıt yapmaz: müşteri kartı seçip formu onaylayınca istek /api/reservations'a
// gider; ad, e-posta ve telefon yapay zekaya gönderilmez. Yazışma yalnız sayfa açıkken bellekte durur.

(() => {
  const { satirlar, detayYaz } = window.BASE_REZ;
  const en = document.documentElement.lang === "en";
  const M = en
    ? {
        ad: "BASE Assistant",
        ac: "Ask BASE Assistant",
        kapat: "Close",
        selam: "Hi! Ask me about the spaces, prices or rules. Tell me how many people you are and when you are coming, and I will find you a free spot.",
        ornekler: ["A quiet desk tomorrow at 2 pm, just me", "A room for 4 tomorrow evening", "How much is the student membership?"],
        yaz: "Your message",
        gonder: "Send",
        bekle: "Writing…",
        not: "For ages 18 and over. Google Gemini processes your messages; do not write personal details here. ",
        kvkk: "Privacy notice",
        kvkkSayfa: "privacy.html",
        sec: "Book this",
        toplam: (tl) => `${tl.toLocaleString("en-GB")} TL in total, paid at BASE`,
        iletisim: "Write to us",
        iletisimSayfa: "contact.html",
        rezSayfa: "reservation.html",
        rezervasyon: "Reservation page",
        formBaslik: "Confirm your booking",
        adin: "Your name",
        email: "Email",
        telefon: "Phone",
        tip: "Who are you?",
        tipler: { "öğrenci": "Student", freelancer: "Freelancer", topluluk: "Club", ekip: "Team" },
        tipSec: "Choose",
        onay: "I have read the privacy notice.",
        ayir: "Confirm booking",
        vazgec: "Cancel",
        hata: { ad: "Enter your name.", email: "Enter a valid email.", telefon: "Enter at least 10 digits.", tip: "Choose one.", kvkk: "Tick the box to continue." },
        oldu: "Your spot is booked. Show this code at the bar:",
        rezum: "See my booking",
        rezumSayfa: "my-booking.html",
        dolu: "Someone just took this spot. Ask me again and I will look for another.",
        gecti: "This time has passed. Ask me for a later one.",
        kayitOlmadi: "The booking could not be made. Try again in a moment.",
        kapali: "The assistant is off right now. You can book on the reservation page or write to us.",
        mesgul: "I cannot answer right now. Try again in a moment, or use these pages.",
        "cok-deneme": "That was a lot of messages in a short time. Try again in 10 minutes.",
      }
    : {
        ad: "BASE Asistan",
        ac: "BASE Asistan'a sor",
        kapat: "Kapat",
        selam: "Merhaba! Alanları, fiyatları ve kuralları sorabilirsin. Kaç kişi olduğunuzu ve ne zaman geleceğinizi yaz, sana boş yer bulayım.",
        ornekler: ["Yarın 14.00'te tek başıma sessiz bir masa", "Yarın akşam 4 kişilik oda", "Öğrenci üyeliği ne kadar?"],
        yaz: "Mesajın",
        gonder: "Gönder",
        bekle: "Yazıyor…",
        not: "18 yaş ve üzeri içindir. Mesajlarını Google Gemini işler; buraya kişisel bilgi yazma. ",
        kvkk: "KVKK metni",
        kvkkSayfa: "kvkk.html",
        sec: "Bunu ayır",
        toplam: (tl) => `Toplam ${tl.toLocaleString("tr-TR")} TL, BASE'te ödenir`,
        iletisim: "Bize yaz",
        iletisimSayfa: "iletisim.html",
        rezSayfa: "rezervasyon.html",
        rezervasyon: "Rezervasyon sayfası",
        formBaslik: "Rezervasyonunu onayla",
        adin: "Adın",
        email: "E-posta",
        telefon: "Telefon",
        tip: "Sana uyan",
        tipler: { "öğrenci": "Öğrenci", freelancer: "Freelancer", topluluk: "Topluluk", ekip: "Ekip" },
        tipSec: "Seç",
        onay: "KVKK aydınlatma metnini okudum.",
        ayir: "Rezervasyonu onayla",
        vazgec: "Vazgeç",
        hata: { ad: "Adını yaz.", email: "Geçerli bir e-posta yaz.", telefon: "En az 10 hane yaz.", tip: "Birini seç.", kvkk: "Devam etmek için kutuyu işaretle." },
        oldu: "Yerini ayırdım. Geldiğinde barda bu kodu söyle:",
        rezum: "Rezervasyonuma bak",
        rezumSayfa: "rezervasyonum.html",
        dolu: "Bu yeri az önce biri aldı. Yeniden sorarsan başka yer bakarım.",
        gecti: "Bu saat geçti. Daha ileri bir saat sor.",
        kayitOlmadi: "Rezervasyon yapılamadı. Biraz sonra yeniden dene.",
        kapali: "Asistan şu an kapalı. Rezervasyon sayfasından yer ayırtabilir ya da bize yazabilirsin.",
        mesgul: "Şu an cevap veremiyorum. Biraz sonra yeniden dene ya da şu sayfaları kullan.",
        "cok-deneme": "Kısa sürede çok mesaj geldi. 10 dakika sonra yeniden dene.",
      };

  /** Öğe kurar. Metin her zaman textContent ile yazılır; asistanın yanıtı HTML sayılmaz. */
  function o(etiket, ozellik = {}, ...cocuk) {
    const e = document.createElement(etiket);
    for (const [k, v] of Object.entries(ozellik)) {
      if (k === "metin") e.textContent = v;
      else if (k in e && k !== "list") e[k] = v;
      else e.setAttribute(k, v);
    }
    e.append(...cocuk);
    return e;
  }
  const baglanti = (metin, href) => o("a", { className: "asistan__baglanti", metin, href });

  const akis = o("div", { className: "asistan__akis", role: "log", "aria-live": "polite", tabIndex: 0, "aria-label": M.ad });
  const giris = o("textarea", { id: "asistan-mesaj", rows: 1, maxLength: 500, placeholder: M.yaz });
  const gonder = o("button", { type: "submit", className: "dugme dugme--ana", metin: M.gonder });
  const form = o("form", { className: "asistan__form" }, o("label", { className: "gorsel-gizli", htmlFor: "asistan-mesaj", metin: M.yaz }), giris, gonder);
  const not = o("p", { className: "asistan__not", metin: M.not }, baglanti(M.kvkk, M.kvkkSayfa));
  const ornekler = o(
    "div",
    { className: "asistan__ornekler" },
    ...M.ornekler.map((metin) => {
      const d = o("button", { type: "button", className: "asistan__ornek", metin });
      d.addEventListener("click", () => sor(metin));
      return d;
    }),
  );

  const mesajlar = []; // {kim, metin}: yalnız sayfa açıkken
  let bekliyor = false;

  // Uzun yanıtta baş kısım görünsün: öğenin üstüne kaydırılır
  const goster = (oge) => (akis.scrollTop += oge.getBoundingClientRect().top - akis.getBoundingClientRect().top - 12);
  function ekle(oge) {
    akis.append(oge);
    goster(oge);
    return oge;
  }
  const balon = (kim, metin) => ekle(o("p", { className: `asistan__balon asistan__balon--${kim}`, metin }));

  function kart(s) {
    const dl = o("dl", { className: "asistan__detay" });
    detayYaz(dl, satirlar({ alan: s.yer, baslangic: s.bas, bitis: s.bit, kisi: s.kisi }));
    const sec = o("button", { type: "button", className: "dugme dugme--ikincil", metin: M.sec });
    const k = o("article", { className: "asistan__kart" }, ...(s.neden ? [o("p", { className: "asistan__neden", metin: s.neden })] : []), dl, o("p", { className: "asistan__fiyat", metin: M.toplam(s.fiyat) }), sec);
    sec.addEventListener("click", () => onayFormu(s, sec));
    return k;
  }

  function onayFormu(s, acan) {
    akis.querySelector(".asistan__onay")?.remove();
    const no = Date.now();
    const alanlar = {};
    const satir = (ad, etiket, girdi) => {
      const kimlik = `asistan-${ad}-${no}`;
      const hata = o("p", { className: "form__hata", id: `${kimlik}-hata`, hidden: true });
      girdi.id = kimlik;
      girdi.name = ad;
      girdi.setAttribute("aria-describedby", hata.id);
      alanlar[ad] = { girdi, hata };
      return ad === "kvkk"
        ? o("div", { className: "asistan__kutu" }, girdi, o("label", { htmlFor: kimlik, metin: `${etiket} ` }, baglanti(M.kvkk, M.kvkkSayfa)), hata)
        : o("div", { className: "form__alan" }, o("label", { htmlFor: kimlik, metin: etiket }), girdi, hata);
    };
    const tip = o("select", {}, o("option", { value: "", metin: M.tipSec }), ...Object.entries(M.tipler).map(([value, metin]) => o("option", { value, metin })));
    const dl = o("dl", { className: "asistan__detay" });
    detayYaz(dl, satirlar({ alan: s.yer, baslangic: s.bas, bitis: s.bit, kisi: s.kisi }));
    const durum = o("p", { className: "form__hata", role: "alert", hidden: true });
    const onayla = o("button", { type: "submit", className: "dugme dugme--ana", metin: M.ayir });
    const vazgec = o("button", { type: "button", className: "dugme dugme--ikincil", metin: M.vazgec });
    const f = o(
      "form",
      { className: "asistan__onay form", noValidate: true },
      o("h3", { metin: M.formBaslik }),
      dl,
      o("p", { className: "asistan__fiyat", metin: M.toplam(s.fiyat) }),
      satir("ad", M.adin, o("input", { type: "text", autocomplete: "name", maxLength: 80 })),
      satir("email", M.email, o("input", { type: "email", autocomplete: "email", maxLength: 120 })),
      satir("telefon", M.telefon, o("input", { type: "tel", autocomplete: "tel", maxLength: 25 })),
      satir("tip", M.tip, tip),
      satir("kvkk", M.onay, o("input", { type: "checkbox" })),
      durum,
      o("div", { className: "asistan__eylem" }, onayla, vazgec),
    );
    const deger = (ad) => alanlar[ad].girdi.value.trim();
    const gecerli = {
      ad: () => !!deger("ad"),
      email: () => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(deger("email")),
      telefon: () => /^[+\d\s().-]+$/.test(deger("telefon")) && deger("telefon").replace(/\D/g, "").length >= 10,
      tip: () => !!deger("tip"),
      kvkk: () => alanlar.kvkk.girdi.checked,
    };
    function hatalar(adlar) {
      for (const [ad, { girdi, hata }] of Object.entries(alanlar)) {
        const var_ = adlar.includes(ad);
        hata.textContent = var_ ? M.hata[ad] : "";
        hata.hidden = !var_;
        if (var_) girdi.setAttribute("aria-invalid", "true");
        else girdi.removeAttribute("aria-invalid");
      }
      alanlar[adlar[0]]?.girdi.focus();
    }
    const durumYaz = (metin) => {
      durum.textContent = metin;
      durum.hidden = !metin;
    };
    vazgec.addEventListener("click", () => {
      f.remove();
      acan.focus();
    });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      durumYaz("");
      const yanlis = Object.keys(gecerli).filter((ad) => !gecerli[ad]());
      hatalar(yanlis);
      if (yanlis.length || onayla.disabled) return;
      onayla.disabled = true;
      try {
        const y = await fetch("/api/reservations", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            alan: s.alan, tarih: s.tarih, kisi: s.kisi, baslangic: s.baslangic, saat: s.saat, dilim: s.dilim,
            ad: deger("ad"), email: deger("email"), telefon: deger("telefon"), tip: deger("tip"), kvkk: true,
          }),
        });
        const r = await y.json();
        if (y.ok) {
          f.remove();
          for (const d of akis.querySelectorAll(".asistan__kart button")) d.remove();
          const sonuc = ekle(
            o("div", { className: "asistan__balon asistan__balon--asistan", tabIndex: -1 }, o("p", { metin: M.oldu }), o("strong", { className: "asistan__kod", metin: r.kod }), baglanti(M.rezum, `${M.rezumSayfa}#kod=${r.kod}`)),
          );
          sonuc.focus();
          return;
        }
        const bilinen = (r.alanlar || []).filter((a) => a in alanlar);
        if (y.status === 400 && bilinen.length) hatalar(bilinen);
        else durumYaz(y.status === 400 ? M.gecti : M[r.kod] || M.kayitOlmadi);
      } catch {
        durumYaz(M.kayitOlmadi);
      }
      onayla.disabled = false;
    });
    ekle(f);
    alanlar.ad.girdi.focus();
  }

  async function sor(metin) {
    metin = metin.trim();
    if (!metin || bekliyor) return;
    bekliyor = true;
    gonder.disabled = true;
    ornekler.remove();
    giris.value = "";
    boyla();
    balon("musteri", metin);
    const bekleme = balon("asistan", M.bekle);
    let metinler;
    let yanit = null;
    try {
      const y = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ dil: en ? "en" : "tr", mesajlar: [...mesajlar, { kim: "musteri", metin }].slice(-12) }),
      });
      const s = await y.json();
      if (y.ok) yanit = s;
      else metinler = s.kod === "asistan-kapali" ? M.kapali : s.kod === "cok-deneme" ? M["cok-deneme"] : M.mesgul;
    } catch {
      metinler = M.mesgul;
    }
    bekleme.remove();
    if (yanit) {
      mesajlar.push({ kim: "musteri", metin }, { kim: "asistan", metin: yanit.cevap.slice(0, 500) });
      const b = balon("asistan", yanit.cevap);
      if (yanit.iletisim) b.append(" ", baglanti(M.iletisim, M.iletisimSayfa));
      if (yanit.secenekler.length) {
        akis.append(o("div", { className: "asistan__kartlar" }, ...yanit.secenekler.map(kart)));
        goster(b);
      }
    } else {
      balon("asistan", `${metinler} `).append(baglanti(M.rezervasyon, M.rezSayfa), " ", baglanti(M.iletisim, M.iletisimSayfa));
      if (!giris.value) giris.value = metin; // müşteri yeniden yazmak zorunda kalmaz
    }
    bekliyor = false;
    gonder.disabled = false;
    giris.focus();
  }

  function boyla() {
    giris.style.height = "";
    if (giris.scrollHeight > giris.offsetHeight) giris.style.height = `${Math.min(giris.scrollHeight + 2, 120)}px`;
  }
  giris.addEventListener("input", boyla);
  giris.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    sor(giris.value);
  });

  akis.append(o("p", { className: "asistan__balon asistan__balon--asistan", metin: M.selam }), ornekler);

  // Asistan sayfası: pencere değil, sayfanın kendisi. ?uygulama=1 masaüstü uygulamasıdır, site üst ve alt bölümü gizlenir.
  const sayfa = document.getElementById("asistan-sayfa");
  if (sayfa) {
    if (new URLSearchParams(location.search).has("uygulama")) document.documentElement.classList.add("uygulama");
    sayfa.append(o("div", { className: "asistan asistan--sayfa" }, akis, form, not));
    return;
  }

  const simge = () => o("img", { className: "asistan__simge", src: `${en ? "../" : ""}assets/images/asistan-simge.webp`, alt: "", width: 128, height: 128 });
  const kapat = o("button", { type: "button", className: "asistan__kapat", metin: M.kapat });
  const panel = o("section", { className: "asistan", id: "asistan", "aria-label": M.ad, hidden: true }, o("div", { className: "asistan__ust" }, simge(), o("h2", { metin: M.ad }), kapat), akis, form, not);
  const dugme = o("button", { type: "button", className: "asistan-dugme", metin: M.ad, "aria-label": M.ac, "aria-expanded": "false", "aria-controls": "asistan" });
  dugme.prepend(simge());
  function ayarla(acik) {
    panel.hidden = !acik;
    dugme.hidden = acik;
    dugme.setAttribute("aria-expanded", String(acik));
    (acik ? giris : dugme).focus();
  }
  dugme.addEventListener("click", () => ayarla(true));
  kapat.addEventListener("click", () => ayarla(false));
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") ayarla(false);
  });
  document.body.append(dugme, panel);
})();
