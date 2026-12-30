import { lazy, Suspense, useEffect, useRef, useState, type JSX } from "react";
import { BosDurum, Yukleniyor } from "../components/Durumlar";
import { istek, sentetikKaynak } from "../data/kaynak";
import { ProfilSaglayici } from "../components/MusteriProfili";
import { Analitik } from "../modules/Analitik";
import { Asistan } from "../modules/Asistan";
import { Destek } from "../modules/Destek";
import { GenelBakis } from "../modules/GenelBakis";
import { Kafe } from "../modules/Kafe";
import { KatPlani } from "../modules/KatPlani";
import { ModulEkrani } from "../modules/ModulEkrani";
import { Musteriler } from "../modules/Musteriler";
import { Pazarlama } from "../modules/Pazarlama";
import { MODULLER, type Modul } from "../modules/moduller";
import { PazarlamaOzeti } from "../modules/PazarlamaOzeti";
import { Rezervasyonlar } from "../modules/Rezervasyonlar";
import { Tahmin } from "../modules/Tahmin";
import { VardiyaPanosu } from "../modules/VardiyaPanosu";
import { Acilis } from "../components/Acilis";
import { BildirimPaneli } from "./BildirimPaneli";
import { bildirimiKapat, useCanli } from "./canli";
import { useHareket, useMenuIzi } from "./hareket";
import { FiltreCubugu, FiltreSaglayici } from "./PanoFiltresi";
import { RolSaglayici, useRol } from "./RolSaglayici";
import { panoRolu, ROLLER, sunumRoluSec, rolVar, type Rol } from "./roller";
import { useYol } from "./useYol";
import { VeriSaglayici } from "./VeriSaglayici";

const GELISTIRME = import.meta.env.DEV;
const Bilesenler = GELISTIRME ? lazy(() => import("../modules/Bilesenler")) : null;
const VeriKalitesi = GELISTIRME ? lazy(() => import("../modules/VeriKalitesi")) : null;
const KatPlaniOnizleme = GELISTIRME ? lazy(() => import("../modules/KatPlani").then((m) => ({ default: m.KatPlani }))) : null;

/** Her rolün kendi ana panosu */
const ANA_PANO: Record<ReturnType<typeof panoRolu>, () => JSX.Element> = { sahip: GenelBakis, vardiya: VardiyaPanosu, pazarlama: PazarlamaOzeti };

function Ekran({ modul, rol }: { modul: Modul; rol: Rol }) {
  switch (modul.yol) {
    case "genel-bakis": { const Ana = ANA_PANO[panoRolu(rol)]; return <Ana />; }
    case "asistan": return <Asistan />;
    case "rezervasyonlar": return <Rezervasyonlar />;
    case "kat-plani": return <KatPlani />;
    case "kafe": return <Kafe />;
    case "tahmin": return <Tahmin />;
    case "pazarlama": return <Pazarlama />;
    case "analitik": return <Analitik />;
    case "musteriler": return <Musteriler />;
    case "destek": return <Destek />;
    default: return <ModulEkrani modul={modul} />;
  }
}

/** Menü simgeleri: 20 × 20 çizgi */
const SIMGE: Record<string, string> = {
  "genel-bakis": "M3 3h6v6H3zM11 3h6v4h-6zM11 9h6v8h-6zM3 11h6v6H3z",
  asistan: "M3 3h14v10h-7l-4 4v-4H3zM7 7h6M7 10h4",
  musteriler: "M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3.5 17c.6-3 3.2-4.5 6.5-4.5s5.9 1.5 6.5 4.5",
  rezervasyonlar: "M3 5h14v12H3zM3 8h14M7 3v4M13 3v4",
  "kat-plani": "M3 3h14v14H3zM3 10h7v7M10 3v4M13 10h4",
  kafe: "M4 7h10v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM14 8h1.5a2 2 0 0 1 0 4H14M7 2v2M11 2v2",
  tahmin: "M3 15l4-5 3 3 4-6 3 3M3 3v14h14",
  pazarlama: "M3 8v4h3l6 4V4L6 8zM15 7c1.3 1.6 1.3 4.4 0 6",
  destek: "M3 4h14v9H8l-4 3v-3H3z",
  analitik: "M3 17V9M8 17V4M13 17v-6M18 17V7",
};

/** Menü, tabloya göre değil işe göre gruplanır; rolün göremediği ekran ve boş kalan grup çıkmaz */
const GRUPLAR: { ad: string | null; ekranlar: readonly string[] }[] = [
  { ad: null, ekranlar: ["genel-bakis"] },
  { ad: "Günlük işleyiş", ekranlar: ["rezervasyonlar", "kat-plani", "kafe", "tahmin"] },
  { ad: "Müşteri ilişkileri", ekranlar: ["musteriler", "destek", "pazarlama"] },
  { ad: "Analiz", ekranlar: ["analitik", "asistan"] },
];

