import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { HataBildirimi, Yukleniyor } from "../components/Durumlar";
import { istek, SunucuHatasi } from "../data/kaynak";
import { Giris } from "./Giris";
import { ROLLER, type Rol, type RolBilgisi } from "./roller";

interface RolBaglami {
  rol: Rol;
  bilgi: RolBilgisi;
  /** Giriş kapalı (yalnız geliştirme): rol menüden seçilebilir */
  gelistirme: boolean;
}
const Baglam = createContext<RolBaglami | null>(null);

export function useRol(): RolBaglami {
  const b = useContext(Baglam);
  if (b === null) throw new Error("useRol yalnız RolSaglayici içinde kullanılır");
  return b;
}

/** Oturumu açık kullanıcının rolünü sunucudan öğrenir; giriş yoksa giriş formunu gösterir. */
export function RolSaglayici({ children }: { children: ReactNode }) {
  const [durum, setDurum] = useState<RolBaglami | "giris" | "hata" | null>(null);
  const [deneme, setDeneme] = useState(0);
  useEffect(() => {
    let gecerli = true;
    istek<{ rol: Rol; gelistirme: boolean }>("GET", "session").then(
      (r) => { if (gecerli) setDurum({ rol: r.rol, bilgi: ROLLER[r.rol], gelistirme: r.gelistirme }); },
      (e: unknown) => { if (gecerli) setDurum(e instanceof SunucuHatasi && e.durum === 401 ? "giris" : "hata"); },
    );
    return () => { gecerli = false; };
  }, [deneme]);

  if (durum === null) return <Yukleniyor metin="Oturum açılıyor" />;
  // Girişten sonra sayfa baştan yüklenir: menü, veri ve canlı izleme yeni rolle kurulur
  if (durum === "giris") return <main className="icerik"><Giris girildi={() => window.location.reload()} /></main>;
  if (durum === "hata") return <HataBildirimi baslik="Sunucuya ulaşılamadı" tekrarDene={() => setDeneme((d) => d + 1)}>Bağlantını kontrol edip yeniden dene.</HataBildirimi>;
  return <Baglam value={durum}>{children}</Baglam>;
}
