// Ana sayfadaki bülten formu: kişi CRM'e "e-posta izni var" olarak düşer. İzin kutusu işaretlenmeden kayıt yapılmaz.

(() => {
  const form = document.getElementById("bulten-formu");
  if (!form) return;
  const { en, formKur, ortakKurallar } = window.BASE;
  const M = en
    ? { tip: "Choose the option that fits you.", izin: "Tick the box so we can email you." }
    : { tip: "Sana uyan seçeneği seç.", izin: "Sana e-posta gönderebilmemiz için kutuyu işaretle." };
  const el = form.elements;
  const ortak = ortakKurallar(form);

  formKur({
    form,
    adres: "/api/newsletter",
    kurallar: {
      ad: ortak.ad,
      email: ortak.email,
      tip: () => (el.tip.value ? null : M.tip),
      izin: () => (el.izin.checked ? null : M.izin),
    },
    sunucuHatasi: M,
    govde: () => ({ ad: el.ad.value, email: el.email.value, tip: el.tip.value, izin: el.izin.checked }),
    basarili() {
      form.hidden = true;
      document.getElementById("bulten-onay").hidden = false;
      document.getElementById("bulten-onay-baslik").focus();
    },
  });
})();
