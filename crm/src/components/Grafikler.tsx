import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { eksen } from "../domain/bicim";

export interface Seri {
  ad: string;
  /** --seri-1 ya da --seri-2; en çok iki seri */
  renk: 1 | 2;
}
export interface SutunGrubu {
  anahtar: string;
  kisa: string;
  uzun: string;
  degerler: number[];
  /** Seçimin dışında kalan grup açık renkte çizilir */
  soluk?: boolean;
}

interface SutunOzellikleri {
  ad: string;
  seriler: Seri[];
  gruplar: SutunGrubu[];
  bicim: (x: number) => string;
  eksenBicimi?: (x: number) => string;
}

/** Aylık dikey çubuklar. Fare, dokunma ya da ok tuşlarıyla bir ay seçilince değerleri görünür. */
export function SutunGrafik({ ad, seriler, gruplar, bicim, eksenBicimi = bicim }: SutunOzellikleri) {
  const [secili, setSecili] = useState<number | null>(null);
  const hepsi = gruplar.flatMap((g) => g.degerler);
  const enYuksek = Math.max(...hepsi);
  // En yüksek değer birden çok grupta varsa yazı yalnız ilkinde çıkar, üst üste binmez
  const enYuksekSira = gruplar.findIndex((g) => g.degerler.includes(enYuksek));
  const cizgiler = eksen(Math.min(...hepsi), enYuksek);
  const alt = cizgiler[0]!;
  const boy = cizgiler.at(-1)! - alt;
  const konum = (x: number) => `${((x - alt) / boy) * 100}%`;
  const enUzunEtiket = cizgiler.map(eksenBicimi).reduce((a, b) => (b.length > a.length ? b : a));
  const aktif = secili === null ? undefined : gruplar[secili];
  const yer = secili === null ? 0 : ((secili + 0.5) / gruplar.length) * 100;

  const isaretle = (e: PointerEvent<HTMLDivElement>) => {
    const k = e.currentTarget.getBoundingClientRect();
    setSecili(Math.min(gruplar.length - 1, Math.max(0, Math.floor(((e.clientX - k.left) / k.width) * gruplar.length))));
  };
  const tus = (e: KeyboardEvent) => {
    const son = gruplar.length - 1;
    const hedefler: Record<string, number | null> = {
      ArrowRight: aktif ? Math.min(son, secili! + 1) : 0,
      ArrowLeft: aktif ? Math.max(0, secili! - 1) : son,
      Home: 0,
      End: son,
      Escape: null,
    };
    if (!(e.key in hedefler)) return;
    e.preventDefault();
    setSecili(hedefler[e.key]!);
  };

  return (
    <div className="sutunlar">
      {seriler.length > 1 && (
        <ul className="renkler">
          {seriler.map((s) => (
            <li key={s.ad}><span className={`seri-${s.renk}`} />{s.ad}</li>
          ))}
        </ul>
      )}
      <div className="sutunlar__govde">
        <div className="sutunlar__eksen" aria-hidden="true">
          {cizgiler.map((c) => <span key={c} style={{ bottom: konum(c) }}>{eksenBicimi(c)}</span>)}
          {/* Görünmez ölçü: eksen sütunu en uzun etiket kadar geniş olur */}
          <b className="sutunlar__olcu">{enUzunEtiket}</b>
        </div>
        <div
          className="sutunlar__alan"
          role="group"
          tabIndex={0}
          aria-label={`${ad}. Aylar arasında sağ ve sol ok tuşlarıyla gezilir.`}
          onPointerMove={isaretle}
          onPointerDown={isaretle}
          onPointerLeave={(e) => { if (e.pointerType === "mouse") setSecili(null); }}
          onBlur={() => setSecili(null)}
          onKeyDown={tus}
        >
          {cizgiler.map((c) => <i key={c} className={c === 0 ? "cizgi cizgi--sifir" : "cizgi"} style={{ bottom: konum(c) }} />)}
          {gruplar.map((g, i) => (
            <div key={g.anahtar} className="sutunlar__grup" style={{ "--sira": i } as CSSProperties} data-aktif={g === aktif || undefined}>
              {g.degerler.map((d, j) => (
                <div key={seriler[j]!.ad} className="sutunlar__yer">
                  <i className={`cubuk seri-${seriler[j]!.renk}${d < 0 ? " cubuk--eksi" : ""}${g.soluk ? " cubuk--soluk" : ""}`} style={{ bottom: konum(Math.min(d, 0)), height: `${(Math.abs(d) / boy) * 100}%` }} />
                  {/* Az ayda her değer, çok ayda yalnız en yükseği yazılır; kenardaki ayda yazı içeri kayar */}
                  {!aktif && d > 0 && (gruplar.length <= 3 || (seriler.length === 1 && d === enYuksek && i === enYuksekSira)) && (
                    <span className="cubuk__deger" style={{ bottom: konum(d), transform: gruplar.length > 3 ? `translateX(-${((i + 0.5) / gruplar.length) * 100}%)` : undefined }}>{bicim(d)}</span>
                  )}
                </div>
              ))}
            </div>
          ))}
          {aktif && (
            <div className="balon" style={{ left: `${yer}%`, transform: `translateX(-${yer}%)` }}>
              <strong>{aktif.uzun}</strong>
              {seriler.map((s, j) => (
                <span key={s.ad}><i className={`seri-${s.renk}`} />{s.ad}: {bicim(aktif.degerler[j]!)}</span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className={gruplar.length > 6 ? "sutunlar__adlar sutunlar__adlar--sik" : "sutunlar__adlar"} aria-hidden="true">
        <b className="sutunlar__olcu">{enUzunEtiket}</b>
        <div>{gruplar.map((g) => <span key={g.anahtar}>{g.kisa}</span>)}</div>
      </div>
      <p className="gorunmez" aria-live="polite">
        {aktif && `${aktif.uzun}. ${seriler.map((s, j) => `${s.ad}: ${bicim(aktif.degerler[j]!)}`).join(", ")}`}
      </p>
    </div>
  );
}

export interface YatayCubuk {
  ad: string;
  deger: number;
  /** Çubuğun üstünde yazan değer */
  metin: string;
  ek?: string;
  adim?: 1 | 2 | 3 | 4;
}

/** Yatay çubuklar; her değer yazıyla da görünür. `enCok` verilirse çubuğun tamamı o değerdir ve boş kısım da çizilir. */
export function YatayGrafik({ ad, satirlar, enCok }: { ad: string; satirlar: YatayCubuk[]; enCok?: number }) {
  const ust = enCok ?? Math.max(1, ...satirlar.map((s) => s.deger));
  return (
    <ul className="yatay" aria-label={ad}>
      {satirlar.map((s) => (
        <li key={s.ad}>
          <span>{s.ad}</span>
          <span className="yatay__deger">{s.metin}</span>
          <span className={enCok === undefined ? "yatay__yol" : "yatay__yol yatay__yol--dolgu"} aria-hidden="true">
            <i className={s.adim ? `adim-${s.adim}` : "seri-1"} style={{ width: `${(Math.max(0, s.deger) / ust) * 100}%` }} />
          </span>
          {s.ek && <span className="yatay__ek">{s.ek}</span>}
        </li>
      ))}
    </ul>
  );
}
