import { useMemo, useState } from "react";
import { useFiltre, usePano } from "../app/PanoFiltresi";
import { useRol } from "../app/RolSaglayici";
import { useIslem, useVeri } from "../app/VeriSaglayici";
import { DurumRozeti } from "../components/DurumRozeti";
import { Arama, Filtre } from "../components/Form";
import { IcecekPenceresi, Ilerleme } from "../components/IcecekVer";
import { Modal } from "../components/Modal";
import { Sayac } from "../components/Sayac";
import { MusteriFormu } from "../components/MusteriFormu";
import { MusteriAdi } from "../components/MusteriProfili";
import { KpiKarti } from "../components/KpiKarti";
import { SiraliTablo, type SiraliSutun } from "../components/SiraliTablo";
import { donemAdi, sayi, tl } from "../domain/bicim";
import { gunFarki, musteriSatirlari, musteriSayilari, PANO_BUGUN, yildizOzeti, type MusteriSatiri } from "../domain/pano";
import { YILDIZ_HAKKI } from "../domain/yildiz";

const kucuk = (s: string) => s.toLocaleLowerCase("tr-TR");

type SonZiyaret = "" | "30" | "90" | "eski" | "yok";
const ziyaretUyar = (s: SonZiyaret, g: string | null) => {
  if (s === "") return true;
  if (g === null) return s === "yok";
  const n = gunFarki(g, PANO_BUGUN);
  return s === "30" ? n <= 30 : s === "90" ? n > 30 && n <= 90 : s === "eski" && n > 90;
};

