import { useState, type FormEvent } from "react";
import { useIslem, useVeri } from "../app/VeriSaglayici";
import { sayi } from "../domain/bicim";
import { ICECEKLER, YILDIZ_HAKKI } from "../domain/yildiz";
import { Filtre } from "./Form";
import { Modal } from "./Modal";

/** Sıradaki içeceğe kaç yıldız kaldığı */
export function Ilerleme({ dolu }: { dolu: number }) {
  return (
    <span className="ilerleme">
      <span className="yildizlar" role="img" aria-label={`Sıradaki içeceğe ${YILDIZ_HAKKI - dolu} saat`}>
        <span aria-hidden="true">{"★".repeat(dolu)}<i>{"☆".repeat(YILDIZ_HAKKI - dolu)}</i></span>
      </span>
      <small>{YILDIZ_HAKKI - dolu} saat kaldı</small>
    </span>
  );
}

export interface IcecekHakki {
  id: string;
  ad: string;
  bekleyen: number;
}

/** İkram içeceği verme penceresi; müşteri seçilince açılır. Müşteriler ekranı kullanır. */
export function IcecekPenceresi({ musteri, kapat }: { musteri: IcecekHakki | null; kapat: () => void }) {
  const veri = useVeri();
  const { kaydet, mesgul, hata } = useIslem();
  const [icecek, setIcecek] = useState(ICECEKLER[0]!);
  const icecekler = veri.services.filter((h) => ICECEKLER.includes(h.ServiceID) && h.Active);
  const ver = async (e: FormEvent) => {
    e.preventDefault();
    if (await kaydet("POST", "crm/rewards", { musteri: musteri!.id, icecek })) kapat();
  };
  return (
    <Modal acik={musteri !== null} baslik="İçecek ver" kapat={kapat}>
      {musteri && (
        <form className="yigin" onSubmit={(e) => void ver(e)}>
          <p>{musteri.ad} için {sayi(musteri.bekleyen)} içecek hakkı var. Bu işlem bir hakkı kullanır ve geri alınamaz.</p>
          <Filtre etiket="İçecek" deger={icecek} degisti={setIcecek} secenekler={icecekler.map((h) => ({ deger: h.ServiceID, etiket: h.ServiceName }))} />
          {hata && <p className="alan__hata" role="alert">{hata}</p>}
          <button type="submit" className="dugme" aria-disabled={mesgul}>İçeceği ver</button>
        </form>
      )}
    </Modal>
  );
}
