import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { eksen } from "../domain/bicim";

/** Kabın genişliği; grafik yeniden boyutlanınca çizim de uyar */
function useGenislik<T extends HTMLElement>(ilk = 640) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(ilk);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const g = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e!.contentRect.width))));
    g.observe(el);
    return () => g.disconnect();
  }, []);
  return [ref, w] as const;
}

export interface CizgiNoktasi {
  anahtar: string;
  /** Eksende yazan kısa ad */
  kisa: string;
  /** İpucunda yazan uzun ad */
  uzun: string;
  deger: number;
  /** İçi boş nokta: aralığın bir kısmı dönemin dışında */
  kismi?: boolean;
  not?: string;
}

/** Kıyas çizgisi: aynı noktalar için ikinci seri (ör. tahmin), kesikli çizilir */
export interface KarsiSeri {
  /** Ana serinin adı, lejantta */
  anaAd: string;
  ad: string;
  degerler: number[];
}

/** Zaman içinde değişim: çizgi ve altında hafif alan. Fare, dokunma ya da ok tuşlarıyla nokta seçilir. */
export function CizgiGrafik({ ad, noktalar, bicim, eksenBicimi = bicim, yukseklik = 240, karsi }: {
  ad: string; noktalar: CizgiNoktasi[]; bicim: (x: number) => string; eksenBicimi?: (x: number) => string; yukseklik?: number; karsi?: KarsiSeri;
}) {
  const [ref, W] = useGenislik<HTMLDivElement>();
  const [secili, setSecili] = useState<number | null>(null);
  if (noktalar.length === 0) return <p className="pano-bos">Bu dönemde kayıt yok.</p>;
  const cizgiler = eksen(0, Math.max(...noktalar.map((n) => n.deger), ...(karsi?.degerler ?? [])));
  const ust = cizgiler.at(-1)!;
  const sol = Math.max(...cizgiler.map((c) => eksenBicimi(c).length)) * 7.4 + 12;
  const m = { t: 12, r: 14, b: 28, l: sol };
  const H = yukseklik;
  const x = (i: number) => m.l + (noktalar.length === 1 ? (W - m.l - m.r) / 2 : (i / (noktalar.length - 1)) * (W - m.l - m.r));
  const y = (v: number) => H - m.b - (v / (ust || 1)) * (H - m.t - m.b);
  const yol = noktalar.map((n, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(n.deger).toFixed(1)}`).join("");
  const karsiYol = karsi ? karsi.degerler.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d).toFixed(1)}`).join("") : null;
  const alan = `${yol}L${x(noktalar.length - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;
  const adim = Math.max(1, Math.ceil(noktalar.length / Math.max(2, Math.floor((W - m.l) / 70))));
  const aktif = secili === null ? null : noktalar[secili]!;

  const isaretle = (e: PointerEvent<SVGRectElement>) => {
    const k = e.currentTarget.getBoundingClientRect();
    const oran = (e.clientX - k.left) / k.width;
    setSecili(Math.max(0, Math.min(noktalar.length - 1, Math.round(oran * (noktalar.length - 1)))));
  };
  const tus = (e: KeyboardEvent) => {
    const son = noktalar.length - 1;
    const h: Record<string, number | null> = { ArrowRight: secili === null ? 0 : Math.min(son, secili + 1), ArrowLeft: secili === null ? son : Math.max(0, secili - 1), Home: 0, End: son, Escape: null };
    if (!(e.key in h)) return;
    e.preventDefault();
    setSecili(h[e.key]!);
  };
  const balonSol = secili === null ? 0 : Math.min(Math.max(x(secili) - 80, 0), W - 170);

  return (
    <div ref={ref} className="cizgi-grafik" tabIndex={0} data-karsi={karsi ? "" : undefined} role="group" aria-label={`${ad}. Noktalar arasında sağ ve sol ok tuşlarıyla gezilir.`} onKeyDown={tus} onBlur={() => setSecili(null)}>
      {karsi && (
        <ul className="renkler pg-lejant">
          <li><span className="pg-lejant__ana" />{karsi.anaAd}</li>
          <li><span className="pg-lejant__karsi" />{karsi.ad}</li>
        </ul>
      )}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {cizgiler.map((c) => (
          <g key={c}>
            <line className="pg-izgara" x1={m.l} x2={W - m.r} y1={y(c)} y2={y(c)} />
            <text className="pg-eksen" x={m.l - 8} y={y(c)} dy="0.32em" textAnchor="end">{eksenBicimi(c)}</text>
          </g>
        ))}
        {noktalar.map((n, i) => i % adim === 0 && <text key={n.anahtar} className="pg-eksen" x={x(i)} y={H - 8} textAnchor="middle">{n.kisa}</text>)}
        {/* Veri değişince anahtar değişir ve çizgi baştan çizilir; yalnız genişlik değişince çizilmez */}
        <g key={noktalar.map((n) => n.deger).join()} className="pg-ciz">
        <path d={alan} className="pg-alan" />
        <path d={yol} className="pg-cizgi" />
        {karsiYol && <path d={karsiYol} className="pg-cizgi pg-cizgi--karsi" />}
        {noktalar.length <= 40 && noktalar.map((n, i) => <circle key={n.anahtar} cx={x(i)} cy={y(n.deger)} r={3.5} className={n.kismi ? "pg-nokta pg-nokta--bos" : "pg-nokta"} />)}
        </g>
        {aktif && <line className="pg-odak-cizgi" x1={x(secili!)} x2={x(secili!)} y1={m.t} y2={H - m.b} />}
        {aktif && <circle cx={x(secili!)} cy={y(aktif.deger)} r={5.5} className="pg-nokta pg-nokta--odak" />}
        <rect x={m.l} y={m.t} width={Math.max(0, W - m.l - m.r)} height={H - m.t - m.b} fill="transparent"
          onPointerMove={isaretle} onPointerDown={isaretle} onPointerLeave={(e) => { if (e.pointerType === "mouse") setSecili(null); }} />
      </svg>
      {aktif && (
        <div className="pg-balon" style={{ left: balonSol }}>
          <strong>{aktif.uzun}</strong>
          {karsi ? <>
            <span>{karsi.anaAd}: {bicim(aktif.deger)}</span>
            <span>{karsi.ad}: {bicim(karsi.degerler[secili!]!)}</span>
          </> : <span>{bicim(aktif.deger)}</span>}
          {aktif.not && <span className="pg-balon__not">{aktif.not}</span>}
        </div>
      )}
      <p className="gorunmez" aria-live="polite">{aktif && `${aktif.uzun}: ${karsi ? `${karsi.anaAd} ${bicim(aktif.deger)}, ${karsi.ad} ${bicim(karsi.degerler[secili!]!)}` : bicim(aktif.deger)}`}</p>
    </div>
  );
}

export interface Cubuk {
  ad: string;
  deger: number;
  metin: string;
  /** CSS rengi, ör. var(--seri-1) */
  renk?: string;
  ek?: string;
}

/** Yatay çubuklar; değer her çubuğun yanında yazar. Eksi değer sıfır çizgisinin soluna uzanır. */
export function Cubuklar({ ad, satirlar }: { ad: string; satirlar: Cubuk[] }) {
  if (satirlar.length === 0) return <p className="pano-bos">Bu seçimde kayıt yok.</p>;
  const enAz = Math.min(0, ...satirlar.map((s) => s.deger));
  const enCok = Math.max(0, ...satirlar.map((s) => s.deger));
  const boy = enCok - enAz || 1;
  const sifir = (-enAz / boy) * 100;
  return (
    <ul className="cubuklar" aria-label={ad}>
      {satirlar.map((s) => {
        const genislik = (Math.abs(s.deger) / boy) * 100;
        const stil: CSSProperties = { left: `${s.deger < 0 ? sifir - genislik : sifir}%`, width: `${Math.max(genislik, 0.4)}%`, background: s.renk ?? "var(--seri-1)" };
        return (
          <li key={s.ad}>
            <span className="cubuklar__ad">{s.ad}</span>
            <span className="cubuklar__yol" aria-hidden="true">
              {enAz < 0 && <b className="cubuklar__sifir" style={{ left: `${sifir}%` }} />}
              <i style={stil} data-eksi={s.deger < 0 ? "" : undefined} />
            </span>
            <span className="cubuklar__deger">{s.metin}{s.ek && <small>{s.ek}</small>}</span>
          </li>
        );
      })}
    </ul>
  );
}

export interface SeriTanimi {
  ad: string;
  renk: string;
}

/** Her satırda birkaç seri yan yana (gruplu) ya da üst üste (yığın) */
export function CokluCubuklar({ ad, seriler, satirlar, bicim, yigin = false }: {
  ad: string; seriler: SeriTanimi[]; satirlar: { ad: string; degerler: number[] }[]; bicim: (x: number) => string; yigin?: boolean;
}) {
  if (satirlar.length === 0) return <p className="pano-bos">Bu seçimde kayıt yok.</p>;
  const toplam = (d: number[]) => d.reduce((a, b) => a + b, 0);
  const ust = Math.max(1, ...satirlar.map((s) => (yigin ? toplam(s.degerler) : Math.max(...s.degerler))));
  return (
    <div>
      <ul className="renkler">
        {seriler.map((s) => <li key={s.ad}><span style={{ background: s.renk }} />{s.ad}</li>)}
      </ul>
      <ul className={yigin ? "cubuklar cubuklar--yigin" : "cubuklar cubuklar--grup"} aria-label={ad}>
        {satirlar.map((s) => (
          <li key={s.ad}>
            <span className="cubuklar__ad">{s.ad}</span>
            {yigin ? (
              <>
                <span className="cubuklar__yol" aria-hidden="true">
                  {s.degerler.map((d, j) => d > 0 && <i key={seriler[j]!.ad} className="cubuklar__parca" style={{ width: `${(d / ust) * 100}%`, background: seriler[j]!.renk }} />)}
                </span>
                <span className="cubuklar__deger">
                  {bicim(toplam(s.degerler))}
                  <small className="gorunmez">: {seriler.map((x, j) => `${x.ad} ${bicim(s.degerler[j]!)}`).join(", ")}</small>
                </span>
              </>
            ) : (
              <span className="cubuklar__seriler">
                {s.degerler.map((d, j) => (
                  <span key={seriler[j]!.ad} className="cubuklar__seri">
                    <span className="cubuklar__yol" aria-hidden="true"><i style={{ left: 0, width: `${Math.max((d / ust) * 100, 0.4)}%`, background: seriler[j]!.renk }} /></span>
                    <span className="cubuklar__deger"><span className="gorunmez">{seriler[j]!.ad}: </span>{bicim(d)}</span>
                  </span>
                ))}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface IsiSatiri {
  anahtar: string;
  ad: string;
  /** 24 saat, 0–1 */
  degerler: number[];
  /** Hücre ipucunda değerin yanına eklenen açıklama */
  not?: (saat: number) => string;
}

/** Gün × saat ısı haritası: tek renk, açıktan koyuya. Hücreye gelince ya da odaklanınca değer üstte yazar. */
export function IsiHaritasi({ ad, satirlar, bicim }: { ad: string; satirlar: IsiSatiri[]; bicim: (x: number) => string }) {
  const [secili, setSecili] = useState<[number, number] | null>(null);
  const enCok = Math.max(0.0001, ...satirlar.flatMap((s) => s.degerler));
  const saatAdi = (h: number) => `${String(h).padStart(2, "0")}.00–${String((h + 1) % 24).padStart(2, "0")}.00`;
  const aktif = secili && satirlar[secili[0]];
  const bilgi = aktif ? `${aktif.ad} ${saatAdi(secili![1])}: ${bicim(aktif.degerler[secili![1]]!)}${aktif.not ? `, ${aktif.not(secili![1])}` : ""}` : null;
  return (
    <div className="isi" role="group" aria-label={ad}>
      <div className="isi__ust">
        <p className="isi__bilgi" aria-live="polite">{bilgi ?? "Bir hücrenin üstüne gel ya da sekmeyle hücreye odaklan."}</p>
        <div className="isi__lejant" aria-hidden="true"><span>Boş</span><i /><span>{bicim(enCok)}</span></div>
      </div>
      <div className="isi__izgara" onPointerLeave={() => setSecili(null)}>
        <span />
        {Array.from({ length: 24 }, (_, h) => <span key={h} className="isi__saat" aria-hidden="true">{h % 3 === 0 ? String(h).padStart(2, "0") : ""}</span>)}
        {satirlar.map((s, i) => [
          <span key={`${s.anahtar}-ad`} className="isi__gun">{s.ad}</span>,
          ...s.degerler.map((d, h) => (
            <button key={`${s.anahtar}-${h}`} type="button" className="isi__hucre" style={{ "--ton": `${Math.round((d / enCok) * 100)}%`, "--sira": h + i } as CSSProperties}
              data-secili={secili?.[0] === i && secili[1] === h ? "" : undefined} aria-label={`${s.ad} ${saatAdi(h)}: ${bicim(d)}`}
              onPointerEnter={() => setSecili([i, h])} onFocus={() => setSecili([i, h])} onBlur={() => setSecili(null)} />
          )),
        ])}
      </div>
    </div>
  );
}
