import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { RfmHucresi } from "../domain/analitik";
import { sayi, tl } from "../domain/bicim";

/*
 * RFM haritasının 3B görünümü: zemin R × F ızgarası, çubuk yüksekliği müşteri sayısı,
 * çubuk rengi ortalama harcama (M). Yalnız CSS 3B dönüşümleri; ek kütüphane yok.
 * Sahne fareyle sürüklenerek ya da düğmelerle döndürülür. Aynı bilgi tablo görünümünde de var.
 */

const ADIM = 15;
const EN_YUKSEK = 150;

export function Rfm3B({ hucreler }: { hucreler: readonly RfmHucresi[] }) {
  const [don, setDon] = useState(-35);
  const [egim, setEgim] = useState(58);
  const [secili, setSecili] = useState<RfmHucresi | null>(null);
  const surukle = useRef<{ x: number; y: number; don: number; egim: number } | null>(null);
  const enCok = Math.max(1, ...hucreler.map((h) => h.kisi));
  const enPahali = Math.max(1, ...hucreler.map((h) => h.ortalama));
  const enKalabalik = hucreler.reduce((a, b) => (b.kisi > a.kisi ? b : a), hucreler[0]!);

  const bas = (e: PointerEvent<HTMLDivElement>) => {
    surukle.current = { x: e.clientX, y: e.clientY, don, egim };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const tasi = (e: PointerEvent<HTMLDivElement>) => {
    const s = surukle.current;
    if (!s) return;
    setDon(s.don + (e.clientX - s.x) * 0.4);
    setEgim(Math.min(80, Math.max(20, s.egim - (e.clientY - s.y) * 0.3)));
  };
  const birak = () => { surukle.current = null; };

  return (
    <div className="rfm3b">
      <div className="rfm3b__araclar">
        <button type="button" className="dugme dugme--ikincil" onClick={() => setDon((d) => d - ADIM)}>Sola çevir</button>
        <button type="button" className="dugme dugme--ikincil" onClick={() => setDon((d) => d + ADIM)}>Sağa çevir</button>
        <button type="button" className="dugme dugme--ikincil" onClick={() => { setDon(-35); setEgim(58); }}>Başa al</button>
        <span className="rfm3b__lejant" aria-hidden="true">
          Renk: ortalama harcama <i data-ton="az" /> az <i data-ton="cok" /> çok
        </span>
      </div>
      <div
        className="rfm3b__sahne"
        role="img"
        aria-label={`RFM haritası, 3B çubuklar. Çubuk yüksekliği müşteri sayısı, rengi ortalama harcama. En kalabalık hücre R${enKalabalik.r} F${enKalabalik.f}: ${sayi(enKalabalik.kisi)} müşteri. Ayrıntılar tablo görünümünde.`}
        onPointerDown={bas}
        onPointerMove={tasi}
        onPointerUp={birak}
        onPointerCancel={birak}
      >
        <div className="rfm3b__zemin" style={{ transform: `rotateX(${egim}deg) rotateZ(${don}deg)` }}>
          {hucreler.map((h) => {
            const yukseklik = Math.max(3, Math.round((h.kisi / enCok) * EN_YUKSEK));
            const ton = h.kisi === 0 ? 0 : 30 + Math.round((h.ortalama / enPahali) * 70);
            return (
              <div
                key={`${h.r}-${h.f}`}
                className="rfm3b__hucre"
                style={{ gridColumn: h.r + 1, gridRow: 6 - h.f, "--h": `${yukseklik}px`, "--ton": `${ton}%`, "--sira": h.r + h.f } as CSSProperties}
                data-bos={h.kisi === 0 || undefined}
                data-secili={secili === h || undefined}
                onPointerEnter={() => setSecili(h)}
                onPointerLeave={() => setSecili((s) => (s === h ? null : s))}
              >
                <div className="rfm3b__cubuk">
                  <i data-yuz="arka" /><i data-yuz="sol" /><i data-yuz="sag" /><i data-yuz="on" />
                  <i data-yuz="ust"><b>{sayi(h.kisi)}</b></i>
                </div>
              </div>
            );
          })}
          {[1, 2, 3, 4, 5].map((r) => <span key={`r${r}`} className="rfm3b__eksen" style={{ gridColumn: r + 1, gridRow: 6 }}>R{r}</span>)}
          {[5, 4, 3, 2, 1].map((f) => <span key={`f${f}`} className="rfm3b__eksen" style={{ gridColumn: 1, gridRow: 6 - f }}>F{f}</span>)}
        </div>
      </div>
      <p className="rfm3b__bilgi" aria-live="polite">
        {secili
          ? `R${secili.r} F${secili.f}: ${sayi(secili.kisi)} müşteri, ortalama harcama ${tl(secili.ortalama)}`
          : "Bir çubuğun üstüne gelin. Sahneyi sürükleyerek döndürebilirsiniz. R: yenilik (5 en yeni), F: sıklık (5 en sık)."}
      </p>
    </div>
  );
}
