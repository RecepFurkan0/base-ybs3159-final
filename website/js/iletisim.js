// "Bize yaz" formu: mesaj kaydedilir ve CRM'de "Gelen mesajlar" ekranına düşer.

(() => {
  const form = document.getElementById("mesaj-formu");
  if (!form) return;
  const { en, formKur, ortakKurallar } = window.BASE;
  const M = en
    ? { konu: "Enter a subject.", mesaj: "Write your message in at least 10 characters." }
    : { konu: "Konuyu yaz.", mesaj: "Mesajını en az 10 karakterle yaz." };
  const onay = document.getElementById("mesaj-onay");
  const baslik = document.getElementById("mesaj-onay-baslik");
  const el = form.elements;
  const ortak = ortakKurallar(form);

  formKur({
    form,
    adres: "/api/contact",
    kurallar: {
      ad: ortak.ad,
      email: ortak.email,
      konu: () => (el.konu.value.trim() ? null : M.konu),
      mesaj: () => (el.mesaj.value.trim().length >= 10 ? null : M.mesaj),
      kvkk: ortak.kvkk,
    },
    sunucuHatasi: M,
    govde: () => ({ ad: el.ad.value, email: el.email.value, konu: el.konu.value, mesaj: el.mesaj.value, kvkk: el.kvkk.checked }),
    basarili({ no }) {
      document.getElementById("mesaj-no").textContent = no;
      form.hidden = true;
      onay.hidden = false;
      baslik.focus();
    },
  });

  document.getElementById("mesaj-yeni").addEventListener("click", () => {
    onay.hidden = true;
    form.hidden = false;
    el.ad.focus();
  });
})();
