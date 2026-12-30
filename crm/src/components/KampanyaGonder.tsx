import { useState, type FormEvent } from "react";
import { usePano } from "../app/PanoFiltresi";
import { useIslem } from "../app/VeriSaglayici";
import { sayi } from "../domain/bicim";
import { epostaDurumu } from "../domain/pazarlama";
import type { Campaign } from "../domain/tipler";
import { FormAlani, MetinAlani } from "./Form";

/** Kampanyayı izin veren gerçek müşterilere e-postayla yollar; izinleri sunucu göndermeden önce yeniden denetler */
export function KampanyaGonder({ kampanya, kapat }: { kampanya: Campaign; kapat: () => void }) {
  const v = usePano();
  const { kaydet, mesgul, hata } = useIslem();
  const onceki = v.veri.campaignEmails.find((e) => e.CampaignID === kampanya.CampaignID);
  const [konu, setKonu] = useState(onceki?.Subject ?? kampanya.CampaignName);
  const [metin, setMetin] = useState(onceki?.Body ?? "");
  const [denendi, setDenendi] = useState(false);
  const d = epostaDurumu(v, kampanya);
  const n = d.alicilar.length;

  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (metin.trim() !== "" && await kaydet("POST", "crm/mailings", { id: kampanya.CampaignID, konu, metin, kisiler: d.alicilar.slice(0, 500) })) setDenendi(true);
  };
  return (
    <form className="kayit-formu" onSubmit={(e) => void gonder(e)}>
      <p className="kitle" role="status">
        <strong>{n > 0 ? `${sayi(n)} kişiye gidecek.` : "Gönderilecek kişi yok."}</strong>
        {d.gonderildi > 0 && ` ${sayi(d.gonderildi)} kişiye gönderildi.`}
        {d.hatali > 0 && ` ${sayi(d.hatali)} kişiye gönderilemedi, yeniden denenecek.`}
        {d.belirsiz > 0 && ` ${sayi(d.belirsiz)} kişinin sonucu belli değil; iki kez gitmesin diye yeniden gönderilmez.`}
        {d.sentetik > 0 && ` Gruptaki ${sayi(d.sentetik)} izinli kişi örnek kayıttır, e-posta adresi yoktur.`}
      </p>
      {n > 0 && (
        <>
          <FormAlani etiket="Konu" value={konu} onChange={(e) => setKonu(e.target.value)} required maxLength={120} pattern=".*\S.*" autoComplete="off" />
          <MetinAlani etiket="Mesaj" value={metin} onChange={(e) => setMetin(e.target.value)} required minLength={2} maxLength={4000} rows={8}
            ipucu="Başına “Merhaba” ve kişinin adı, sonuna “BASE ekibi” ve listeden çıkma bağlantısı kendiliğinden eklenir." />
        </>
      )}
      {hata && <p className="alan__hata" role="alert">{hata}</p>}
      {n > 0
        ? <button type="submit" className="dugme" aria-disabled={mesgul}>{mesgul ? "Gönderiliyor" : denendi ? `Kalan ${sayi(n)} kişiye gönder` : `${sayi(n)} kişiye gönder`}</button>
        : <button type="button" className="dugme dugme--ikincil" onClick={kapat}>Kapat</button>}
      {n > 0 && <p className="alan__ipucu">Gönderilen e-posta geri alınamaz.</p>}
    </form>
  );
}
