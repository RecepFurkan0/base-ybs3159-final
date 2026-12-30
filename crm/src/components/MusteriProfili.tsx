import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { usePano } from "../app/PanoFiltresi";
import { useRol } from "../app/RolSaglayici";
import { anAdi, donemAdi, sayi, tl } from "../domain/bicim";
import { PANO_BUGUN, RFM_SEGMENTLERI, RISK_AKSIYONU } from "../domain/pano";
import { musteriProfili, type Profil } from "../domain/profil";
import { buyuk } from "../modules/buyuk";
import { DurumRozeti } from "./DurumRozeti";
import { Modal } from "./Modal";
import { MusteriFormu, NotFormu } from "./MusteriFormu";

const ProfilBaglami = createContext<(id: string) => void>(() => {});
const ADIM = 10;

/** Tablolarda müşteri adı: tıklayınca profil paneli açılır */
export function MusteriAdi({ id, ad }: { id: string; ad: string }) {
  const ac = useContext(ProfilBaglami);
  return <button type="button" className="musteri-adi" aria-haspopup="dialog" onClick={() => ac(id)}>{ad}</button>;
}

export function ProfilSaglayici({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(null);
  const v = usePano();
  const p = useMemo(() => (id === null ? null : musteriProfili(v, id)), [v, id]);
  return (
    <ProfilBaglami value={setId}>
      {children}
      <Modal yan acik={p !== null} baslik={p?.musteri.DisplayName ?? ""} kapat={() => setId(null)}>
        {p && <Icerik key={p.musteri.CustomerID} p={p} />}
      </Modal>
    </ProfilBaglami>
  );
}

function Icerik({ p }: { p: Profil }) {
  const { bilgi } = useRol();
  const [sinir, setSinir] = useState(ADIM);
  const [form, setForm] = useState<"duzenle" | "not" | null>(null);
  const [mesaj, setMesaj] = useState("");
  const ac = (f: "duzenle" | "not") => { setMesaj(""); setForm(form === f ? null : f); };
  const bitti = (m: string) => { setForm(null); setMesaj(m); };
  const { musteri: m, ozet, rfm, iletisim } = p;
  const aksiyon = rfm && RISK_AKSIYONU[rfm.rfm];
  return (
    <div className="profil">
      <p className="profil__kimlik">
        <span>{m.CustomerID} · {p.segment}</span>
        {rfm && <span className="rozet rozet--notr"><i className="seg-nokta" style={{ background: `var(--rfm-${RFM_SEGMENTLERI.indexOf(rfm.rfm) + 1})` }} />{rfm.rfm}</span>}
        {p.uyelikAdi && <DurumRozeti tur="olumlu">{p.uyelikAdi}</DurumRozeti>}
        {m.Status === "arşiv" && <DurumRozeti tur="notr">Arşiv</DurumRozeti>}
        {p.acikTalep > 0 && <DurumRozeti tur="uyari">{sayi(p.acikTalep)} açık talep</DurumRozeti>}
      </p>

      {bilgi.musteri && (
        <div className="profil__islem">
          <div className="islemler">
            <button type="button" className="dugme" aria-expanded={form === "not"} onClick={() => ac("not")}>Not ekle</button>
            <button type="button" className="dugme dugme--ikincil" aria-expanded={form === "duzenle"} onClick={() => ac("duzenle")}>Düzenle</button>
          </div>
          <p className="basari" role="status">{mesaj}</p>
          {form === "not" && <NotFormu musteri={m.CustomerID} bitti={() => bitti("Not kaydedildi, geçmişte görünüyor.")} />}
          {form === "duzenle" && <MusteriFormu musteri={m} iletisim={iletisim} bitti={() => bitti("Bilgiler kaydedildi.")} />}
        </div>
      )}

      <dl className="profil__sayilar">
        <div><dt>Ziyaret</dt><dd>{sayi(ozet.ziyaret)}</dd></div>
        {bilgi.para && <div><dt>Harcama</dt><dd>{tl(ozet.harcama)}</dd></div>}
        <div><dt>Son ziyaret</dt><dd>{ozet.sonZiyaret ? donemAdi(ozet.sonZiyaret, ozet.sonZiyaret) : "Henüz yok"}</dd></div>
        <div><dt>Bekleyen içecek</dt><dd>{sayi(ozet.bekleyen)}</dd></div>
      </dl>

      {aksiyon && <p className="profil__adim"><strong>Önerilen adım</strong>{aksiyon}. {donemAdi(PANO_BUGUN, PANO_BUGUN)} itibarıyla {sayi(rfm.gunOnce)} gündür gelmedi.</p>}

      <section>
        <h3>Bilgiler</h3>
        <dl className="profil__bilgi">
          {iletisim && <><dt>Telefon</dt><dd>{iletisim.Phone ? <a href={`tel:${iletisim.Phone.replace(/[^+\d]/g, "")}`}>{iletisim.Phone}</a> : "Verilmedi"}</dd><dt>E-posta</dt><dd><a href={`mailto:${iletisim.Email}`}>{iletisim.Email}</a></dd></>}
          <dt>Müşteri tipi</dt><dd>{buyuk(m.CustomerType)}</dd>
          <dt>Nereden geldi</dt><dd>{buyuk(m.AcquisitionChannel)}</dd>
          <dt>Kayıt tarihi</dt><dd>{anAdi(m.CreatedAt).split(",")[0]}</dd>
          <dt>Yıldız</dt><dd>{sayi(ozet.yildiz)}</dd>
          {p.izinler.length > 0 && <><dt>İletişim izni</dt><dd>{p.izinler.filter((x) => x.izinli).map((x) => (x.kanal === "sms" ? "SMS" : buyuk(x.kanal))).join(", ") || "Yok"}</dd></>}
        </dl>
      </section>

      <section>
        <h3>Geçmiş <span className="soluk-yazi">{sayi(p.olaylar.length)} kayıt</span></h3>
        {p.olaylar.length === 0 ? <p className="soluk-yazi">Bu müşterinin kaydı yok.</p> : (
          <ol className="profil__gecmis">
            {p.olaylar.slice(0, sinir).map((o) => (
              <li key={`${o.tur}-${o.id}`} data-tur={o.tur}>
                <div><strong>{o.baslik}</strong>{bilgi.para && o.tutar !== null && o.tutar !== 0 && <span className="tek-satir">{tl(o.tutar)}</span>}</div>
                <small>{anAdi(o.an)}{o.ayrinti && ` · ${o.ayrinti}`}</small>
              </li>
            ))}
          </ol>
        )}
        {p.olaylar.length > sinir && <button type="button" className="metin-dugme" onClick={() => setSinir((n) => n + ADIM)}>Daha eski kayıtları göster</button>}
      </section>
    </div>
  );
}
