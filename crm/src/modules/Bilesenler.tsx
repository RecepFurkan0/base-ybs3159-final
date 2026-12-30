import { useState } from "react";
import { BosDurum, HataBildirimi, Yukleniyor } from "../components/Durumlar";
import { DurumRozeti } from "../components/DurumRozeti";
import { Arama, Filtre, FormAlani } from "../components/Form";
import { GrafikKabi } from "../components/GrafikKabi";
import { KpiKarti } from "../components/KpiKarti";
import { Modal } from "../components/Modal";
import { VeriTablosu, type Sutun } from "../components/VeriTablosu";

type Tur = "tumu" | "notr" | "olumlu" | "uyari" | "olumsuz";
interface Ornek { ad: string; tur: Exclude<Tur, "tumu"> }

const ORNEKLER: Ornek[] = [
  { ad: "Beklemede", tur: "uyari" },
  { ad: "Onaylandı", tur: "notr" },
  { ad: "Check-in", tur: "olumlu" },
  { ad: "Tamamlandı", tur: "olumlu" },
  { ad: "İptal", tur: "olumsuz" },
  { ad: "No-show", tur: "olumsuz" },
];

const SERILER = ["seri-1", "seri-2"];
const ADIMLAR = ["adim-1", "adim-2", "adim-3", "adim-4"];

function Renkler({ adlar }: { adlar: string[] }) {
  return (
    <ul className="renkler">
      {adlar.map((a) => (
        <li key={a}>
          <span style={{ background: `var(--${a})` }} aria-hidden="true" />
          {a}
        </li>
      ))}
    </ul>
  );
}

const SUTUNLAR: Sutun<Ornek>[] = [
  { anahtar: "ad", baslik: "Durum adı", hucre: (s) => s.ad },
  { anahtar: "rozet", baslik: "Görünüm", hucre: (s) => <DurumRozeti tur={s.tur}>{s.ad}</DurumRozeti> },
];

/** Yalnız geliştirme ortamında açılan bileşen denemeleri. İş verisi içermez. */
export default function Bilesenler() {
  const [arama, setArama] = useState("");
  const [tur, setTur] = useState<Tur>("tumu");
  const [modal, setModal] = useState(false);
  const satirlar = ORNEKLER.filter(
    (o) => (tur === "tumu" || o.tur === tur) && o.ad.toLocaleLowerCase("tr").includes(arama.toLocaleLowerCase("tr").trim()),
  );

  return (
    <div className="yigin">
      <div className="izgara">
        <KpiKarti baslik="KPI kartı" deger={null} aciklama="Veri gelene kadar sayı göstermez" />
        <GrafikKabi baslik="Grafik kabı" aciklama="Grafik bu çerçevenin içine yerleşir">
          <BosDurum baslik="Grafik yok">Veri bağlanınca çizilecek.</BosDurum>
        </GrafikKabi>
      </div>
      <div className="filtreler">
        <Arama etiket="Ara" deger={arama} degisti={setArama} />
        <Filtre
          etiket="Tür"
          deger={tur}
          degisti={setTur}
          secenekler={[
            { deger: "tumu", etiket: "Tümü" },
            { deger: "notr", etiket: "Nötr" },
            { deger: "olumlu", etiket: "Olumlu" },
            { deger: "uyari", etiket: "Uyarı" },
            { deger: "olumsuz", etiket: "Olumsuz" },
          ]}
        />
      </div>
      <VeriTablosu aciklama="Durum rozetleri" sutunlar={SUTUNLAR} satirlar={satirlar} satirAnahtari={(s) => s.ad} />
      <div className="filtreler">
        <button type="button" className="dugme" onClick={() => setModal(true)}>Pencereyi aç</button>
        <button type="button" className="dugme dugme--ikincil">İkincil düğme</button>
        <button type="button" className="dugme" disabled>Devre dışı</button>
      </div>
      <div className="izgara">
        <GrafikKabi baslik="Seri renkleri" aciklama="En çok iki grup için, sıra sabit"><Renkler adlar={SERILER} /></GrafikKabi>
        <GrafikKabi baslik="Sıralı adımlar" aciklama="Huni ve kohort için, açıktan koyuya"><Renkler adlar={ADIMLAR} /></GrafikKabi>
      </div>
      <Modal acik={modal} baslik="Form örneği" kapat={() => setModal(false)}>
        <FormAlani etiket="Ad" ipucu="İpucu metni" />
        <FormAlani etiket="Tarih" type="date" hata="Bir tarih seç." />
      </Modal>
      <HataBildirimi baslik="Kayıtlar yüklenemedi">Bağlantıyı kontrol edip yeniden dene.</HataBildirimi>
      <Yukleniyor />
    </div>
  );
}
