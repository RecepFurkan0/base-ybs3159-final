import { useEffect, useRef, useState } from "react";
import type { Anlik, BirimAni } from "../domain/katPlani";
import { kafeSahnesi, type Doluluk, type Sahne } from "./kafe3b/sahne";

interface Ozellikler {
  plan: Anlik;
  saat: number;
  vurgu: string | null;
  /** Yeni rezervasyonun kartta yazan metni */
  vurguMetni: string | null;
  secili: { alan: string; birim: number } | null;
  etiket: (alan: string, u: number, x: BirimAni | null) => string;
  sayac: (alan: string) => string;
  sec: (alan: string, u: number) => void;
  /** Birimde kaç kişi gösterileceği ve segmenti */
  kisi: (x: BirimAni) => { sayi: number; ogrenci: boolean };
  /** WebGL açılamazsa çağrılır; ekran 2B plana döner */
  olmadi: () => void;
}

const BOLGELER = [
  { id: "SP2", ad: "FOCUS" }, { id: "SP1", ad: "PODS" }, { id: "SP5", ad: "MEET 2 kişilik" }, { id: "SP3", ad: "MEET 4 kişilik" },
  { id: "SP4", ad: "MEET 8 kişilik" }, { id: "SP6", ad: "MEET 12 kişilik" }, { id: "bar", ad: "REFRESH" }, { id: "giris", ad: "Giriş" },
];
/** Kamera birime varınca ayrıntı açılır */
const UCUS = 750;

export default function Kafe3B({ plan, saat, vurgu, vurguMetni, secili, etiket, sayac, sec, kisi, olmadi }: Ozellikler) {
  const kap = useRef<HTMLDivElement>(null);
  const sahne = useRef<Sahne | null>(null);
  const etiketler = useRef(new Map<string, HTMLButtonElement>());
  const ipucu = useRef<HTMLParagraphElement>(null);
  const [donuyor, setDonuyor] = useState(false);
  const guncel = useRef({ plan, etiket, sec, olmadi });
  guncel.current = { plan, etiket, sec, olmadi };

  useEffect(() => {
    const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let zaman = 0;
    const tuval = kap.current!;
    try {
      sahne.current = kafeSahnesi(tuval, {
        tikla: (alan, u) => {
          sahne.current?.birimeBak(alan, u);
          window.clearTimeout(zaman);
          zaman = window.setTimeout(() => guncel.current.sec(alan, u), azHareket ? 0 : UCUS);
        },
        uzerinde: (b) => {
          const p = ipucu.current!;
          p.hidden = b === null;
          if (!b) return;
          p.textContent = guncel.current.etiket(b.alan, b.u, guncel.current.plan.alanlar.get(b.alan)?.[b.u] ?? null);
          p.style.transform = `translate(${Math.min(b.x + 14, tuval.clientWidth - p.offsetWidth - 8)}px, ${Math.max(8, b.y - p.offsetHeight - 12)}px)`;
        },
        etiket: (ad, x, y, gorunur) => {
          const e = etiketler.current.get(ad);
          if (!e) return;
          e.style.visibility = gorunur ? "" : "hidden";
          e.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        },
      }, azHareket);
    } catch (e) {
      console.warn("3B görünüm açılamadı", e);
      guncel.current.olmadi();
      return;
    }
    const kayip = () => guncel.current.olmadi();
    const c = tuval.querySelector("canvas")!;
    c.addEventListener("webglcontextlost", kayip);
    return () => { window.clearTimeout(zaman); c.removeEventListener("webglcontextlost", kayip); sahne.current?.yokEt(); sahne.current = null; };
  }, []);

  useEffect(() => {
    const l: Doluluk[] = [];
    for (const [alan, birimler] of plan.alanlar) birimler.forEach((x, u) => { if (x) { const k = kisi(x); l.push({ alan, u, rez: x.b.BookingID, durum: x.durum, kisi: k.sayi, ogrenci: k.ogrenci }); } });
    sahne.current?.guncelle(l, saat);
  }, [plan, saat, kisi]);
  // `plan` etkisinden sonra çalışır: yeni gelenin birimi o anda sahnededir
  useEffect(() => { if (vurgu) sahne.current?.karsila(vurgu); }, [vurgu]);

  const acikti = useRef(false);
  useEffect(() => {
    if (acikti.current && !secili) sahne.current?.bak("genel");
    acikti.current = secili !== null;
  }, [secili]);

  const bak = (ad: string) => { setDonuyor(false); sahne.current?.don(false); sahne.current?.bak(ad); };
  return (
    <div ref={kap} className="kafe3b" role="group" aria-label="BASE'in 3B kat planı">
      {BOLGELER.map((b) => (
        <button key={b.id} type="button" className="kafe3b__etiket" ref={(e) => { if (e) etiketler.current.set(b.id, e); else etiketler.current.delete(b.id); }} onClick={() => bak(b.id)}>
          {b.ad}{plan.alanlar.has(b.id) && <span>{sayac(b.id).replace(" dolu", "")}</span>}
        </button>
      ))}
      <p ref={ipucu} className="kafe3b__ipucu" aria-hidden="true" hidden />
      {vurguMetni && <div className="kafe3b__yeni"><strong>Siteden yeni rezervasyon</strong><span>{vurguMetni}</span></div>}
      <div className="kafe3b__kamera" role="group" aria-label="Kamera">
        <button type="button" onClick={() => bak("genel")}>Genel</button>
        <button type="button" onClick={() => bak("kus")}>Kuşbakışı</button>
        <button type="button" aria-pressed={donuyor} onClick={() => { sahne.current?.don(!donuyor); setDonuyor(!donuyor); }}>Döndür</button>
        <button type="button" aria-label="Yakınlaş" onClick={() => sahne.current?.yakinlas(0.75)}>+</button>
        <button type="button" aria-label="Uzaklaş" onClick={() => sahne.current?.yakinlas(1.33)}>−</button>
      </div>
    </div>
  );
}
