import { useMemo, useState, type FormEvent } from "react";
import { useIslem, useVeri } from "../app/VeriSaglayici";
import { Arama, Filtre } from "../components/Form";
import { KisiHucresi } from "../components/KisiHucresi";
import { Modal } from "../components/Modal";
import { VeriTablosu, type Sutun } from "../components/VeriTablosu";
import { sayi } from "../domain/bicim";
import { ICECEKLER, YILDIZ_HAKKI, yildizHesaplari, type YildizHesabi } from "../domain/yildiz";

const SAYFA = 25;
const kucuk = (s: string) => s.toLocaleLowerCase("tr-TR");

function YildizSirasi({ dolu }: { dolu: number }) {
  return (
    <div className="yildizlar">
      <span aria-hidden="true">{"★".repeat(dolu)}<i>{"☆".repeat(YILDIZ_HAKKI - dolu)}</i></span>
      <span className="hucre-ek">{dolu}/{YILDIZ_HAKKI}</span>
    </div>
  );
}

/** MEET odası yıldızları: 5 saat bir içecek kazandırır. */
export function Yildizlar() {
  const veri = useVeri();
  const { kaydet, mesgul, hata, hatayiSil } = useIslem();
  const [goster, setGoster] = useState<"hepsi" | "hak" | "site">("hepsi");
  const [arama, setArama] = useState("");
  const [sinir, setSinir] = useState(SAYFA);
  const [secili, setSecili] = useState<YildizHesabi | null>(null);
  const [icecek, setIcecek] = useState(ICECEKLER[0]!);
  const icecekler = veri.services.filter((h) => ICECEKLER.includes(h.ServiceID) && h.Active);
  const iletisim = useMemo(() => new Map(veri.contacts.map((c) => [c.CustomerID, c])), [veri]);
  const hesaplar = useMemo(() => yildizHesaplari(veri), [veri]);

  const aranan = kucuk(arama.trim());
  const gorunen = hesaplar.filter((h) => {
    if (goster === "hak" && h.hak === 0) return false;
    if (goster === "site" && h.musteri.IsSynthetic) return false;
    const c = iletisim.get(h.musteri.CustomerID);
    return !aranan || [h.musteri.DisplayName, c?.Email, c?.Phone].some((x) => x && kucuk(x).includes(aranan));
  });

  const ver = async (e: FormEvent) => {
    e.preventDefault();
    if (await kaydet("POST", "crm/rewards", { musteri: secili!.musteri.CustomerID, icecek })) setSecili(null);
  };
  const sutunlar: Sutun<YildizHesabi>[] = [
    {
      anahtar: "kisi", baslik: "Müşteri", hucre: (h) => (
        <KisiHucresi ad={h.musteri.DisplayName} sentetik={h.musteri.IsSynthetic}>
          <div className="hucre-ek">{iletisim.get(h.musteri.CustomerID)?.Email}</div>
        </KisiHucresi>
      ),
    },
    { anahtar: "biriken", baslik: "Sıradaki içecek", hucre: (h) => <YildizSirasi dolu={h.biriken} /> },
    { anahtar: "toplam", baslik: "Toplam yıldız", sayi: true, hucre: (h) => sayi(h.yildiz) },
    { anahtar: "kullanilan", baslik: "Verilen içecek", sayi: true, hucre: (h) => sayi(h.kullanilan) },
    { anahtar: "hak", baslik: "İçecek hakkı", sayi: true, hucre: (h) => <strong>{sayi(h.hak)}</strong> },
    {
      anahtar: "islem", baslik: "İşlem", hucre: (h) => h.hak > 0 && (
        <button type="button" className="dugme tek-satir" aria-label={`İçecek ver: ${h.musteri.DisplayName}`} onClick={() => { hatayiSil(); setSecili(h); }}>İçecek ver</button>
      ),
    },
  ];

  return (
    <section className="yigin" aria-labelledby="yildiz-baslik">
      <div className="bolum">
        <h2 id="yildiz-baslik">Yıldızlar</h2>
        <p>FOCUS masasında, PODS kabininde ya da MEET odasında geçirilen her tam saat 1 yıldız, {YILDIZ_HAKKI} yıldız 1 içecek. Saatler farklı günlerden birikir. İptal edilen ve gelinmeyen rezervasyon yıldız kazandırmaz.</p>
      </div>
      <div className="filtreler">
        <Filtre
          etiket="Göster" deger={goster} degisti={(g) => { setGoster(g); setSinir(SAYFA); }}
          secenekler={[{ deger: "hepsi", etiket: "Yıldızı olan herkes" }, { deger: "hak", etiket: "İçecek hakkı olanlar" }, { deger: "site", etiket: "Siteden gelen müşteriler" }]}
        />
        <Arama etiket="Ad, telefon ya da e-posta" deger={arama} degisti={(a) => { setArama(a); setSinir(SAYFA); }} />
      </div>
      <p className="filtre-ozeti" role="status"><strong>{sayi(gorunen.length)} müşteri</strong></p>
      <VeriTablosu
        aciklama="Müşterilerin yıldızları" sutunlar={sutunlar} satirlar={gorunen.slice(0, sinir)} satirAnahtari={(h) => h.musteri.CustomerID}
        bosBaslik="Müşteri bulunamadı" bosMetin="İlk yıldız, BASE'e gelen müşteriye check-in yapılınca yazılır."
      />
      {gorunen.length > sinir && (
        <button type="button" className="dugme dugme--ikincil ortala" onClick={() => setSinir((n) => n + SAYFA)}>
          {sayi(Math.min(SAYFA, gorunen.length - sinir))} müşteri daha göster
        </button>
      )}
      <Modal acik={secili !== null} baslik="İçecek ver" kapat={() => setSecili(null)}>
        {secili && (
          <form className="yigin" onSubmit={(e) => void ver(e)}>
            <p>{secili.musteri.DisplayName} için {sayi(secili.hak)} içecek hakkı var. Bu işlem bir hakkı kullanır ve geri alınamaz.</p>
            <Filtre etiket="İçecek" deger={icecek} degisti={setIcecek} secenekler={icecekler.map((h) => ({ deger: h.ServiceID, etiket: h.ServiceName }))} />
            {hata && <p className="alan__hata" role="alert">{hata}</p>}
            <button type="submit" className="dugme" aria-disabled={mesgul}>İçeceği ver</button>
          </form>
        )}
      </Modal>
    </section>
  );
}
