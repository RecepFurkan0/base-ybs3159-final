// E-posta gönderimi. SMTP_USER ve SMTP_PASSWORD varsa o posta hesabıyla (ör. Gmail uygulama parolası), yoksa Resend ile gider.
// Resend'in ücretsiz deneme adresi (onboarding@resend.dev) yalnız hesap sahibine ulaşır; müşteriye cevap için SMTP gerekir.
const smtpVar = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASSWORD);
const resendVar = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
const kutu = () => process.env.MAIL_TO || process.env.SMTP_USER || "";

/** Bu adrese e-posta gidebilir mi */
export const yollanabilir = (kime) => smtpVar() || (resendVar() && (!/@resend\.dev>?$/i.test(process.env.MAIL_FROM.trim()) || kime === kutu().toLowerCase()));

async function smtpHatti(ek = {}) {
  const { default: posta } = await import("nodemailer");
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT) || 465;
  return posta.createTransport({
    ...ek, host, port, secure: port === 465, requireTLS: port !== 465 && host !== "127.0.0.1",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
  });
}

async function smtpIle({ kime, cevapAdresi, konu, metin, basliklar }, hat) {
  await (hat ?? await smtpHatti()).sendMail({ from: { name: "BASE", address: process.env.SMTP_USER }, to: kime, replyTo: cevapAdresi, subject: konu, text: metin, headers: basliklar });
}

async function resendIle({ kime, cevapAdresi, konu, metin, basliklar }) {
  const y = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [kime], reply_to: cevapAdresi, subject: konu, text: metin, headers: basliklar }),
    signal: AbortSignal.timeout(8000),
  });
  if (!y.ok) throw new Error(`Resend ${y.status}: ${await y.text()}`);
}

/** Sonuç: "gönderildi", "hata" ya da ayar yoksa "kapalı". */
async function yolla(e, hat) {
  if (!e.kime || !(smtpVar() || resendVar())) return "kapalı";
  try {
    await (smtpVar() ? smtpIle : resendIle)(e, hat);
    return "gönderildi";
  } catch (hata) {
    console.error("E-posta gönderilemedi:", hata);
    return "hata";
  }
}

/** Çok sayıda e-posta için tek bağlantı: her kişide yeniden oturum açılmaz. İş bitince `kapat` çağrılır. */
export async function postaHatti() {
  const hat = smtpVar() ? await smtpHatti({ pool: true, maxConnections: 3 }) : undefined;
  return { yolla: (e) => yolla({ cevapAdresi: kutu(), ...e }, hat), kapat: () => hat?.close() };
}

/** Siteden gelen mesajı BASE'in kutusuna yollar. */
export const mesajiYolla = ({ ad, email, konu, mesaj, no }) =>
  yolla({ kime: kutu(), cevapAdresi: email, konu: `[BASE ${no}] ${konu}`, metin: `${ad} <${email}>\n\n${mesaj}` });

/** CRM'de yazılan cevabı müşteriye yollar; altına müşterinin kendi mesajı eklenir. */
export const cevabiYolla = ({ email, konu, mesaj, no, metin }) =>
  yolla({ kime: email, cevapAdresi: kutu(), konu: `Re: ${konu} [BASE ${no}]`, metin: `${metin}\n\n${mesaj.split("\n").map((s) => `> ${s}`).join("\n")}` });
