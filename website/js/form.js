// Rezervasyon ve "Bize yaz" formlarının ortak işi: doğrula, gönder, sonucu göster.
// Veri yalnız sitenin kendi sunucusuna (/api/) gider; tarayıcıda hiçbir şey saklanmaz (tools/kontrol.py denetler).

window.BASE = (() => {
  const en = document.documentElement.lang === "en";
  const M = en
    ? {
        ad: "Enter your name.",
        email: "Enter a valid email, like name@example.com.",
        telefon: "Enter a phone number with at least 10 digits.",
        kvkk: "Read the privacy notice and tick the box.",
        ozetHata: (n) => `The form has ${n} ${n === 1 ? "error" : "errors"}. Please check the marked fields.`,
        gonderiliyor: "Sending…",
        "cok-deneme": "Too many attempts in a short time. Try again in 10 minutes.",
        dolu: "There is no space left at this time. Choose another time or day.",
        kapali: "This space is closed for booking right now. Choose another space.",
        yok: "No booking matches this code and email. Check both and try again.",
        genel: "We could not send the form. Your entries are still here; try again in a moment.",
      }
    : {
        ad: "Adını yaz.",
        email: "Geçerli bir e-posta yaz, örneğin ad@ornek.com.",
        telefon: "En az 10 haneli bir telefon numarası yaz.",
        kvkk: "Aydınlatma metnini oku ve kutuyu işaretle.",
        ozetHata: (n) => `Formda ${n} hata var. İşaretli alanları kontrol et.`,
        gonderiliyor: "Gönderiliyor…",
        "cok-deneme": "Kısa sürede çok deneme yapıldı. 10 dakika sonra yeniden dene.",
        dolu: "Bu saatte yer kalmadı. Başka bir saat ya da gün seç.",
        kapali: "Bu alan şu an rezervasyona kapalı. Başka bir alan seç.",
        yok: "Bu kod ve e-postayla rezervasyon bulunamadı. İkisini de kontrol et.",
        genel: "Form gönderilemedi. Yazdıkların duruyor; biraz sonra yeniden dene.",
      };

  const epostaGecerli = (v) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(v.trim());
  const telefonGecerli = (v) => /^[+\d\s().-]+$/.test(v.trim()) && v.replace(/\D/g, "").length >= 10;
  const ortakKurallar = (form) => ({
    ad: () => (form.elements.ad.value.trim() ? null : M.ad),
    email: () => (epostaGecerli(form.elements.email.value) ? null : M.email),
    telefon: () => (!form.elements.telefon || telefonGecerli(form.elements.telefon.value) ? null : M.telefon),
    kvkk: () => (form.elements.kvkk.checked ? null : M.kvkk),
  });

  /**
   * kurallar: {alan adı: () => hata metni ya da null}, formdaki sırayla
   * sunucuHatasi: sunucunun reddettiği alan için gösterilecek metin
   */
  function formKur({ form, adres, kurallar, sunucuHatasi = {}, govde, basarili }) {
    const ozet = form.querySelector(".form__ozet");
    const dugme = form.querySelector('button[type="submit"]');
    const dugmeMetni = dugme.textContent;
    dugme.disabled = false; // JS yokken gönderim kapalı kalır

    // Radyo grupları için hata fieldset'e, odak ilk seçeneğe gider
    const grup = (ad) => document.getElementById(`${ad}-grup`);
    const isaretle = (ad) => grup(ad) || form.elements[ad];
    const odakla = (ad) => (grup(ad) ? form.querySelector(`input[name="${ad}"]`) : form.elements[ad]).focus();

    function hataYaz(ad, mesaj) {
      const kutu = document.getElementById(`${ad}-hata`);
      kutu.textContent = mesaj || "";
      kutu.hidden = !mesaj;
      if (mesaj) isaretle(ad).setAttribute("aria-invalid", "true");
      else isaretle(ad).removeAttribute("aria-invalid");
    }
    function ozetYaz(metin) {
      ozet.textContent = metin || "";
      ozet.className = metin ? "form__ozet form__ozet--hata" : "form__ozet";
    }
    // Özet formun başında: odak oraya gider ki uzun formda mesaj ekranın dışında kalmasın
    ozet.tabIndex = -1;
    function sonucHatasi(metin) {
      ozetYaz(metin);
      ozet.focus();
    }
    function hatalariGoster(hatalar) {
      for (const ad of Object.keys(kurallar)) hataYaz(ad, hatalar[ad]);
      const adlar = Object.keys(kurallar).filter((ad) => hatalar[ad]);
      if (adlar.length) {
        ozetYaz(M.ozetHata(adlar.length));
        odakla(adlar[0]);
      }
      return adlar.length > 0;
    }

    let gidiyor = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (gidiyor) return;
      ozetYaz(null);
      if (hatalariGoster(Object.fromEntries(Object.entries(kurallar).map(([ad, kural]) => [ad, kural()])))) return;
      gidiyor = true;
      dugme.setAttribute("aria-disabled", "true");
      dugme.textContent = M.gonderiliyor;
      try {
        const yanit = await fetch(adres, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...govde(), website: form.elements.website.value }),
        });
        const sonuc = await yanit.json();
        if (yanit.ok) {
          basarili(sonuc);
          form.reset(); // girilen bilgiler formda tutulmaz
          form.dispatchEvent(new Event("change"));
        } else if (yanit.status !== 400 || !hatalariGoster(Object.fromEntries((sonuc.alanlar || []).map((ad) => [ad, sunucuHatasi[ad] || M[ad] || M.genel])))) {
          sonucHatasi(M[sonuc.kod] || M.genel);
        }
      } catch {
        sonucHatasi(M.genel); // bağlantı yok ya da yanıt okunamadı
      } finally {
        gidiyor = false;
        dugme.removeAttribute("aria-disabled");
        dugme.textContent = dugmeMetni;
      }
    });

    // Düzeltilen alanın hatasını kaldır
    const duzeltildi = (e) => {
      const ad = e.target.name;
      if (ad in kurallar && isaretle(ad).hasAttribute("aria-invalid") && !kurallar[ad]()) hataYaz(ad, null);
    };
    form.addEventListener("change", duzeltildi);
    form.addEventListener("focusout", duzeltildi);
    return { hataYaz };
  }

  return { en, formKur, ortakKurallar };
})();
