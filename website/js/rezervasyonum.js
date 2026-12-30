// Rezervasyonum: müşteri kod ve e-postasıyla kaydını görür, planda yerine bakar, takvime ekler, iptal eder.
// Ekip arkadaşına gönderilen bağlantı (#davet=...) aynı sayfada yalnız yeri ve saati gösterir.

(() => {
  const form = document.getElementById("rezervasyonum");
  if (!form) return;
  const { en, formKur, ortakKurallar } = window.BASE;
  const { satirlar, detayYaz, takvim, paylas, davetOku, sure } = window.BASE_REZ;
  const M = en
    ? {
        kod: "Enter the code from your confirmation, like BASE-AB12CD.",
        durum: { beklemede: "Awaiting confirmation", "onaylandı": "Confirmed", "check-in": "You are here", "tamamlandı": "Completed", iptal: "Cancelled", "no-show": "Missed" },
        gunler: (n) => (n === 0 ? "See you today." : n === 1 ? "See you tomorrow." : `See you in ${n} days.`),
        baslik: { "check-in": "Welcome to BASE.", "tamamlandı": "Thanks for coming.", iptal: "Your booking is cancelled.", "no-show": "We missed you.", gecti: "The time of this booking has passed." },
        etiket: { kod: "Code", durum: "Status" },
        sayac: (n, g) => `${n} of ${g} stars towards your next drink.`,
        hak: (n) => `You have ${n} free ${n === 1 ? "drink" : "drinks"}. Say your code at the bar.`,
        gelince: (n) => `This booking adds ${n} ${n === 1 ? "star" : "stars"} when you come.`,
        iptalOlmaz: "This booking can no longer be cancelled.",
        iptalHata: "We could not cancel it. Try again in a moment.",
        davet: "You are meeting at BASE.",
        davetGecti: "The time of this meeting has passed.",
      }
    : {
        kod: "Onay ekranındaki kodu yaz, örneğin BASE-AB12CD.",
        durum: { beklemede: "Onay bekliyor", "onaylandı": "Onaylandı", "check-in": "Şu an BASE'tesin", "tamamlandı": "Tamamlandı", iptal: "İptal edildi", "no-show": "Gelinmedi" },
        gunler: (n) => (n === 0 ? "Bugün görüşürüz." : n === 1 ? "Yarın görüşürüz." : `${n} gün sonra görüşürüz.`),
        baslik: { "check-in": "BASE'e hoş geldin.", "tamamlandı": "Geldiğin için teşekkürler.", iptal: "Rezervasyonun iptal edildi.", "no-show": "Seni göremedik.", gecti: "Bu rezervasyonun saati geçti." },
        etiket: { kod: "Kod", durum: "Durum" },
        sayac: (n, g) => `Sıradaki içeceğin için yıldızların: ${n}/${g}.`,
        hak: (n) => `${n} ücretsiz içeceğin var. Barda kodunu söylemen yeterli.`,
        gelince: (n) => `Geldiğinde bu rezervasyondan ${n} yıldız eklenir.`,
        iptalOlmaz: "Bu rezervasyon artık iptal edilemez.",
        iptalHata: "İptal edilemedi. Biraz sonra yeniden dene.",
        davet: "BASE'te buluşuyorsunuz.",
        davetGecti: "Bu buluşmanın saati geçti.",
      };
  const kimlik = (id) => document.getElementById(id);
  const baslik = kimlik("rezum-baslik");
  const bildirim = kimlik("rezum-bildirim");
  const pencere = kimlik("rezum-iptal-pencere");
  let kayit = null; // gösterilen rezervasyon
  let giris = null; // {kod, email}: iptal için yalnız bu sayfa açıkken bellekte durur

  /** BASE'in takvimine göre bugünden kaç gün sonra */
  const bugun = () => new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);
  const gunFarki = (an) => Math.round((Date.parse(an.slice(0, 10)) - Date.parse(bugun())) / 86_400_000);
  const gecti = (r) => Date.parse(r.bitis) <= Date.now();

  function baslikSec(r, davet, bekleniyor) {
    if (davet) return gecti(r) ? M.davetGecti : M.davet;
    if (!bekleniyor) return M.baslik[r.durum];
    return gecti(r) ? M.baslik.gecti : M.gunler(Math.max(0, gunFarki(r.baslangic)));
  }

  const KOK = document.documentElement.lang === "en" ? "../" : "";

  function yildizYaz(r, guncel) {
    const { sayac, gerek, hak } = r.yildiz;
    const resim = (ad) => {
      const s = document.createElement("img");
      s.src = `${KOK}assets/images/yildiz/${ad}.webp`;
      s.alt = "";
      s.className = `rezum__${ad}`;
      return s;
    };
    // Yıldızlar biter, sonunda içecek durur; sayıyı ekran okuyucuya rezum-sayac söyler
    kimlik("rezum-yildiz-sira").replaceChildren(
      ...Array.from({ length: gerek }, (_, i) => resim(i < sayac ? "dolu" : "bos")),
      resim("latte"),
    );
    kimlik("rezum-sayac").textContent = M.sayac(sayac, gerek);
    kimlik("rezum-hak").textContent = hak ? M.hak(hak) : "";
    kimlik("rezum-hak").hidden = !hak;
    kimlik("rezum-gelince").textContent = guncel ? M.gelince(sure(r)) : "";
    kimlik("rezum-gelince").hidden = !guncel;
  }

  function goster(r, davet = false) {
    kayit = r;
    const bekleniyor = !davet && ["beklemede", "onaylandı"].includes(r.durum);
    const guncel = (davet || bekleniyor) && !gecti(r);
    baslik.textContent = baslikSec(r, davet, bekleniyor);
    detayYaz(kimlik("rezum-detay"), davet ? satirlar(r) : [[M.etiket.kod, r.kod], [M.etiket.durum, M.durum[r.durum]], ...satirlar(r)]);
    kimlik("rezum-takvim").hidden = !guncel;
    kimlik("rezum-paylas").hidden = davet || !guncel;
    kimlik("rezum-iptal").hidden = davet || !r.iptalEdilebilir;
    kimlik("rezum-yildizlar").hidden = davet;
    if (!davet) yildizYaz(r, guncel);
    // İptal edilen rezervasyonun yeri artık müşterinin değil, planda gösterilmez
    const planVar = r.durum !== "iptal" && !!window.BASE_KROKI;
    kimlik("rezum-plan").hidden = !planVar;
    if (planVar) window.BASE_KROKI.goster(r.alan);
    kimlik("rezum-giris").hidden = true;
    kimlik("rezum-sonuc").hidden = false;
  }

  const kodGecerli = (v) => /^(BASE)?[A-Z2-9]{6}$/.test(v.toUpperCase().replace(/[\s-]/g, ""));
  formKur({
    form,
    adres: "/api/my-booking",
    kurallar: {
      kod: () => (kodGecerli(form.elements.kod.value) ? null : M.kod),
      email: ortakKurallar(form).email,
    },
    sunucuHatasi: { kod: M.kod },
    govde: () => ({ kod: form.elements.kod.value, email: form.elements.email.value }),
    basarili: (r) => {
      giris = { kod: form.elements.kod.value, email: form.elements.email.value };
      bildirim.textContent = "";
      goster(r);
      baslik.focus();
    },
  });

  kimlik("rezum-takvim").addEventListener("click", () => takvim(kayit));
  kimlik("rezum-paylas").addEventListener("click", () => paylas(kayit, bildirim));
  kimlik("rezum-iptal").addEventListener("click", () => {
    bildirim.textContent = "";
    pencere.showModal();
  });
  pencere.querySelector("[data-vazgec]").addEventListener("click", () => pencere.close());
  pencere.querySelector("[data-iptal]").addEventListener("click", async (e) => {
    const dugme = e.currentTarget;
    dugme.disabled = true;
    try {
      const y = await fetch("/api/my-booking", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(giris),
      });
      const s = await y.json();
      pencere.close();
      if (y.ok) {
        goster(s);
        baslik.focus();
      } else {
        bildirim.textContent = s.kod === "iptal-olmaz" ? M.iptalOlmaz : M.iptalHata;
      }
    } catch {
      pencere.close();
      bildirim.textContent = M.iptalHata;
    } finally {
      dugme.disabled = false;
    }
  });

  // Bütün betikler (kroki dahil) yüklendikten sonra adresteki bağlantı okunur
  document.addEventListener("DOMContentLoaded", () => {
    const davet = davetOku(location.hash);
    if (davet) {
      goster(davet, true);
      return;
    }
    const kod = /^#kod=(BASE-[A-Z2-9]{6})$/.exec(location.hash);
    if (kod) form.elements.kod.value = kod[1];
  });
  window.addEventListener("hashchange", () => {
    if (/^#(davet|kod)=/.test(location.hash)) location.reload();
  });
})();
