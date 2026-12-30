import type { KeyboardEvent, ReactNode } from "react";
import { BAR, GIRIS, KABIN, KORIDOR, MASA, ODA12, ODA2, ODA4, ODA8, OFIS, SAG, WC } from "../domain/katOlculeri";
import type { Anlik, BirimAni } from "../domain/katPlani";

/* BASE'in kuşbakışı krokisi. Alanlar ara projedeki konseptten gelir: FOCUS sessiz çalışma masaları, PODS görüşme kabinleri,
   MEET toplantı odaları (2, 4, 8, 12 kişilik) ve REFRESH kahve barı.
   Yerleşim (Furkan, 2026-12-17): üstte koridora açılan 8 dört kişilik oda; solda karşılıklı 4 + 4 kabin; ortada FOCUS;
   sol alt köşede tuvaletler, yanlarında girişe doğru 4 iki kişilik oda; girişin çevresi boş; bar sağ altta;
   sağda 4 sekiz kişilik oda ve 12 kişilik oda (kapılar üst köşede), altında ofis ve depo. Her kapı salona ya da koridora açılır. */

interface Ozellikler {
  plan: Anlik;
  vurgu: string | null;
  etiket: (alan: string, u: number, x: BirimAni | null) => string;
  sec: (alan: string, u: number) => void;
  sayac: (alan: string) => string;
}


/** Ok tuşları grup içinde gezdirir; Enter ve boşluk birimi açar. */
function tus(e: KeyboardEvent<SVGGElement>) {
  const hedef = e.target as SVGGElement;
  if (hedef.dataset.birim === undefined) return;
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hedef.dispatchEvent(new MouseEvent("click", { bubbles: true })); return; }
  const l = [...e.currentTarget.querySelectorAll<SVGGElement>("[data-birim]")];
  const i = l.indexOf(hedef);
  const yeni = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key];
  if (yeni === undefined) return;
  e.preventDefault();
  const d = l[Math.max(0, Math.min(l.length - 1, yeni))]!;
  l.forEach((x) => x.setAttribute("tabindex", x === d ? "0" : "-1"));
  d.focus();
}

const Sandalye = ({ x, y, yon }: { x: number; y: number; yon: "ust" | "alt" | "sol" | "sag" }) => {
  const yatay = yon === "ust" || yon === "alt";
  return <rect className="kroki__sandalye" x={x - (yatay ? 8 : 6)} y={y - (yatay ? 6 : 8)} width={yatay ? 16 : 12} height={yatay ? 12 : 16} rx="4" />;
};

