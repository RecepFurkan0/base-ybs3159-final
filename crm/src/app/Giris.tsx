import { useState, type FormEvent } from "react";
import { FormAlani } from "../components/Form";
import { istek, SunucuHatasi } from "../data/kaynak";

/** Yönetici girişi. Oturum, sayfadaki betiğin okuyamadığı bir çerezde 12 saat kalır. */
export function Giris({ girildi }: { girildi: () => void }) {
  const [hata, setHata] = useState<string | null>(null);
  const [mesgul, setMesgul] = useState(false);

  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (mesgul) return;
    const f = new FormData(e.currentTarget);
    setMesgul(true);
    setHata(null);
    try {
      await istek("POST", "session", { email: f.get("email"), parola: f.get("parola") });
      girildi();
    } catch (h) {
      setHata(h instanceof SunucuHatasi ? h.message : "Giriş yapılamadı. Yeniden dene.");
      setMesgul(false);
    }
  };

  return (
    <form className="durum giris" onSubmit={(e) => void gonder(e)}>
      <h2>Giriş yap</h2>
      <p>Müşteri kayıtlarını yalnız BASE ekibi görebilir.</p>
      {hata && <p className="alan__hata" role="alert">{hata}</p>}
      <FormAlani type="email" name="email" etiket="E-posta" autoComplete="username" required />
      <FormAlani type="password" name="parola" etiket="Parola" autoComplete="current-password" required />
      <button type="submit" className="dugme" aria-disabled={mesgul}>{mesgul ? "Giriş yapılıyor" : "Giriş yap"}</button>
    </form>
  );
}
