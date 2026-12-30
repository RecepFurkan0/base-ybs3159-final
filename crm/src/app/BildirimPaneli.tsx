import { useMemo, useState } from "react";
import { BosDurum } from "../components/Durumlar";
import { Modal } from "../components/Modal";
import { anAdi } from "../domain/bicim";
import { bildirimListesi, yeniMi } from "../domain/bildirimler";
import { gunu } from "../domain/kurallar";
import { useCanli } from "./canli";
import { useRol } from "./RolSaglayici";

/** Nereye kadar görüldüğü bu tarayıcıda, rol başına saklanır. Depolama kapalıysa yalnız sayfa açıkken hatırlanır. */
const anahtar = (rol: string) => `base-crm-bildirim-goruldu-${rol}`;
const oku = (rol: string) => { try { return localStorage.getItem(anahtar(rol)); } catch { return null; } };
const yaz = (rol: string, an: string) => { try { localStorage.setItem(anahtar(rol), an); } catch { /* yukarıya bak */ } };

/** Sağ üstteki çan: görülmemiş bildirim sayısı ve son bildirimlerin paneli */
export function BildirimPaneli() {
  const { veri } = useCanli();
  const { rol, bilgi } = useRol();
  const [goruldu, setGoruldu] = useState(() => oku(rol));
  /** Panel açılırken neyin yeni olduğu; panel açık kaldıkça işaretler kaybolmasın */
  const [acilis, setAcilis] = useState<{ goruldu: string | null } | null>(null);
  const liste = useMemo(() => (veri ? bildirimListesi(veri, bilgi.ekranlar) : []), [veri, bilgi]);
  const yeni = liste.filter((b) => yeniMi(b, goruldu)).length;
  const bugun = gunu(new Date().toISOString());

  const isaretle = () => {
    const son = liste[0]?.zaman;
    if (son === undefined) return;
    setGoruldu(son);
    yaz(rol, son);
  };
  const kapat = () => { isaretle(); setAcilis(null); };
  return (
    <>
      <button type="button" className="can" aria-haspopup="dialog" aria-label={yeni > 0 ? `Bildirimler, ${yeni} yeni` : "Bildirimler"} onClick={() => { setAcilis({ goruldu }); isaretle(); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10zM10 19.5a2.2 2.2 0 0 0 4 0" /></svg>
        {yeni > 0 && <span className="can__sayi" aria-hidden="true">{yeni}</span>}
      </button>
      <Modal acik={acilis !== null} yan baslik="Bildirimler" kapat={kapat}>
        {acilis && (liste.length === 0
          ? <BosDurum baslik="Henüz bildirim yok">{bilgi.ekranlar.includes("destek") ? "Siteden rezervasyon ya da mesaj gelince burada görünür." : "Siteden kampanya listesine katılan olunca burada görünür."}</BosDurum>
          : (
            <ul className="can__liste">
              {liste.map((b) => (
                <li key={b.id}>
                  <a href={`#/${b.yol}`} data-yeni={yeniMi(b, acilis.goruldu) || undefined} onClick={kapat}>
                    <strong>{b.baslik}{yeniMi(b, acilis.goruldu) && <span className="gorunmez"> (yeni)</span>}</strong>
                    <span>{b.ayrinti}</span>
                    <small>{b.zaman.slice(0, 10) === bugun ? `Bugün, ${b.zaman.slice(11, 16).replace(":", ".")}` : anAdi(b.zaman)}{b.bekleyen && <b>{b.bekleyen}</b>}</small>
                  </a>
                </li>
              ))}
            </ul>
          ))}
      </Modal>
    </>
  );
}