function Bildirimler() {
  const { bildirimler: hepsi } = useCanli();
  const { bilgi } = useRol();
  // Rol, bildirimin götürdüğü ekranı göremiyorsa bildirim de çıkmaz (pazarlama sorumlusu)
  const bildirimler = hepsi.filter((b) => bilgi.ekranlar.includes(b.yol));
  return (
    <div className="bildirimler" role="status" aria-live="polite">
      {bildirimler.map((b) => (
        <div key={b.id} className="bildirim">
          <a href={`#/${b.yol}`} onClick={() => bildirimiKapat(b.id)}>{b.metin}</a>
          <button type="button" className="bildirim__kapat" aria-label="Bildirimi kapat" onClick={() => bildirimiKapat(b.id)}>×</button>
        </div>
      ))}
    </div>
  );
}

const cikis = () => istek("DELETE", "session").finally(() => window.location.reload());

export function Uygulama() {
  return (
    <RolSaglayici>
      <Kabuk />
    </RolSaglayici>
  );
}

function Kabuk() {
  const { rol, bilgi, gelistirme } = useRol();
  const yol = useYol() || MODULLER[0].yol;
  const tumu = MODULLER.find((m) => m.yol === yol);
  // Rolün göremediği ekran adresle açılmak istenirse "yetki yok" görünür
  const yetkisiz = tumu !== undefined && !bilgi.ekranlar.includes(tumu.yol);
  const modul = tumu && !yetkisiz ? (tumu.yol === "genel-bakis" ? { ...tumu, ad: bilgi.anaSayfa, soru: bilgi.soru } : tumu) : undefined;
  const menu = bilgi.ekranlar.map((y) => MODULLER.find((m) => m.yol === y)!).map((m) => (m.yol === "genel-bakis" ? { ...m, ad: bilgi.anaSayfa } : m));
  const bilesenler = Bilesenler !== null && yol === "bilesenler";
  const veriKalitesi = VeriKalitesi !== null && yol === "veri-kalitesi";
  const katOnizleme = KatPlaniOnizleme !== null && yol === "kat-plani-onizleme";
  const baslik = modul?.ad ?? (yetkisiz ? tumu.ad : bilesenler ? "Bileşenler" : veriKalitesi ? "Veri Kalitesi" : katOnizleme ? "Kat Planı (sentetik önizleme)" : "Sayfa bulunamadı");

  const [menuAcik, setMenuAcik] = useState(false);
  const menuDugme = useRef<HTMLButtonElement>(null);
  const baslikRef = useRef<HTMLHeadingElement>(null);
  const oncekiYol = useRef(yol);
  const nav = useRef<HTMLElement>(null);
  const iz = useMenuIzi(nav, yol);
  useHareket();

  // Ekran değişince: sekme adı, kaydırma ve odak yeni ekrana geçer
  useEffect(() => {
    document.title = `${baslik} | BASE CRM`;
    if (oncekiYol.current === yol) return;
    oncekiYol.current = yol;
    setMenuAcik(false);
    window.scrollTo(0, 0);
    baslikRef.current?.focus();
  }, [yol, baslik]);

  // Mobil menü: Esc kapatır ve odağı düğmeye verir; ekran genişleyince durum sıfırlanır
  useEffect(() => {
    if (!menuAcik) return;
    const tus = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuAcik(false);
      menuDugme.current?.focus();
    };
    const genis = window.matchMedia("(min-width: 901px)");
    const genisledi = () => setMenuAcik(false);
    document.addEventListener("keydown", tus);
    genis.addEventListener("change", genisledi);
    return () => {
      document.removeEventListener("keydown", tus);
      genis.removeEventListener("change", genisledi);
    };
  }, [menuAcik]);

  const canli = useCanli();
  const rozet: Record<string, number> = { rezervasyonlar: canli.rezervasyon, destek: canli.destek };
  const baglanti = (hedef: string, ad: string) => (
    <a href={`#/${hedef}`} aria-current={yol === hedef ? "page" : undefined} onClick={() => setMenuAcik(false)}>
      {SIMGE[hedef] && <svg className="menu__simge" viewBox="0 0 20 20" aria-hidden="true"><path d={SIMGE[hedef]} /></svg>}
      <span>{ad}</span>
      {(rozet[hedef] ?? 0) > 0 && <span key={rozet[hedef]} className="menu__rozet">{rozet[hedef]}<span className="gorunmez"> {hedef === "destek" ? "açık site mesajı" : "onay bekleyen site rezervasyonu"}</span></span>}
    </a>
  );

  return (
    <div className="kabuk">
      <button type="button" className="atla" onClick={() => baslikRef.current?.focus()}>
        İçeriğe geç
      </button>
      <header className="yan">
        <div className="yan__ust">
          <a className="yan__logo" href={`#/${MODULLER[0].yol}`}>
            <img src="./base-logo.png" width="926" height="219" alt={`BASE CRM, ${bilgi.anaSayfa}`} />
          </a>
          <button
            ref={menuDugme}
            type="button"
            className="yan__dugme"
            aria-expanded={menuAcik}
            aria-controls="ana-menu"
            onClick={() => setMenuAcik((a) => !a)}
          >
            {menuAcik ? "Kapat" : "Menü"}
          </button>
        </div>
        <nav ref={nav} id="ana-menu" className="menu" data-acik={menuAcik || undefined} aria-label="Ana menü">
          {iz && <span className="menu__iz" aria-hidden="true" style={{ height: iz.boy, transform: `translateY(${iz.ust}px)` }} />}
          {GRUPLAR.map((g) => ({ ...g, ogeler: menu.filter((m) => g.ekranlar.includes(m.yol)) })).filter((g) => g.ogeler.length > 0).map((g) => (
            <div key={g.ad ?? "ana"} className="menu__grup">
              {g.ad && <p id={`menu-${g.ekranlar[0]}`}>{g.ad}</p>}
              <ul aria-labelledby={g.ad ? `menu-${g.ekranlar[0]}` : undefined}>
                {g.ogeler.map((m) => <li key={m.yol}>{baglanti(m.yol, m.ad)}</li>)}
              </ul>
            </div>
          ))}
          <div className="menu__rol">
            {gelistirme ? (
              <>
                <label htmlFor="sunum-rolu">Rol (sunum)</label>
                <select id="sunum-rolu" value={rol} onChange={(e) => { if (rolVar(e.target.value)) { sunumRoluSec(e.target.value); window.location.reload(); } }}>
                  {Object.entries(ROLLER).map(([r, b]) => <option key={r} value={r}>{b.ad}</option>)}
                </select>
                <small>Giriş kapalı: rol yalnız geliştirmede buradan seçilir.</small>
              </>
            ) : (
              <p><small>Giriş yapan</small>{bilgi.ad}</p>
            )}
            {rol === "demo" && <small>Yalnız sentetik kayıtlar görünür; siteden gelenler gizlidir. Değişiklik yapılamaz.</small>}
          </div>
          <button type="button" className="menu__cikis" onClick={() => void cikis()}>Çıkış yap</button>
          {GELISTIRME && (
            <div className="menu__gelistirme">
              {baglanti("bilesenler", "Bileşenler (geliştirme)")}
              {baglanti("veri-kalitesi", "Veri Kalitesi (geliştirme)")}
              {baglanti("kat-plani-onizleme", "Kat Planı, sentetik (geliştirme)")}
            </div>
          )}
        </nav>
      </header>

      <main className="icerik" data-sayfa={yol} inert={menuAcik}>
        <div className="icerik__ust">
          <div key={yol} className="icerik__baslik">
            <h1 ref={baslikRef} tabIndex={-1}>{baslik}</h1>
            {modul && <p>{modul.soru}</p>}
            {veriKalitesi && <p>Sentetik kayıtlar yazılı kurallara uyuyor mu?</p>}
          </div>
          <BildirimPaneli />
        </div>
        {modul && (
          <FiltreSaglayici>
            <FiltreCubugu ekran={modul.yol === "genel-bakis" && panoRolu(rol) !== "sahip" ? `ana-${rol}` : modul.yol} />
            <VeriSaglayici>
              <ProfilSaglayici>
                <Ekran modul={modul} rol={rol} />
              </ProfilSaglayici>
            </VeriSaglayici>
          </FiltreSaglayici>
        )}
        {veriKalitesi && VeriKalitesi && (
          <VeriSaglayici kaynak={sentetikKaynak}>
            <Suspense fallback={<Yukleniyor />}>
              <VeriKalitesi />
            </Suspense>
          </VeriSaglayici>
        )}
        {katOnizleme && KatPlaniOnizleme && (
          <VeriSaglayici kaynak={sentetikKaynak}>
            <Suspense fallback={<Yukleniyor />}>
              <KatPlaniOnizleme />
            </Suspense>
          </VeriSaglayici>
        )}
        {bilesenler && Bilesenler && (
          <Suspense fallback={<Yukleniyor />}>
            <Bilesenler />
          </Suspense>
        )}
        {yetkisiz && (
          <BosDurum baslik="Bu ekran senin rolüne kapalı">
            {bilgi.ad} rolü bu ekranı göremez. <a href={`#/${MODULLER[0].yol}`}>{bilgi.anaSayfa} ekranına dön</a>
          </BosDurum>
        )}
        {!modul && !yetkisiz && !bilesenler && !veriKalitesi && !katOnizleme && (
          <BosDurum baslik="Bu adreste bir ekran yok">
            <a href={`#/${MODULLER[0].yol}`}>{bilgi.anaSayfa} ekranına dön</a>
          </BosDurum>
        )}
      </main>
      <Bildirimler />
      <Acilis />
    </div>
  );
}
