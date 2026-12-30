import { useMemo, useState, type FormEvent } from "react";
import { usePano } from "../app/PanoFiltresi";
import { useIslem } from "../app/VeriSaglayici";
import { sayi } from "../domain/bicim";
import { gunu } from "../domain/kurallar";
import { gunEkle, RFM_SEGMENTLERI } from "../domain/pano";
import { hedefListe, hedefUyan } from "../domain/pazarlama";
import { ILETISIM_KANALLARI, MUSTERI_TIPLERI, type Campaign, type HedefSegment } from "../domain/tipler";
import { buyuk } from "../modules/buyuk";
import { Filtre, FormAlani } from "./Form";

export const iletisimKanali = (k: string) => (k.toLowerCase() === "sms" ? "SMS" : buyuk(k));

/** Kampanya oluşturma ve düzenleme: segment seçilince izinli kişi sayısı hemen görünür. Kaydetmek mesaj göndermez. */
export function KampanyaFormu({ kampanya, bitti }: { kampanya?: Campaign; bitti: (ad: string, yeniEposta?: string) => void }) {
  const v = usePano();
  const { kaydet, mesgul, hata } = useIslem();
  const bugun = gunu(new Date().toISOString());
  const [kanal, setKanal] = useState(kampanya?.Channel ?? "e-posta");
  const [hedef, setHedef] = useState<HedefSegment | "">(kampanya ? kampanya.TargetSegment ?? "" : "Risk altında");
  const [bas, setBas] = useState(kampanya?.StartDate ?? bugun);
  const l = useMemo(() => hedefListe(v.veri, hedefUyan(v, hedef || null), kanal), [v, hedef, kanal]);

  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const ad = String(f.get("ad")).trim();
    const govde = { ad, kanal, hedef, bas, bit: f.get("bit"), butce: Math.round(Number(f.get("butce")) * 100) };
    if (!kampanya) await kaydet<{ id: string }>("POST", "crm/campaigns", govde, ({ id }) => bitti(ad, kanal === "e-posta" ? id : undefined));
    else if (await kaydet("PATCH", "crm/campaigns", { ...govde, id: kampanya.CampaignID })) bitti(ad);
  };
  return (
    <form className="kayit-formu" onSubmit={(e) => void gonder(e)}>
      <FormAlani etiket="Kampanya adı" name="ad" required maxLength={80} pattern=".*\S.*" defaultValue={kampanya?.CampaignName ?? ""} autoComplete="off" />
      <Filtre etiket="Hedef müşteri grubu" deger={hedef} degisti={setHedef} secenekler={[
        { deger: "", etiket: "Bütün müşteriler" },
        ...RFM_SEGMENTLERI.map((s) => ({ deger: s, etiket: `Davranış: ${s}` })),
        ...MUSTERI_TIPLERI.map((s) => ({ deger: s, etiket: `Tip: ${buyuk(s)}` })),
      ]} />
      <Filtre etiket="Kanal" deger={kanal} degisti={setKanal} secenekler={ILETISIM_KANALLARI.map((k) => ({ deger: k, etiket: iletisimKanali(k) }))} />
      <p className="kitle" role="status"><strong>{sayi(l.hedef.length)} kişiye gidebilir.</strong> Grupta {sayi(l.segmentte)} müşteri var; {sayi(l.izinsiz)} kişi bu kanalda izin vermediği için çıkarıldı.</p>
      <div className="kayit-formu__iki">
        <FormAlani etiket="Başlangıç" type="date" value={bas} onChange={(e) => setBas(e.target.value)} required />
        <FormAlani etiket="Bitiş" name="bit" type="date" min={bas} defaultValue={kampanya?.EndDate ?? gunEkle(bugun, 14)} required />
      </div>
      <FormAlani etiket="Bütçe (TL)" name="butce" type="number" min={0} max={1_000_000} step={1} required defaultValue={kampanya ? kampanya.Budget / 100 : ""} />
      {hata && <p className="alan__hata" role="alert">{hata}</p>}
      <button type="submit" className="dugme" aria-disabled={mesgul}>{kampanya ? "Değişiklikleri kaydet" : kanal === "e-posta" ? "Oluştur ve mesajı yaz" : "Kampanyayı oluştur"}</button>
      <p className="alan__ipucu">{kampanya || kanal !== "e-posta" ? "Kaydetmek kimseye mesaj göndermez." : "Henüz kimseye e-posta gitmez. Sonraki adımda mesajı yazıp gönderirsin."}</p>
    </form>
  );
}
