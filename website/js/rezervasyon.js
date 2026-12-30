// Rezervasyon formu: kayıt sunucuya gider, CRM'de "Rezervasyonlar" ekranına düşer.
// PODS kabini ve MEET odası saatle; FOCUS masası 6 saatlik dilimle ya da "Özel saat"le ayrılır.
// PODS kabini tek kişiliktir; MEET odasında sunucu kişi sayısına yeten en küçük odayı (2, 4, 8, 12) verir.

(() => {
  const form = document.getElementById("rezervasyon");
  if (!form) return;
  const { en, formKur, ortakKurallar } = window.BASE;
  const { satirlar, detayYaz, takvim, paylas } = window.BASE_REZ;
  const M = en
    ? {
        alan: "Choose a space.",
        tarih: "Choose a date from today up to 60 days ahead.",
        kisi: "Choose the number of people.",
        kabinKisi: "A PODS booth is for one person. For a group, choose a MEET room.",
        dilim: "Choose a time of day.",
        baslangic: "Choose a start time.",
        saat: "Choose how many hours.",
        tip: "Choose the option that fits you.",
        gecmis: "This time has passed. Choose a later one.",
        yildiz: (n) => `This booking earns ${n} ${n === 1 ? "star" : "stars"}. Five stars get you a drink.`,
        yildizBos: "Every hour you work at a FOCUS desk, PODS booth or MEET room earns one star. Five stars get you a drink.",
        yildizOnay: (n) => `${n} ${n === 1 ? "star" : "stars"} will be added to your name when you come.`,
        tutar: (n) => `Total: ${n} TL. You pay at the bar.`,
        adEtiketi: "Name",
      }
    : {
        alan: "Bir alan seç.",
        tarih: "Bugünden 60 gün sonrasına kadar bir tarih seç.",
        kisi: "Kişi sayısını seç.",
        kabinKisi: "PODS kabini tek kişiliktir. Grup için MEET odası seç.",
        dilim: "Bir gün dilimi seç.",
        baslangic: "Başlangıç saatini seç.",
        saat: "Kaç saat kalacağını seç.",
        tip: "Sana uyan seçeneği seç.",
        gecmis: "Bu saat geçti. Daha ileri bir saat seç.",
        yildiz: (n) => `Bu rezervasyon ${n} yıldız kazandırır. 5 yıldız bir içecek eder.`,
        yildizBos: "FOCUS masasında, PODS kabininde ya da MEET odasında çalıştığın her saat 1 yıldız kazandırır. 5 yıldız bir içecek eder.",
        yildizOnay: (n) => `Geldiğinde adına ${n} yıldız eklenir.`,
        tutar: (n) => `Toplam: ${n} TL. Ödemeyi barda yaparsın.`,
        adEtiketi: "Ad",
      };
  const el = form.elements;
  const kimlik = (id) => document.getElementById(id);
  const onay = kimlik("rez-onay");
  const detay = kimlik("rez-detay");
  const secili = (ad) => form.querySelector(`input[name="${ad}"]:checked`);
  const alan = () => secili("alan")?.value;
  // Gün dilimi yalnız FOCUS masasında sorulur; saat ve süre kabinde ve odada her zaman, masada "Özel saat" seçilince
  const dilimli = () => alan() === "masa";
  const saatli = () => (alan() !== undefined && !dilimli()) || secili("dilim")?.value === "ozel";

  // Yerel güne göre tarih (UTC değil), YYYY-AA-GG
  function gun(fark) {
    const d = new Date();
    d.setDate(d.getDate() + fark);
    const iki = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
  }
  const sinirla = () => {
    el.tarih.min = gun(0);
    el.tarih.max = gun(60);
  };
  sinirla();

  const ortak = ortakKurallar(form);
  const { hataYaz } = formKur({
    form,
    adres: "/api/reservations",
    kurallar: {
      alan: () => (secili("alan") ? null : M.alan),
      tarih: () => (el.tarih.value >= gun(0) && el.tarih.value <= gun(60) ? null : M.tarih),
      kisi: () => (!el.kisi.value ? M.kisi : alan() === "kabin" && el.kisi.value !== "1" ? M.kabinKisi : null),
      dilim: () => (!dilimli() || secili("dilim") ? null : M.dilim),
      baslangic: () => (!saatli() || el.baslangic.value ? null : M.baslangic),
      saat: () => (!saatli() || el.saat.value ? null : M.saat),
      tip: () => (el.tip.value ? null : M.tip),
      ad: ortak.ad,
      email: ortak.email,
      telefon: ortak.telefon,
      kvkk: ortak.kvkk,
    },
    // Boş alanı tarayıcı zaten yakalar; sunucunun saat hatası, seçilen saatin geçtiğini söyler
    sunucuHatasi: { ...M, dilim: M.gecmis, baslangic: M.gecmis },
    govde: () => ({
      alan: secili("alan").value,
      tarih: el.tarih.value,
      kisi: Number(el.kisi.value),
      ...(dilimli() ? { dilim: secili("dilim").value } : {}),
      ...(saatli() ? { baslangic: Number(el.baslangic.value), saat: Number(el.saat.value) } : {}),
      tip: el.tip.value,
      ad: el.ad.value,
      email: el.email.value,
      telefon: el.telefon.value,
      kvkk: el.kvkk.checked,
    }),
    basarili: onayGoster,
  });

  // Seçilen alana göre gün dilimi ya da saat soruları görünür; yıldız bilgisi seçilen süreye göre yazılır
  const yildizSaati = () => (saatli() ? Number(el.saat.value) || null : secili("dilim") ? 6 : null);
  function yildizYaz() {
    const n = yildizSaati();
    kimlik("yildiz-bilgi").textContent = n ? M.yildiz(n) : M.yildizBos;
  }
  // Tutar sunucudaki kuralla aynı hesaplanır (backend/lib/rezervasyon.js hizmetSec): masa kişi başına, kabin ve oda saatle
  function tutar() {
    const kisi = Number(el.kisi.value);
    const f = window.BASE_FIYAT.alan;
    if (!kisi || !yildizSaati()) return null;
    if (alan() === "masa") return f.masa.tl * kisi;
    if (alan() === "kabin") return f.kabin.tl * Number(el.saat.value);
    return alan() === "oda" ? f[`oda${[2, 4, 8, 12].find((n) => kisi <= n)}`].tl * Number(el.saat.value) : null;
  }
  function tutarYaz() {
    const n = tutar();
    kimlik("rez-tutar").hidden = n === null;
    kimlik("rez-tutar").textContent = n === null ? "" : M.tutar(n);
  }
  function alanDegisti() {
    for (const ad of ["dilim", "baslangic", "saat"]) hataYaz(ad, null);
    kimlik("dilim-grup").hidden = !dilimli();
    kimlik("oda-saatleri").hidden = !saatli();
    // PODS kabini tek kişilik: kişi sayısı 1'e sabitlenir
    if (alan() === "kabin") el.kisi.value = "1";
    for (const o of el.kisi.options) o.disabled = alan() === "kabin" && o.value !== "1" && o.value !== "";
  }
  alanDegisti();
  form.addEventListener("change", (e) => {
    if (e.target === form || e.target.name === "alan" || e.target.name === "dilim") alanDegisti();
    yildizYaz();
    tutarYaz();
  });

  let sonKayit = null; // onay ekranındaki rezervasyon: takvim ve ekip bağlantısı bundan üretilir
  function onayGoster(s) {
    sonKayit = s;
    detayYaz(detay, [...satirlar(s), [M.adEtiketi, el.ad.value.trim()]]);
    kimlik("rez-rezervasyonum").hash = `kod=${s.kod}`;
    kimlik("rez-bildirim").textContent = "";
    kimlik("rez-kod").textContent = s.kod;
    kimlik("rez-yildiz").textContent = s.yildiz ? M.yildizOnay(s.yildiz) : "";
    kimlik("rez-yildiz").hidden = !s.yildiz;
    form.hidden = true;
    onay.hidden = false;
    kimlik("rez-onay-baslik").focus();
  }

  // Ana sayfadaki "Bu saate ayır" önerisi formu doldurur: ?alan=oda&tarih=2026-12-20&baslangic=16&saat=1
  // Bütün betikler (kroki dahil) dinlemeye başladıktan sonra uygulanır; geçersiz değer sessizce yok sayılır.
  document.addEventListener("DOMContentLoaded", () => {
    const q = new URLSearchParams(location.search);
    const radyo = form.querySelector(`input[name="alan"][value="${CSS.escape(q.get("alan") ?? "")}"]`);
    if (!radyo) return;
    radyo.checked = true;
    radyo.dispatchEvent(new Event("change", { bubbles: true }));
    const koy = (ad) => {
      const v = q.get(ad);
      if (v === null || !el[ad]) return;
      el[ad].value = v;
      if (el[ad].value === v) el[ad].dispatchEvent(new Event("change", { bubbles: true }));
    };
    for (const ad of ["tarih", "baslangic", "saat"]) koy(ad);
  });

  kimlik("rez-takvim").addEventListener("click", () => takvim(sonKayit));
  kimlik("rez-paylas").addEventListener("click", () => paylas(sonKayit, kimlik("rez-bildirim")));
  kimlik("rez-yeni").addEventListener("click", () => {
    detay.replaceChildren();
    onay.hidden = true;
    form.hidden = false;
    sinirla();
    form.querySelector('input[name="alan"]').focus();
  });
})();
