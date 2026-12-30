import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HataBildirimi, Yukleniyor } from "../components/Durumlar";
import { takvimGunu } from "../data/donem";
import { istek, sunucuKaynak, SunucuHatasi, type VeriKaynagi } from "../data/kaynak";
import type { CrmVerisi } from "../domain/tipler";
import { veriGeldi } from "./canli";
import { Giris } from "./Giris";

/** Siteden yeni kayıt gelmiş mi diye sunucuya sorma aralığı */
const YOKLAMA = 4000;

interface Baglam {
  veri: CrmVerisi;
  yenile: () => Promise<void>;
}
const VeriBaglami = createContext<Baglam | null>(null);

function useBaglam(): Baglam {
  const b = useContext(VeriBaglami);
  if (b === null) throw new Error("useVeri yalnız VeriSaglayici içinde kullanılır");
  return b;
}
export const useVeri = (): CrmVerisi => useBaglam().veri;

/** Kayıt değiştirme: gönderir, veriyi yeniler; `hata` kullanıcıya gösterilecek metindir. */
export function useIslem() {
  const { yenile } = useBaglam();
  const [mesgul, setMesgul] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const suruyor = useRef(false);

  const calistir = useCallback(async (is: () => Promise<unknown>): Promise<boolean> => {
    if (suruyor.current) return false;
    suruyor.current = true;
    setMesgul(true);
    setHata(null);
    try {
      await is();
      await yenile();
      return true;
    } catch (e) {
      setHata(e instanceof SunucuHatasi ? e.message : "İşlem yapılamadı. Yeniden dene.");
      return false;
    } finally {
      suruyor.current = false;
      setMesgul(false);
    }
  }, [yenile]);

  /** `geldi`: kayıt başarılı ve veri yenilenmişse sunucunun cevabıyla çağrılır (ör. yeni kaydın kimliği) */
  const kaydet = useCallback(async <T,>(yontem: "POST" | "PATCH", yol: string, govde: object, geldi?: (cevap: T) => void) => {
    let cevap: T | undefined;
    const oldu = await calistir(async () => { cevap = await istek<T>(yontem, yol, govde); });
    if (oldu && geldi) geldi(cevap as T);
    return oldu;
  }, [calistir]);
  const tazele = useCallback(() => calistir(async () => {}), [calistir]);
  const hatayiSil = useCallback(() => setHata(null), []);
  return { kaydet, tazele, mesgul, hata, hatayiSil };
}

/** Veriyi yükler; yüklenirken, giriş gerekince ve hata olunca içerik yerine durumu gösterir. */
export function VeriSaglayici({ kaynak = sunucuKaynak, children }: { kaynak?: VeriKaynagi; children: ReactNode }) {
  const [veri, setVeri] = useState<CrmVerisi | null>(null);
  const [hata, setHata] = useState<"giris" | "yukleme" | null>(null);
  const [deneme, setDeneme] = useState(0);

  useEffect(() => {
    let gecerli = true;
    setVeri(null);
    setHata(null);
    kaynak.yukle().then(
      (v) => {
        if (!gecerli) return;
        setVeri(v);
        if (kaynak === sunucuKaynak) veriGeldi(v);
      },
      (e: unknown) => {
        if (!gecerli) return;
        const giris = e instanceof SunucuHatasi && e.durum === 401;
        if (!giris) console.error(e);
        setHata(giris ? "giris" : "yukleme");
      },
    );
    return () => { gecerli = false; };
  }, [kaynak, deneme]);

  const tekrarDene = useCallback(() => setDeneme((d) => d + 1), []);
  // Eski kayıtlar yenileri gelene kadar ekranda kalır
  const yenile = useCallback(async () => {
    try {
      const v = await kaynak.yukle();
      setVeri(v);
      if (kaynak === sunucuKaynak) veriGeldi(v);
    } catch (e) {
      if (e instanceof SunucuHatasi && e.durum === 401) setHata("giris");
      throw e;
    }
  }, [kaynak]);
  const baglam = useMemo(() => veri && { veri, yenile }, [veri, yenile]);

  // Canlı izleme: sunucuya kısa bir özet sorulur; siteden rezervasyon ya da mesaj gelince bütün kayıtlar yenilenir
  const yuklendi = veri !== null;
  useEffect(() => {
    if (kaynak !== sunucuKaynak || !yuklendi) return;
    let imza: string | null = null;
    let bitti = false;
    const gun = takvimGunu();
    const yokla = async () => {
      if (document.hidden) return;
      // Gün değiştiyse bütün dönemler yeni güne göre kurulur
      if (takvimGunu() !== gun) return window.location.reload();
      try {
        const r = await istek<{ imza: string }>("GET", "crm/live");
        if (bitti) return;
        if (imza !== null && r.imza !== imza) await yenile();
        imza = r.imza;
      } catch { /* bağlantı geri gelince sonraki yoklama dener */ }
    };
    void yokla();
    const id = window.setInterval(() => void yokla(), YOKLAMA);
    return () => { bitti = true; window.clearInterval(id); };
  }, [kaynak, yuklendi, yenile]);

  // Oturum süresi dolduysa: yeniden girişten sonra sayfa baştan yüklenir (rol değişmiş olabilir)
  if (hata === "giris") return <Giris girildi={() => window.location.reload()} />;
  if (hata === "yukleme") return <HataBildirimi baslik="Kayıtlar yüklenemedi" tekrarDene={tekrarDene}>Yeniden dene. Sorun sürerse sayfayı yenile.</HataBildirimi>;
  if (baglam === null) return <Yukleniyor metin="Kayıtlar yükleniyor" />;
  return <VeriBaglami value={baglam}>{children}</VeriBaglami>;
}
