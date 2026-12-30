import { useState, type FormEvent } from "react";
import { useIslem } from "../app/VeriSaglayici";
import { Filtre, FormAlani } from "../components/Form";
import { MESAJ_DURUMLARI, type MesajDurumu } from "../domain/tipler";
import type { TalepSatiri } from "../domain/pano";
import { buyuk } from "./buyuk";

/** Kayıtlı destek talebinin sorumlusu ve çözüm durumu */
export function TalepFormu({ talep, bitti }: { talep: TalepSatiri; bitti: () => void }) {
  const { kaydet, mesgul, hata } = useIslem();
  const [durum, setDurum] = useState<MesajDurumu>(({ "Açık": "açık", "İşlemde": "işlemde", "Çözüldü": "çözüldü" } as const)[talep.durum]);
  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (await kaydet("PATCH", "crm/tickets", { id: talep.id, durum, sorumlu: new FormData(e.currentTarget).get("sorumlu") })) bitti();
  };
  return (
    <form className="kayit-formu" onSubmit={(e) => void gonder(e)}>
      <p>{talep.ad}, {talep.kategori}{talep.oncelik && `, ${talep.oncelik.toLocaleLowerCase("tr-TR")} öncelik`}</p>
      <Filtre etiket="Durum" deger={durum} degisti={setDurum} secenekler={MESAJ_DURUMLARI.map((d) => ({ deger: d, etiket: buyuk(d) }))} />
      <FormAlani etiket="Sorumlu" name="sorumlu" defaultValue={talep.sorumlu ?? ""} maxLength={80} ipucu="Taleple ilgilenen kişi" />
      {hata && <p className="alan__hata" role="alert">{hata}</p>}
      <button type="submit" className="dugme" aria-disabled={mesgul}>Kaydet</button>
    </form>
  );
}
