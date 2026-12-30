// Rezervasyon onayı ve Rezervasyonum sayfasının ortak işleri: ayrıntı listesi, takvim dosyası, ekibe gönderilen bağlantı.
// Bağlantıda yalnız alan, gün ve saat vardır; rezervasyon kodu, ad ve e-posta yoktur. Bilgi # işaretinden sonra
// durduğu için sunucuya da gitmez.

window.BASE_REZ = (() => {
  const en = document.documentElement.lang === "en";
  const M = en
    ? {
        ad: { kabin: "PODS booth", masa: "FOCUS desk", oda2: "MEET room for 2", oda4: "MEET room for 4", oda8: "MEET room for 8", oda12: "MEET room for 12" },
        etiket: { alan: "Space", tarih: "Date", saat: "Time", kisi: "People" },
        yerel: "en-GB",
        sayfa: "my-booking.html",
        kod: "Booking code",
        davet: (ad, gun, saat) => `We are meeting at BASE: ${ad}, ${gun}, ${saat}. See where it is on the floor plan:`,
        kopyalandi: "Message and link copied. Paste it to your team.",
        kopyalanamadi: "Could not copy. Select and copy this link:",
      }
    : {
        ad: { kabin: "PODS kabini", masa: "FOCUS masası", oda2: "2 kişilik MEET odası", oda4: "4 kişilik MEET odası", oda8: "8 kişilik MEET odası", oda12: "12 kişilik MEET odası" },
        etiket: { alan: "Alan", tarih: "Tarih", saat: "Saat", kisi: "Kişi" },
        yerel: "tr-TR",
        sayfa: "rezervasyonum.html",
        kod: "Rezervasyon kodu",
        davet: (ad, gun, saat) => `BASE'te buluşuyoruz: ${ad}, ${gun}, ${saat}. Yerimiz kat planında:`,
        kopyalandi: "Mesaj ve bağlantı kopyalandı. Ekibine yapıştır.",
        kopyalanamadi: "Kopyalanamadı. Bu bağlantıyı seçip kopyala:",
      };

  // Anlar "2026-12-20T10:00:00+03:00" biçimindedir; BASE'in saati aynen yazılır
  const saatYazi = (an) => an.slice(11, 16).replace(":", en ? ":" : ".");
  const aralik = (r) => `${saatYazi(r.baslangic)}–${saatYazi(r.bitis)}`;
  const tarihYazi = (an) =>
    new Date(`${an.slice(0, 10)}T12:00:00`).toLocaleDateString(M.yerel, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function detayYaz(dl, satirlar) {
    dl.replaceChildren(
      ...satirlar.map(([etiket, deger]) => {
        const sar = document.createElement("div");
        const t = document.createElement("dt");
        const d = document.createElement("dd");
        t.textContent = etiket;
        d.textContent = deger; // kullanıcı girdisi yalnız textContent ile yazılır
        sar.append(t, d);
        return sar;
      }),
    );
  }
  const satirlar = (r) => [
    [M.etiket.alan, M.ad[r.alan]],
    [M.etiket.tarih, tarihYazi(r.baslangic)],
    [M.etiket.saat, aralik(r)],
    ...(r.kisi ? [[M.etiket.kisi, String(r.kisi)]] : []),
  ];

  /** Telefon ve bilgisayar takvimlerinin açtığı .ics dosyası; başlamadan 1 saat önce hatırlatır */
  function takvim(r) {
    const utc = (an) => new Date(an).toISOString().replace(/[-:]|\.\d{3}/g, "");
    const dosya = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//BASE//Rezervasyon//TR",
      "BEGIN:VEVENT",
      `UID:${r.kod ?? `${r.alan}-${utc(r.baslangic)}`}@base`,
      `DTSTAMP:${utc(Date.now())}`,
      `DTSTART:${utc(r.baslangic)}`,
      `DTEND:${utc(r.bitis)}`,
      `SUMMARY:BASE: ${M.ad[r.alan]}`,
      "LOCATION:BASE\\, Bandırma",
      ...(r.kod ? [`DESCRIPTION:${M.kod}: ${r.kod}`] : []),
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:BASE: ${M.ad[r.alan]}`,
      "TRIGGER:-PT1H",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n");
    const adres = URL.createObjectURL(new Blob([dosya], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = adres;
    a.download = "base-rezervasyon.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(adres), 10_000);
  }

  const sure = (r) => Math.round((Date.parse(r.bitis) - Date.parse(r.baslangic)) / 3_600_000);
  const baglanti = (r) =>
    new URL(`${M.sayfa}#davet=${r.alan}.${r.baslangic.slice(0, 10)}.${Number(r.baslangic.slice(11, 13))}.${sure(r)}`, location.href).href;

  /** Telefonda paylaşım menüsü açılır; bilgisayarda mesaj panoya kopyalanır */
  async function paylas(r, durum) {
    const text = M.davet(M.ad[r.alan], tarihYazi(r.baslangic), aralik(r));
    const url = baglanti(r);
    durum.textContent = "";
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: "BASE", text, url });
        return;
      } catch (e) {
        if (e.name === "AbortError") return; // müşteri menüyü kapattı
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      durum.textContent = M.kopyalandi;
    } catch {
      durum.textContent = `${M.kopyalanamadi} ${url}`;
    }
  }

  /** Ekip bağlantısını okur; bozuk ya da elle değiştirilmiş değerde null döner */
  function davetOku(hash) {
    const m = /^#davet=(kabin|masa|oda2|oda4|oda8|oda12)\.(\d{4}-\d{2}-\d{2})\.(\d{1,2})\.([1-8])$/.exec(hash);
    if (!m || Number(m[3]) > 23) return null;
    const bas = Date.parse(`${m[2]}T${m[3].padStart(2, "0")}:00:00+03:00`);
    if (Number.isNaN(bas)) return null;
    const an = (t) => `${new Date(t + 3 * 3_600_000).toISOString().slice(0, 19)}+03:00`;
    return { alan: m[1], baslangic: an(bas), bitis: an(bas + Number(m[4]) * 3_600_000) };
  }

  return { satirlar, detayYaz, takvim, paylas, davetOku, sure };
})();
