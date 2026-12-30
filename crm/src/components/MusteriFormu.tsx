import { useState, type FormEvent } from "react";
import { useIslem } from "../app/VeriSaglayici";
import { EDINIM_KANALLARI, ETKILESIM_KANALLARI, ETKILESIM_TURLERI, MUSTERI_DURUMLARI, MUSTERI_TIPLERI, type Contact, type Customer } from "../domain/tipler";
import { buyuk } from "../modules/buyuk";
import { Filtre, FormAlani, MetinAlani } from "./Form";

const secenek = <T extends string>(l: readonly T[]) => l.map((d) => ({ deger: d, etiket: buyuk(d) }));

interface Ozellikler {
  /** Verilmezse yeni müşteri eklenir */
  musteri?: Customer;
  iletisim?: Contact | null;
  bitti: (ad: string) => void;
}

/** Müşteri ekleme ve düzenleme. Sentetik müşteride iletişim bilgisi istenmez; gerçek kişide KVKK bilgilendirmesi gerekir. */
export function MusteriFormu({ musteri, iletisim, bitti }: Ozellikler) {
  const { kaydet, mesgul, hata } = useIslem();
  const [tip, setTip] = useState(musteri?.CustomerType ?? "öğrenci");
  const [kanal, setKanal] = useState(musteri?.AcquisitionChannel ?? "kapıdan");
  const [durum, setDurum] = useState(musteri?.Status ?? "aktif");
  const [email, setEmail] = useState(iletisim?.Email ?? "");
  const [telefon, setTelefon] = useState(iletisim?.Phone ?? "");
  const iletisimVar = email.trim() !== "" || telefon.trim() !== "" || Boolean(iletisim);

  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const ad = String(f.get("ad")).trim();
    const govde = { ad, tip, kanal, email, telefon, kvkk: f.get("kvkk") === "on" };
    if (await (musteri ? kaydet("PATCH", "crm/customers", { ...govde, id: musteri.CustomerID, durum }) : kaydet("POST", "crm/customers", govde))) bitti(ad);
  };
  return (
    <form className="kayit-formu" onSubmit={(e) => void gonder(e)}>
      <FormAlani etiket="Ad soyad" name="ad" required maxLength={80} pattern=".*\S.*" defaultValue={musteri?.DisplayName ?? ""} autoComplete="off" />
      <Filtre etiket="Müşteri tipi" deger={tip} degisti={setTip} secenekler={secenek(MUSTERI_TIPLERI)} />
      <Filtre etiket="Nereden geldi" deger={kanal} degisti={setKanal} secenekler={secenek(EDINIM_KANALLARI)} />
      {musteri && <Filtre etiket="Durum" deger={durum} degisti={setDurum} secenekler={secenek(MUSTERI_DURUMLARI)} />}
      {!musteri?.IsSynthetic && (
        <>
          <FormAlani etiket="E-posta" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required={iletisimVar} maxLength={120} autoComplete="off" />
          <FormAlani etiket="Telefon" type="tel" value={telefon} onChange={(e) => setTelefon(e.target.value)} required={iletisimVar && iletisim?.Phone !== ""} maxLength={25} autoComplete="off" ipucu="E-posta ve telefon isteğe bağlı; biri yazılırsa ikisi de gerekir." />
          {iletisimVar && !iletisim && (
            <label className="onay"><input type="checkbox" name="kvkk" required /> <span>Müşteriye KVKK aydınlatma metni anlatıldı.</span></label>
          )}
        </>
      )}
      {hata && <p className="alan__hata" role="alert">{hata}</p>}
      <button type="submit" className="dugme" aria-disabled={mesgul}>{musteri ? "Değişiklikleri kaydet" : "Müşteriyi ekle"}</button>
    </form>
  );
}

export function NotFormu({ musteri, bitti }: { musteri: string; bitti: () => void }) {
  const { kaydet, mesgul, hata } = useIslem();
  const [tur, setTur] = useState<(typeof ETKILESIM_TURLERI)[number]>("not");
  const [kanal, setKanal] = useState<(typeof ETKILESIM_KANALLARI)[number]>("yüz yüze");
  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (await kaydet("POST", "crm/notes", { musteri, tur, kanal, not: new FormData(e.currentTarget).get("not") })) bitti();
  };
  return (
    <form className="kayit-formu" onSubmit={(e) => void gonder(e)}>
      <MetinAlani etiket="Not" name="not" required minLength={2} maxLength={500} rows={3} ipucu="En çok 500 karakter. Sağlık gibi hassas bilgi yazma." />
      <Filtre etiket="Tür" deger={tur} degisti={setTur} secenekler={secenek(ETKILESIM_TURLERI)} />
      <Filtre etiket="Görüşme kanalı" deger={kanal} degisti={setKanal} secenekler={secenek(ETKILESIM_KANALLARI)} />
      {hata && <p className="alan__hata" role="alert">{hata}</p>}
      <button type="submit" className="dugme" aria-disabled={mesgul}>Notu kaydet</button>
    </form>
  );
}