export function KatKrokisi({ plan, vurgu, etiket, sec, sayac }: Ozellikler) {
  /** Tıklanabilir birim: odak, durum ve vurgu buradan gelir */
  const birim = (alan: string, u: number, cocuk: ReactNode) => {
    const x = plan.alanlar.get(alan)?.[u] ?? null;
    return (
      <g
        key={`${alan}-${u}`} className="kroki__birim" data-birim="" data-durum={x?.durum} data-vurgu={x && vurgu === x.b.BookingID ? "" : undefined}
        role="button" tabIndex={u === 0 ? 0 : -1} aria-label={etiket(alan, u, x)} onClick={() => sec(alan, u)}
      >
        <title>{etiket(alan, u, x)}</title>
        {cocuk}
      </g>
    );
  };
  const grup = (ad: string, cocuk: ReactNode) => <g role="group" aria-label={ad} onKeyDown={tus}>{cocuk}</g>;

  return (
    <svg className="kroki" viewBox="0 0 1360 880" role="group" aria-label="BASE kat planı krokisi">
      <defs>
        <pattern id="kroki-tarama" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" className="kroki__tarama-zemin" />
          <rect width="3" height="8" className="kroki__tarama-cizgi" />
        </pattern>
        <pattern id="kroki-parke" width="60" height="14" patternUnits="userSpaceOnUse">
          <rect width="60" height="14" className="kroki__parke" />
          <path d="M0 13.5H60M30 0V14" className="kroki__parke-cizgi" />
        </pattern>
      </defs>

      {/* Zemin ve pencereler */}
      <rect x="80" y="60" width="1200" height="780" fill="url(#kroki-parke)" />
      <path className="kroki__pencere" d={`${Array.from({ length: 8 }, (_, i) => `M${ODA4.x + i * ODA4.g + 45} 60h60`).join("")}M1280 250v45M1280 430v45M1280 610v45M80 255v70M80 650v60M760 840h60`} />

      {/* Üstte 8 MEET odası, 4 kişilik; kapılar koridora açılır */}
      {grup(`MEET odaları, 4 kişilik, ${sayac("SP3")}`, Array.from({ length: 8 }, (_, u) => {
        const x = ODA4.x + u * ODA4.g;
        const cx = x + ODA4.g / 2;
        return birim("SP3", u, <>
          <rect className="kroki__alan kroki__alan--oda" x={x + 3} y={ODA4.y + 3} width={ODA4.g - 6} height={ODA4.h - 6} />
          <rect className="kroki__masa" x={cx - 24} y={ODA4.y + 46} width="48" height="22" rx="2" />
          <Sandalye x={cx - 12} y={ODA4.y + 34} yon="ust" /><Sandalye x={cx + 12} y={ODA4.y + 34} yon="ust" />
          <Sandalye x={cx - 12} y={ODA4.y + 80} yon="alt" /><Sandalye x={cx + 12} y={ODA4.y + 80} yon="alt" />
          <text className="kroki__no" x={x + 16} y={ODA4.y + 24} textAnchor="middle">{u + 1}</text>
        </>);
      }))}
      <path className="kroki__ic-duvar" d={`M80 ${KORIDOR.y}H1280${Array.from({ length: 7 }, (_, i) => `M${ODA4.x + (i + 1) * ODA4.g} 60V${KORIDOR.y}`).join("")}`} />
      {Array.from({ length: 8 }, (_, u) => <path key={u} className="kroki__kapi" d={`M${ODA4.x + u * ODA4.g + ODA4.g - 36} ${KORIDOR.y}h24a24 24 0 0 1 -24 24`} />)}
      <text className="kroki__yazi kroki__yazi--dis" x="680" y="42" textAnchor="middle">MEET odaları, 4 kişilik, {sayac("SP3")}</text>
      <text className="kroki__yazi kroki__yazi--koridor" x="680" y={KORIDOR.y + 34} textAnchor="middle">Koridor</text>

      {/* Solda 8 PODS kabini: 4 + 4, aradaki geçide bakan karşılıklı iki sıra */}
      {grup(`PODS kabinleri, ${sayac("SP1")}`, Array.from({ length: 8 }, (_, u) => {
        const sutun = Math.floor(u / 4);
        const x = KABIN.x[sutun]!;
        const y = KABIN.y + (u % 4) * KABIN.h;
        const solda = sutun === 0;
        return birim("SP1", u, <>
          <rect className="kroki__alan kroki__alan--oda" x={x + 2} y={y + 2} width={KABIN.g - 4} height={KABIN.h - 4} />
          <rect className="kroki__masa" x={solda ? x + 6 : x + KABIN.g - 22} y={y + 12} width="16" height="38" rx="2" />
          <Sandalye x={solda ? x + 34 : x + KABIN.g - 36} y={y + 31} yon={solda ? "sol" : "sag"} />
          <text className="kroki__no" x={solda ? x + KABIN.g - 16 : x + 16} y={y + 36} textAnchor="middle">{u + 1}</text>
        </>);
      }))}
      <path className="kroki__ic-duvar" d={KABIN.x.map((x) => `M${x} ${KABIN.y}h${KABIN.g}v${4 * KABIN.h}h${-KABIN.g}Z${[1, 2, 3].map((i) => `M${x} ${KABIN.y + i * KABIN.h}h${KABIN.g}`).join("")}`).join("")} />
      {Array.from({ length: 4 }, (_, i) => KABIN.y + i * KABIN.h + 8).map((y) => <g key={y}>
        <path className="kroki__kapi" d={`M${KABIN.x[0]! + KABIN.g} ${y}v20a20 20 0 0 0 20 -20`} />
        <path className="kroki__kapi" d={`M${KABIN.x[1]!} ${y}v20a20 20 0 0 1 -20 -20`} />
      </g>)}
      <text className="kroki__yazi kroki__yazi--dis" x="52" y={KABIN.y + 2 * KABIN.h} textAnchor="middle" transform={`rotate(-90 52 ${KABIN.y + 2 * KABIN.h})`}>PODS kabinleri, {sayac("SP1")}</text>

      {/* Ortada FOCUS: 5 masa, her birinde 10 + 10 koltuk */}
      {grup(`FOCUS sessiz çalışma, ${sayac("SP2")}`, MASA.y.map((y, m) => (
        <g key={m}>
          <rect className="kroki__masa" x={MASA.x} y={y - MASA.kalinlik / 2} width={MASA.g} height={MASA.kalinlik} rx="3" />
          {Array.from({ length: MASA.koltuk * 2 }, (_, k) => {
            const alt = k >= MASA.koltuk;
            const cx = MASA.x + 22 + (k % MASA.koltuk) * ((MASA.g - 44) / (MASA.koltuk - 1));
            const cy = y + (alt ? 1 : -1) * (MASA.kalinlik / 2 + 10);
            return birim("SP2", m * 20 + k, <><rect className="kroki__alan kroki__alan--koltuk" x={cx - 12} y={cy - 10} width="24" height="20" rx="5" /><Sandalye x={cx} y={cy} yon={alt ? "alt" : "ust"} /></>);
          })}
        </g>
      )))}
      <text className="kroki__yazi" x={MASA.x + MASA.g / 2} y="246" textAnchor="middle">FOCUS sessiz çalışma, {sayac("SP2")}</text>

      {/* Sağda 4 MEET odası (8 kişilik) ve 12 kişilik oda; kapılar salona açılır */}
      {grup(`MEET odaları, 8 kişilik, ${sayac("SP4")}`, Array.from({ length: 4 }, (_, u) => {
        const y = ODA8.y + u * ODA8.h;
        const cy = y + ODA8.h / 2;
        const cx = SAG.x + SAG.g / 2 + 10;
        return birim("SP4", u, <>
          <rect className="kroki__alan kroki__alan--oda" x={SAG.x + 3} y={y + 3} width={SAG.g - 6} height={ODA8.h - 6} />
          <rect className="kroki__masa" x={cx - 48} y={cy - 12} width="96" height="24" rx="2" />
          {[0, 1, 2, 3].map((i) => <Sandalye key={`u${i}`} x={cx - 36 + i * 24} y={cy - 22} yon="ust" />)}
          {[0, 1, 2, 3].map((i) => <Sandalye key={`a${i}`} x={cx - 36 + i * 24} y={cy + 22} yon="alt" />)}
          <text className="kroki__no" x={SAG.x + SAG.g - 14} y={y + 20} textAnchor="middle">{u + 1}</text>
        </>);
      }))}
      {grup(`MEET odası, 12 kişilik, ${sayac("SP6")}`, birim("SP6", 0, <>
        <rect className="kroki__alan kroki__alan--oda" x={SAG.x + 3} y={ODA12.y + 3} width={SAG.g - 6} height={ODA12.h - 6} />
        <rect className="kroki__masa" x={SAG.x + 25} y={ODA12.y + 48} width="150" height="24" rx="2" />
        {[0, 1, 2, 3, 4, 5].map((i) => <Sandalye key={`u${i}`} x={SAG.x + 40 + i * 24} y={ODA12.y + 38} yon="ust" />)}
        {[0, 1, 2, 3, 4, 5].map((i) => <Sandalye key={`a${i}`} x={SAG.x + 40 + i * 24} y={ODA12.y + 82} yon="alt" />)}
        <text className="kroki__no" x={SAG.x + 25} y={ODA12.y + 22}>12 kişilik</text>
      </>))}

      {/* Ofis ve depo: yalnız çalışanlar; barın arkasında */}
      <g aria-hidden="true">
        <rect className="kroki__wc" x={SAG.x} y={OFIS.y} width={SAG.g} height={840 - OFIS.y} />
        <text className="kroki__yazi" x={SAG.x + SAG.g / 2 + 12} y={OFIS.y + (840 - OFIS.y) / 2 + 5} textAnchor="middle">Ofis ve depo</text>
      </g>
      <path className="kroki__ic-duvar" d={`M${SAG.x} ${ODA8.y}H1280M${SAG.x} ${ODA8.y}V840${[1, 2, 3, 4].map((i) => `M${SAG.x} ${ODA8.y + i * ODA8.h}H1280`).join("")}M${SAG.x} ${OFIS.y}H1280`} />
      {/* Oda kapıları odanın üst köşesine yakın */}
      {[...Array.from({ length: 4 }, (_, u) => ODA8.y + u * ODA8.h + 8), ODA12.y + 8, OFIS.y + 10].map((y) => <path key={y} className="kroki__kapi" d={`M${SAG.x} ${y}v22a22 22 0 0 1 -22 -22`} />)}
      <text className="kroki__yazi kroki__yazi--dis" x="1316" y={ODA8.y + 2 * ODA8.h} textAnchor="middle" transform={`rotate(90 1316 ${ODA8.y + 2 * ODA8.h})`}>MEET odaları, 8 kişilik, {sayac("SP4")}</text>

      {/* Sol alt: köşede tuvaletler, yanlarında girişe doğru 4 MEET odası (2 kişilik); girişin çevresi boş */}
      {grup(`MEET odaları, 2 kişilik, ${sayac("SP5")}`, Array.from({ length: 4 }, (_, u) => {
        const x = ODA2.x + u * ODA2.g;
        const cx = x + ODA2.g / 2, cy = ODA2.y + ODA2.h / 2 + 10;
        return birim("SP5", u, <>
          <rect className="kroki__alan kroki__alan--oda" x={x + 3} y={ODA2.y + 3} width={ODA2.g - 6} height={ODA2.h - 6} />
          <rect className="kroki__masa" x={cx - 11} y={cy - 14} width="22" height="28" rx="2" />
          <Sandalye x={cx - 22} y={cy} yon="sol" /><Sandalye x={cx + 22} y={cy} yon="sag" />
          <text className="kroki__no" x={x + ODA2.g - 14} y={ODA2.y + 22} textAnchor="middle">{u + 1}</text>
        </>);
      }))}
      {/* Tuvaletler: sol alt köşe */}
      <g aria-hidden="true">
        {[0, 1].map((i) => <g key={i}>
          <rect className="kroki__wc" x={WC.x + i * WC.g} y={ODA2.y} width={WC.g} height={ODA2.h} />
          <text className="kroki__yazi" x={WC.x + i * WC.g + WC.g / 2} y={ODA2.y + 60} textAnchor="middle">WC</text>
        </g>)}
      </g>
      <path className="kroki__ic-duvar" d={`M${WC.x} ${ODA2.y}H${ODA2.x + 4 * ODA2.g}V840${[0, 1, 2, 3].map((i) => `M${ODA2.x + i * ODA2.g} ${ODA2.y}V840`).join("")}M${WC.x + WC.g} ${ODA2.y}V840`} />
      {[...Array.from({ length: 4 }, (_, u) => ODA2.x + u * ODA2.g + 8), WC.x + 6, WC.x + WC.g + 6].map((x) => <path key={x} className="kroki__kapi" d={`M${x} ${ODA2.y}h20a20 20 0 0 0 -20 -20`} />)}
      <text className="kroki__yazi kroki__yazi--dis" x={ODA2.x + 2 * ODA2.g} y="866" textAnchor="middle">MEET odaları, 2 kişilik, {sayac("SP5")}</text>

      {/* REFRESH kahve barı: sağ altta, personel bölümünün önünde ada */}
      <g aria-hidden="true">
        <rect className="kroki__bar-zemin" x={BAR.x} y={BAR.y} width={BAR.g} height={BAR.h} rx="4" />
        <path className="kroki__tezgah" d={`M${BAR.x - 12} ${BAR.y - 12}H${BAR.x + BAR.g + 12}V${BAR.y + 14}H${BAR.x + 14}V${BAR.y + BAR.h + 12}H${BAR.x - 12}Z`} />
        <rect className="kroki__makine" x={BAR.x + 55} y={BAR.y - 9} width="38" height="18" rx="3" />
        {[0, 1, 2, 3].map((i) => <circle key={`s${i}`} className="kroki__tabure" cx={BAR.x - 32} cy={BAR.y + 18 + i * 32} r="8" />)}
        <text className="kroki__yazi kroki__yazi--bar" x={BAR.x + BAR.g / 2 + 8} y={BAR.y + 64} textAnchor="middle">REFRESH</text>
        <text className="kroki__yazi kroki__yazi--bar" x={BAR.x + BAR.g / 2 + 8} y={BAR.y + 86} textAnchor="middle">kahve barı</text>
      </g>

      {/* Giriş: alt duvarın ortası */}
      <g aria-hidden="true">
        <path className="kroki__kapi" d={`M${GIRIS - 36} 840h28a28 28 0 0 0 -28 -28M${GIRIS + 36} 840h-28a28 28 0 0 1 28 -28`} />
        <text className="kroki__yazi kroki__yazi--dis" x={GIRIS} y="866" textAnchor="middle">Giriş</text>
      </g>
      <rect className="kroki__dis-duvar" x="80" y="60" width="1200" height="780" />
      <path className="kroki__giris-boslugu" d={`M${GIRIS - 34} 840H${GIRIS + 34}`} />
    </svg>
  );
}
