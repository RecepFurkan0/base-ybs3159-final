import { useMemo, useState } from "react";
import { useFiltre, usePano } from "../app/PanoFiltresi";
import { DurumRozeti, type RozetTuru } from "../components/DurumRozeti";
import { Filtre } from "../components/Form";
import { GrafikKabi } from "../components/GrafikKabi";
import { KpiKarti } from "../components/KpiKarti";
import { CokluCubuklar } from "../components/PanoGrafik";
import { SiraliTablo, type SiraliSutun } from "../components/SiraliTablo";
import { VeriTablosu } from "../components/VeriTablosu";
import { donemAdi, sayi } from "../domain/bicim";
import { destekKategorileri, destekOzeti, type TalepSatiri } from "../domain/pano";
import { useRol } from "../app/RolSaglayici";
import { Modal } from "../components/Modal";
import { GelenMesajlar } from "./GelenMesajlar";
import { TalepFormu } from "./TalepPenceresi";

const ROZET: Record<string, RozetTuru> = { "Açık": "uyari", "İşlemde": "notr", "Çözüldü": "olumlu", Yüksek: "olumsuz", Orta: "uyari", Düşük: "notr" };
const saatYaz = (x: number | null) => (x === null ? "—" : `${x.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} sa`);

export function Destek() {
  const v = usePano();
  const { filtre } = useFiltre();
  const [durum, setDurum] = useState("");
  const { bilgi } = useRol();
  const [secili, setSecili] = useState<TalepSatiri | null>(null);
  const [kategori, setKategori] = useState("");
  const oz = destekOzeti(v, filtre);
  const kat = useMemo(() => destekKategorileri(v, filtre), [v, filtre]);
  const satirlar = useMemo(() => v.talepler.filter((x) =>
    (filtre.segment === null || x.segment === filtre.segment) &&
    (durum === "acik" ? x.durum !== "Çözüldü" : (x.tarih >= filtre.bas && x.tarih <= filtre.bit) && (!durum || x.durum === durum)) &&
    (!kategori || x.kategori === kategori)), [v, filtre, durum, kategori]);
  const kategoriler = [...new Set(v.talepler.map((x) => x.kategori))].sort((a, b) => a.localeCompare(b, "tr"));

  const sutunlar: SiraliSutun<TalepSatiri>[] = [
    { anahtar: "id", baslik: "No", sirala: (x) => x.id, hucre: (x) => x.id },
    { anahtar: "t", baslik: "Tarih", sirala: (x) => x.tarih, hucre: (x) => <span className="tek-satir">{donemAdi(x.tarih, x.tarih)} {x.tarih.slice(0, 4)}</span> },
    { anahtar: "k", baslik: "Kaynak", sirala: (x) => x.kaynak, hucre: (x) => x.kaynak },
    { anahtar: "ad", baslik: "Kişi", sirala: (x) => x.ad, hucre: (x) => <div className="hucre-ad">{x.ad}{x.segment && <div className="hucre-ek">{x.segment}</div>}</div> },
    { anahtar: "kat", baslik: "Kategori", sirala: (x) => x.kategori, hucre: (x) => <>{x.kategori}{x.konu !== x.kategori && <div className="hucre-ek">{x.konu}</div>}</> },
    { anahtar: "o", baslik: "Öncelik", sirala: (x) => ({ Yüksek: 0, Orta: 1, Düşük: 2 } as const)[x.oncelik ?? "Düşük"], hucre: (x) => (x.oncelik ? <DurumRozeti tur={ROZET[x.oncelik]}>{x.oncelik}</DurumRozeti> : "—") },
    { anahtar: "d", baslik: "Durum", sirala: (x) => ({ "Açık": 0, "İşlemde": 1, "Çözüldü": 2 } as const)[x.durum], hucre: (x) => <DurumRozeti tur={ROZET[x.durum]}>{x.durum}</DurumRozeti> },
    { anahtar: "c", baslik: "Çözüm süresi", sayi: true, sirala: (x) => x.cozumSaat, hucre: (x) => saatYaz(x.cozumSaat) },
    { anahtar: "s", baslik: "Sorumlu", sirala: (x) => x.sorumlu, hucre: (x) => x.sorumlu ?? <span className="soluk-yazi">Atanmadı</span> },
    // Site mesajları yukarıdaki Gelen mesajlar listesinden yönetilir
    { anahtar: "i", baslik: "İşlem", hucre: (x) => bilgi.mesaj && x.kaynak === "Kayıt" && <button type="button" className="dugme dugme--ikincil" aria-label={`Güncelle: ${x.id}`} onClick={() => setSecili(x)}>Güncelle</button> },
  ];

  return (
    <div className="yigin">
      <p className="pano-ozet">Sitedeki <strong>“Bize yaz”</strong> formundan gelen mesajlar ve kayıtlı destek talepleri. Siteden gelen mesaj birkaç saniye içinde burada görünür.</p>
      <div className="kpi-izgara">
        <KpiKarti baslik="Şu an açık" deger={sayi(oz.acik)} aciklama={`Açık ve işlemde, tarihten bağımsız. ${sayi(oz.acikSite)} tanesi site formundan.`} />
        <KpiKarti baslik="Açık, yüksek öncelik" deger={sayi(oz.acikYuksek)} />
        <KpiKarti baslik="Dönemde gelen" deger={sayi(oz.yeni)} />
        <KpiKarti baslik="Ort. çözüm süresi" deger={oz.ortCozum === null ? null : saatYaz(oz.ortCozum).replace("sa", "saat")} bosMetin="Hesaplanamaz" aciklama="Dönemde açılıp çözülen talepler." />
      </div>
      <GelenMesajlar />
      <GrafikKabi baslik="Kategoriye göre talepler" genis tablo={
        <VeriTablosu aciklama="Kategoriye ve duruma göre talepler" satirAnahtari={(x) => x.kategori} satirlar={kat} sutunlar={[
          { anahtar: "k", baslik: "Kategori", hucre: (x) => x.kategori },
          { anahtar: "a", baslik: "Açık", sayi: true, hucre: (x) => sayi(x.acik) },
          { anahtar: "i", baslik: "İşlemde", sayi: true, hucre: (x) => sayi(x.islemde) },
          { anahtar: "c", baslik: "Çözüldü", sayi: true, hucre: (x) => sayi(x.cozuldu) },
        ]} />
      }>
        <CokluCubuklar ad="Kategoriye ve duruma göre talepler" bicim={sayi} yigin
          seriler={[{ ad: "Açık", renk: "var(--olumsuz)" }, { ad: "İşlemde", renk: "var(--renk-karamel)" }, { ad: "Çözüldü", renk: "var(--olumlu)" }]}
          satirlar={kat.map((x) => ({ ad: x.kategori, degerler: [x.acik, x.islemde, x.cozuldu] }))} />
      </GrafikKabi>
      <section className="grafik grafik--genis" aria-labelledby="talep-tablo">
        <div className="kart-ust"><h3 id="talep-tablo" className="grafik__baslik">Bütün talepler</h3></div>
        <div className="filtreler">
          <Filtre etiket="Durum" deger={durum} degisti={setDurum} secenekler={[
            { deger: "", etiket: "Dönemdeki bütün talepler" }, { deger: "acik", etiket: "Bütün açık talepler" },
            { deger: "Açık", etiket: "Açık" }, { deger: "İşlemde", etiket: "İşlemde" }, { deger: "Çözüldü", etiket: "Çözüldü" },
          ]} />
          <Filtre etiket="Kategori" deger={kategori} degisti={setKategori} secenekler={[{ deger: "", etiket: "Bütün kategoriler" }, ...kategoriler.map((k) => ({ deger: k, etiket: k }))]} />
        </div>
        <SiraliTablo aciklama="Destek talepleri" birim="talep" sutunlar={sutunlar} satirlar={satirlar} satirAnahtari={(x) => x.id} sayfa={20}
          ilkSira={{ anahtar: "d", yon: 1 }} bosBaslik="Talep yok" bosMetin="Bu dönemde ve filtrede talep yok." />
      </section>
      <Modal acik={secili !== null} baslik={`Talep ${secili?.id ?? ""}`} kapat={() => setSecili(null)}>
        {secili && <TalepFormu key={secili.id} talep={secili} bitti={() => setSecili(null)} />}
      </Modal>
    </div>
  );
}
