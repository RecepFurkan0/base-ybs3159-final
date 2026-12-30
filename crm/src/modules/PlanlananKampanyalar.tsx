import { useMemo, useState } from "react";
import { usePano } from "../app/PanoFiltresi";
import { useRol } from "../app/RolSaglayici";
import { iletisimKanali, KampanyaFormu } from "../components/KampanyaFormu";
import { KampanyaGonder } from "../components/KampanyaGonder";
import { Modal } from "../components/Modal";
import { VeriTablosu } from "../components/VeriTablosu";
import { donemAdi, sayi, tl } from "../domain/bicim";
import { gunu } from "../domain/kurallar";
import { epostaDurumu, planlananKampanyalar } from "../domain/pazarlama";
import { buyuk } from "./buyuk";

/** Panelden oluşturulan, henüz sonucu olmayan kampanyalar ve gidecekleri müşteri grubu */
export function PlanlananKampanyalar() {
  const v = usePano();
  const { bilgi } = useRol();
  const [form, setForm] = useState<string | null>(null);
  const [gonderilecek, setGonderilecek] = useState<string | null>(null);
  const [mesaj, setMesaj] = useState("");
  const bugun = gunu(new Date().toISOString());
  const l = useMemo(() => planlananKampanyalar(v).map((x) => ({ ...x, posta: x.kampanya.Channel === "e-posta" ? epostaDurumu(v, x.kampanya) : null })), [v]);
  const yollanan = l.find((x) => x.kampanya.CampaignID === gonderilecek)?.kampanya;
  const secili = l.find((x) => x.kampanya.CampaignID === form)?.kampanya;
  return (
    <section className="grafik grafik--genis" aria-labelledby="planlanan-baslik">
      <div className="kart-ust">
        <h3 id="planlanan-baslik" className="grafik__baslik">Planlanan kampanyalar</h3>
        {bilgi.kampanya && <button type="button" className="dugme" onClick={() => { setMesaj(""); setForm("yeni"); }}>Yeni kampanya</button>}
      </div>
      <p className="grafik__aciklama">Her kampanya bir müşteri grubuna bağlıdır; yalnız o kanalda izin verenler sayılır. Sonucu gelmeyen kampanya aşağıdaki maliyet ve gelir toplamlarına girmez.</p>
      <p className="basari" role="status">{mesaj}</p>
      <VeriTablosu aciklama="Planlanan kampanyalar" satirAnahtari={(x) => x.kampanya.CampaignID} satirlar={l}
        bosBaslik="Planlanan kampanya yok" bosMetin="Yeni kampanya ile bir müşteri grubuna kampanya hazırla."
        sutunlar={[
          { anahtar: "ad", baslik: "Kampanya", hucre: ({ kampanya: k }) => <div className="hucre-ad">{k.CampaignName}<div className="hucre-ek">{iletisimKanali(k.Channel)}</div></div> },
          { anahtar: "h", baslik: "Müşteri grubu", hucre: ({ kampanya: k }) => buyuk(k.TargetSegment ?? "Bütün müşteriler") },
          { anahtar: "k", baslik: "Gidebilecek kişi", sayi: true, hucre: (x) => <div className="tek-satir">{sayi(x.liste.hedef.length)}<div className="hucre-ek">{sayi(x.liste.izinsiz)} izinsiz çıkarıldı</div>{x.posta !== null && x.posta.gonderildi > 0 && <div className="hucre-ek">{sayi(x.posta.gonderildi)} kişiye gönderildi</div>}</div> },
          { anahtar: "d", baslik: "Dönem", hucre: ({ kampanya: k }) => <span className="tek-satir">{donemAdi(k.StartDate, k.EndDate)} {k.EndDate.slice(0, 4)}</span> },
          { anahtar: "b", baslik: "Bütçe", sayi: true, hucre: ({ kampanya: k }) => <span className="tek-satir">{tl(k.Budget)}</span> },
          { anahtar: "i", baslik: "İşlem", hucre: ({ kampanya: k, posta }) => bilgi.kampanya && (
            <div className="islemler">
              {posta && k.EndDate >= bugun && <button type="button" className="dugme" aria-label={`E-posta gönder: ${k.CampaignName}`} onClick={() => { setMesaj(""); setGonderilecek(k.CampaignID); }}>E-posta gönder</button>}
              {!(posta && posta.gonderildi + posta.belirsiz > 0) && <button type="button" className="dugme dugme--ikincil" aria-label={`Düzenle: ${k.CampaignName}`} onClick={() => { setMesaj(""); setForm(k.CampaignID); }}>Düzenle</button>}
            </div>
          ) },
        ]} />
      <Modal acik={form !== null} baslik={secili ? "Kampanyayı düzenle" : "Yeni kampanya"} kapat={() => setForm(null)}>
        {form !== null && <KampanyaFormu key={form} kampanya={secili} bitti={(ad, yeniEposta) => { setForm(null); setMesaj(yeniEposta ? `${ad} kaydedildi. E-posta, göndermeden kimseye gitmez.` : `${ad} kaydedildi.`); setGonderilecek(yeniEposta ?? null); }} />}
      </Modal>
      <Modal acik={yollanan !== undefined} baslik={`E-posta gönder: ${yollanan?.CampaignName ?? ""}`} kapat={() => setGonderilecek(null)}>
        {yollanan && <KampanyaGonder key={yollanan.CampaignID} kampanya={yollanan} kapat={() => setGonderilecek(null)} />}
      </Modal>
    </section>
  );
}
