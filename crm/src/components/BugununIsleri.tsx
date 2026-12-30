import { useMemo, useState } from "react";
import { usePano } from "../app/PanoFiltresi";
import { useRol } from "../app/RolSaglayici";
import { donemAdi } from "../domain/bicim";
import { bugununIsleri, ISLER_GUNU, type Is } from "../domain/isler";
import { useTahmin } from "../modules/Tahmin";

/** Taslağı panoya kopyalar; tarayıcı izin vermezse metin yine seçilebilir durur. */
function Taslak({ is }: { is: Is }) {
  const [durum, setDurum] = useState<"" | "tamam" | "hata">("");
  const t = is.taslak!;
  const kopyala = () => navigator.clipboard.writeText(t.metin).then(() => setDurum("tamam"), () => setDurum("hata"));
  return (
    <details className="isler__taslak">
      <summary>Mesaj taslağı</summary>
      <p><strong>Kime:</strong> {t.kime.join(", ")}</p>
      <blockquote>{t.metin}</blockquote>
      <button type="button" className="dugme dugme--ikincil" onClick={() => void kopyala()}>Taslağı kopyala</button>
      <span role="status" className="soluk-yazi"> {durum === "tamam" ? "Kopyalandı." : durum === "hata" ? "Kopyalanamadı; metni seçip kopyala." : ""}</span>
    </details>
  );
}

/** Rolün panosunun başında: kayıtlardan çıkan, sıralı ve gerekçeli en çok 5 iş */
export function BugununIsleri() {
  const v = usePano();
  const { rol } = useRol();
  const { m, hafta } = useTahmin();
  const isler = useMemo(() => bugununIsleri(v, m, hafta, rol), [v, m, hafta, rol]);
  if (isler.length === 0) return null;
  return (
    <section className="grafik grafik--genis isler" aria-labelledby="isler-baslik">
      <div className="kart-ust">
        <h3 id="isler-baslik" className="grafik__baslik">Bugünün işleri</h3>
        <span className="soluk-yazi">{donemAdi(ISLER_GUNU, ISLER_GUNU)} itibarıyla, önem sırasıyla</span>
      </div>
      <ol className="isler__liste">
        {isler.map((x) => (
          <li key={x.id} className="isler__is">
            <div className="isler__metin">
              <strong>{x.baslik}</strong>
              <p>{x.neden}</p>
            </div>
            <a className="isler__eylem" href={`#/${x.yol}`}>{x.eylem}</a>
            {x.taslak && <Taslak is={x} />}
          </li>
        ))}
      </ol>
    </section>
  );
}