/** Müşteriler ve yıldızlar: her gelinen çalışma saati 1 yıldız, 5 yıldız 1 içecek. */
export function Musteriler() {
  const v = usePano();
  const veri = useVeri();
  const { segment } = useFiltre();
  const { bilgi } = useRol();
  const { hata, hatayiSil } = useIslem();
  const [arama, setArama] = useState("");
  const [goster, setGoster] = useState<"hepsi" | "hazir" | "site">("hepsi");
  const [durum, setDurum] = useState<"aktif" | "arşiv">("aktif");
  const [sonZiyaret, setSonZiyaret] = useState<SonZiyaret>("");
  const [ekle, setEkle] = useState(false);
  const [mesaj, setMesaj] = useState("");
  const [secili, setSecili] = useState<MusteriSatiri | null>(null);
  const iletisim = useMemo(() => new Map(veri.contacts.map((c) => [c.CustomerID, c])), [veri]);

  const hepsi = useMemo(() => musteriSatirlari(v, segment, true), [v, segment]);
  const oz = yildizOzeti(hepsi.filter((m) => !m.arsiv));
  const n = useMemo(() => musteriSayilari(v, segment), [v, segment]);
  const gorunen = useMemo(() => {
    const a = kucuk(arama.trim());
    return hepsi.filter((m) =>
      m.arsiv === (durum === "arşiv") && ziyaretUyar(sonZiyaret, m.sonZiyaret) && (goster !== "hazir" || m.bekleyen > 0) && (goster !== "site" || m.site) &&
      (!a || [m.ad, m.id, iletisim.get(m.id)?.Email, iletisim.get(m.id)?.Phone].some((x) => x && kucuk(x).includes(a))));
  }, [hepsi, arama, goster, durum, sonZiyaret, iletisim]);

  const tumSutunlar: (SiraliSutun<MusteriSatiri> | false)[] = [
    {
      anahtar: "ad", baslik: "Müşteri", sirala: (m) => m.ad, hucre: (m) => (
        <div className="hucre-ad"><MusteriAdi id={m.id} ad={m.ad} />{m.site && <> <DurumRozeti tur="olumlu">Siteden</DurumRozeti></>}<div className="hucre-ek">{m.id} · {m.segment}</div><div className="hucre-ek">{iletisim.get(m.id)?.Email}</div></div>
      ),
    },
    { anahtar: "y", baslik: "Yıldız", sayi: true, sirala: (m) => m.yildiz, hucre: (m) => <span className="tek-satir"><span className="yildiz-isaret" aria-hidden="true">★ </span>{sayi(m.yildiz)}</span> },
    { anahtar: "il", baslik: "Sonraki içecek", hucre: (m) => <Ilerleme dolu={m.ilerleme} /> },
    {
      anahtar: "b", baslik: "Bekleyen içecek", sayi: true, sirala: (m) => m.bekleyen, hucre: (m) => (
        <div className="tek-satir"><strong>{sayi(m.bekleyen)}</strong><div className="hucre-ek">{sayi(m.kazanilan)} kazandı, {sayi(m.kullanilan)} aldı</div></div>
      ),
    },
    { anahtar: "z", baslik: "Ziyaret", sayi: true, sirala: (m) => m.ziyaret, hucre: (m) => sayi(m.ziyaret) },
    { anahtar: "son", baslik: "Son ziyaret", sirala: (m) => m.sonZiyaret, hucre: (m) => <span className="tek-satir">{m.sonZiyaret ? `${donemAdi(m.sonZiyaret, m.sonZiyaret)} ${m.sonZiyaret.slice(0, 4)}` : "Henüz yok"}</span> },
    // Parayı görmeyen rolde (vardiya) harcama ve içecek vermeyen rolde (pazarlama) işlem sütunu yok
    bilgi.para && { anahtar: "h", baslik: "Harcama", sayi: true, sirala: (m) => m.harcama, hucre: (m) => <span className="tek-satir">{tl(m.harcama)}</span> },
    bilgi.icecek && {
      anahtar: "islem", baslik: "İşlem", hucre: (m) => m.bekleyen > 0 && (
        <button type="button" className="dugme tek-satir" aria-label={`İçecek ver: ${m.ad}`} onClick={() => { hatayiSil(); setSecili(m); }}>İçecek ver</button>
      ),
    },
  ];
  const sutunlar = tumSutunlar.filter((x) => x !== false);

  return (
    <div className="yigin">
      <p className="pano-ozet">FOCUS masasında, PODS kabininde ya da MEET odasında geçirilen her tam saat <strong>1 yıldız</strong>; <strong>{YILDIZ_HAKKI} yıldız</strong> birikince müşteriye <strong>1 içecek</strong> ikram edilir. İptal edilen ve gelinmeyen rezervasyon yıldız kazandırmaz.</p>
      <div className="kpi-izgara">
        <KpiKarti baslik="Kayıtlı müşteri" deger={sayi(n.kayitli)} aciklama={`${sayi(n.gelen)} kişi en az bir kez geldi, ${sayi(n.gelmeyen)} kişi henüz gelmedi.${n.arsiv > 0 ? ` ${sayi(n.arsiv)} kayıt arşivde.` : ""}`} />
        <KpiKarti baslik="Toplam yıldız" deger={<p className="kpi__deger"><span className="yildiz-isaret" aria-hidden="true">★ </span><Sayac metin={sayi(oz.yildiz)} /></p>} />
        <KpiKarti baslik="Hazır bekleyen içecek" deger={sayi(oz.bekleyen)} aciklama="Kazanılmış, henüz verilmemiş." />
        <KpiKarti baslik="Verilen içecek" deger={sayi(oz.kullanilan)} />
      </div>
      <section className="grafik grafik--genis" aria-labelledby="musteri-liste">
        <div className="kart-ust"><h3 id="musteri-liste" className="grafik__baslik">Müşteri listesi</h3>{bilgi.musteri && <button type="button" className="dugme" onClick={() => { setMesaj(""); setEkle(true); }}>Müşteri ekle</button>}</div>
        <p className="basari" role="status">{mesaj}</p>
        <div className="filtreler">
          <Arama etiket="Ad, no, telefon ya da e-posta" deger={arama} degisti={setArama} />
          <Filtre etiket="Göster" deger={goster} degisti={setGoster}
            secenekler={[{ deger: "hepsi", etiket: "Bütün müşteriler" }, { deger: "hazir", etiket: "Hazır içeceği olanlar" }, { deger: "site", etiket: "Siteden gelenler" }]} />
          <Filtre etiket="Son ziyaret" deger={sonZiyaret} degisti={setSonZiyaret} secenekler={[
            { deger: "", etiket: "Bütün tarihler" }, { deger: "30", etiket: "Bugün ve son 30 gün" }, { deger: "90", etiket: "31–90 gün önce" }, { deger: "eski", etiket: "90 günden eski" }, { deger: "yok", etiket: "Henüz gelmedi" },
          ]} />
          <Filtre etiket="Kayıt" deger={durum} degisti={setDurum} secenekler={[{ deger: "aktif", etiket: "Arşivde olmayanlar" }, { deger: "arşiv", etiket: "Arşiv" }]} />
        </div>
        {hata && !secili && <p className="durum durum--hata" role="alert">{hata}</p>}
        <SiraliTablo aciklama="Müşteriler ve yıldızları" birim="müşteri" sutunlar={sutunlar} satirlar={gorunen} satirAnahtari={(m) => m.id}
          ilkSira={{ anahtar: "y", yon: -1 }} bosBaslik="Müşteri bulunamadı" bosMetin="Aramayı ya da filtreyi değiştir." />
      </section>
      <Modal acik={ekle} baslik="Müşteri ekle" kapat={() => setEkle(false)}>
        {ekle && <MusteriFormu bitti={(ad) => { setEkle(false); setGoster("hepsi"); setDurum("aktif"); setSonZiyaret(""); setArama(ad); setMesaj(`${ad} eklendi.`); }} />}
      </Modal>
      <IcecekPenceresi musteri={secili} kapat={() => setSecili(null)} />
    </div>
  );
}
