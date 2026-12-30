import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { donemAdi } from "../domain/bicim";
import { hazirDonem, panoVerisi, PANO_BASI, PANO_BUGUN, type DonemSecimi, type PanoFiltresi, type PanoSegmenti, type PanoVerisi } from "../domain/pano";
import type { CrmVerisi } from "../domain/tipler";
import { useVeri } from "./VeriSaglayici";

/* Ekranların ortak filtresi: dönem ve müşteri segmenti. Ekran değişince seçim korunur. */

interface Durum {
  secim: DonemSecimi;
  bas: string;
  bit: string;
  segment: PanoSegmenti | null;
}
interface Baglam extends Durum {
  ayarla: (d: Partial<Durum>) => void;
}

const ANAHTAR = "base-crm-filtre";
const ilk = (): Durum => {
  try {
    const d = JSON.parse(sessionStorage.getItem(ANAHTAR) ?? "null") as Durum | null;
    if (d && d.bas && d.bit) {
      if (d.secim === "ozel") return d;
      // Hazır dönem bugüne göredir: dün saklanan "son 30 gün" bugün bir gün kayar
      const [bas, bit] = hazirDonem(d.secim);
      return { ...d, bas, bit };
    }
  } catch { /* bozuk kayıt: varsayılana dön */ }
  const [bas, bit] = hazirDonem("son30");
  return { secim: "son30", bas, bit, segment: null };
};

const FiltreBaglami = createContext<Baglam | null>(null);

export function FiltreSaglayici({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Durum>(ilk);
  useEffect(() => { sessionStorage.setItem(ANAHTAR, JSON.stringify(d)); }, [d]);
  const deger = useMemo(() => ({ ...d, ayarla: (x: Partial<Durum>) => setD((o) => ({ ...o, ...x })) }), [d]);
  return <FiltreBaglami value={deger}>{children}</FiltreBaglami>;
}

export function useFiltre(): Baglam & { filtre: PanoFiltresi } {
  const b = useContext(FiltreBaglami);
  if (b === null) throw new Error("useFiltre yalnız FiltreSaglayici içinde kullanılır");
  return { ...b, filtre: { bas: b.bas, bit: b.bit, segment: b.segment } };
}

const onbellek = new WeakMap<CrmVerisi, PanoVerisi>();
/** Kayıtların pano için birleştirilmiş hali; veri yenilenince bir kez yeniden kurulur. */
export function usePano(): PanoVerisi {
  const veri = useVeri();
  let p = onbellek.get(veri);
  if (!p) {
    p = panoVerisi(veri);
    onbellek.set(veri, p);
  }
  return p;
}

const SECIMLER: { deger: DonemSecimi; ad: string }[] = [
  { deger: "son7", ad: "Son 7 gün" },
  { deger: "son30", ad: "Son 30 gün" },
  { deger: "son90", ad: "Son 90 gün" },
  { deger: "ay", ad: "Bu ay" },
  { deger: "tum", ad: "Tüm dönem" },
  { deger: "ozel", ad: "Özel aralık" },
];

/** Ekran başına geçerli filtreler ve açıklama */
const EKRAN: Record<string, { tarih: boolean; segment: boolean; not?: string }> = {
  "genel-bakis": { tarih: true, segment: true },
  asistan: { tarih: true, segment: true, not: `Soruda başka bir dönem geçmezse asistan bu seçime göre cevap verir. Bugün ${donemAdi(PANO_BUGUN, PANO_BUGUN)}.` },
  musteriler: { tarih: false, segment: true, not: "Yıldızlar bütün geçmişten sayılır; burada yalnız segment seçimi geçerli." },
  rezervasyonlar: { tarih: true, segment: true, not: "Siteden gelen talepler tarihten bağımsız listelenir." },
  "kat-plani": { tarih: false, segment: false, not: "Kat planı kendi gün ve saat seçimini kullanır." },
  kafe: { tarih: true, segment: true },
  tahmin: { tarih: false, segment: false, not: "Tahmin bütün geçmişe bakar ve önümüzdeki 7 günü kapsar; dönem ve segment seçimi uygulanmaz." },
  pazarlama: { tarih: false, segment: false, not: "Her kampanya kendi yayın dönemi boyunca, bütün müşterilerle değerlendirilir." },
  destek: { tarih: true, segment: true, not: "Açık talep sayısı tarihten bağımsızdır." },
  // Rol panoları (işletme sahibininki "genel-bakis"); vardiya ve kafe panosu kendi gün seçimini kullanır
  "ana-pazarlama": { tarih: true, segment: true, not: "Risk listesi ve kampanyalar tarihten bağımsızdır." },
  analitik: { tarih: false, segment: true, not: `RFM ${donemAdi(PANO_BUGUN, PANO_BUGUN)} itibarıyla bütün geçmişe bakar; yalnız segment seçimi geçerli.` },
};

export function FiltreCubugu({ ekran }: { ekran: string }) {
  const f = useFiltre();
  const e = EKRAN[ekran];
  if (!e) return null;
  const sec = (secim: DonemSecimi) => {
    if (secim === "ozel") return f.ayarla({ secim });
    const [bas, bit] = hazirDonem(secim);
    f.ayarla({ secim, bas, bit });
  };
  const tarih = (alan: "bas" | "bit", deger: string) => {
    if (!deger) return;
    const x = { bas: f.bas, bit: f.bit, [alan]: deger };
    f.ayarla(x.bas <= x.bit ? { secim: "ozel", ...x } : { secim: "ozel", bas: x.bit, bit: x.bas });
  };
  // Süzgeci olmayan ekranda boş çubuk yerine yalnız açıklama görünür
  if (!e.tarih && !e.segment) return <p className="pano-filtre__not pano-filtre__not--tek">{e.not}</p>;
  return (
    <div className="pano-filtre" role="group" aria-label="Filtreler">
      {e.tarih && (
        <div className="pano-filtre__grup">
          <label htmlFor="f-donem">Dönem</label>
          <select id="f-donem" value={f.secim} onChange={(x) => sec(x.target.value as DonemSecimi)}>
            {SECIMLER.map((s) => <option key={s.deger} value={s.deger}>{s.ad}</option>)}
          </select>
          <input type="date" aria-label="Başlangıç tarihi" min={PANO_BASI} value={f.bas} onChange={(x) => tarih("bas", x.target.value)} />
          <span aria-hidden="true">–</span>
          <input type="date" aria-label="Bitiş tarihi" min={PANO_BASI} value={f.bit} onChange={(x) => tarih("bit", x.target.value)} />
          <span className="pano-filtre__yazi">{donemAdi(f.bas, f.bit)} {f.bit.slice(0, 4)}</span>
        </div>
      )}
      {e.segment && (
        <div className="pano-filtre__grup" role="group" aria-label="Müşteri segmenti">
          <span className="pano-filtre__ad">Segment</span>
          {([null, "Öğrenci", "Çalışan"] as const).map((s) => (
            <button key={s ?? "hepsi"} type="button" className="hap" aria-pressed={f.segment === s} onClick={() => f.ayarla({ segment: s })}>
              {s === null ? "Tümü" : s === "Öğrenci" ? "Öğrenciler" : "Çalışanlar"}
            </button>
          ))}
        </div>
      )}
      {e.not && <p className="pano-filtre__not">{e.not}</p>}
    </div>
  );
}
