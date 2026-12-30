import { useMemo, useState } from "react";
import { useVeri } from "../app/VeriSaglayici";
import { DurumRozeti, type RozetTuru } from "../components/DurumRozeti";
import { Filtre } from "../components/Form";
import { KpiKarti } from "../components/KpiKarti";
import { VeriTablosu, type Sutun } from "../components/VeriTablosu";
import { denetle, type DenetimSonucu, type Sonuc, type Sorun } from "../domain/denetim";

const ROZET: Record<Sonuc, RozetTuru> = { PASS: "olumlu", FAIL: "olumsuz", "NOT RUN": "uyari" };
const ORNEK_SINIRI = 20;

const SUTUNLAR: Sutun<DenetimSonucu>[] = [
  { anahtar: "ad", baslik: "Kontrol", hucre: (k) => <div className="hucre-ad">{k.no}. {k.ad}</div> },
  { anahtar: "sonuc", baslik: "Sonuç", hucre: (k) => <DurumRozeti tur={ROZET[k.sonuc]}>{k.sonuc}</DurumRozeti> },
  { anahtar: "gorulen", baslik: "Görülen", hucre: (k) => <div className="hucre-metin">{k.gorulen}</div> },
  { anahtar: "beklenen", baslik: "Beklenen kural", hucre: (k) => <div className="hucre-metin">{k.beklenen}</div> },
  { anahtar: "ornek", baslik: "Sorunlu örnek", hucre: (k) => (k.sorunlar[0] ? <div className="hucre-metin">{k.sorunlar[0].kayit}: {k.sorunlar[0].aciklama}</div> : "Yok") },
];
const SORUN_SUTUNLARI: Sutun<Sorun>[] = [
  { anahtar: "kayit", baslik: "Kayıt", hucre: (s) => s.kayit },
  { anahtar: "aciklama", baslik: "Sorun", hucre: (s) => s.aciklama },
];

/** Yalnız geliştirme ortamında açılan veri denetimi. Kurallar: src/domain/denetim.ts, rapor: docs/veri-kalitesi.md */
export default function VeriKalitesi() {
  const veri = useVeri();
  const sonuclar = useMemo(() => denetle(veri), [veri]);
  const [secili, setSecili] = useState<Sonuc | "tumu">("tumu");
  const adet = (s: Sonuc) => sonuclar.filter((k) => k.sonuc === s).length;
  const gozlemler = sonuclar.flatMap((k) => k.gozlemler.map((metin) => ({ no: k.no, metin })));

  return (
    <div className="yigin">
      <div className="izgara">
        <KpiKarti baslik="PASS" deger={String(adet("PASS"))} aciklama="Kurala uyan kontrol" />
        <KpiKarti baslik="FAIL" deger={String(adet("FAIL"))} aciklama="En az bir kaydı kurala uymayan kontrol" />
        <KpiKarti baslik="NOT RUN" deger={String(adet("NOT RUN"))} aciklama="Çalıştırılamayan kontrol, geçti sayılmaz" />
      </div>
      <div className="filtreler">
        <Filtre
          etiket="Sonuç"
          deger={secili}
          degisti={setSecili}
          secenekler={[
            { deger: "tumu", etiket: "Tümü" },
            { deger: "PASS", etiket: "PASS" },
            { deger: "FAIL", etiket: "FAIL" },
            { deger: "NOT RUN", etiket: "NOT RUN" },
          ]}
        />
      </div>
      <VeriTablosu
        aciklama="Veri kalitesi kontrolleri"
        sutunlar={SUTUNLAR}
        satirlar={sonuclar.filter((k) => secili === "tumu" || k.sonuc === secili)}
        satirAnahtari={(k) => String(k.no)}
        bosBaslik="Bu sonuçta kontrol yok"
        bosMetin="Bütün kontrolleri görmek için sonuç filtresini Tümü yap."
      />
      {sonuclar.filter((k) => k.sorunlar.length > 0).map((k) => (
        <section key={k.no} className="bolum" aria-labelledby={`sorun-${k.no}`}>
          <h2 id={`sorun-${k.no}`}>{k.no}. kontroldeki sorunlu kayıtlar</h2>
          <p>
            {k.sorunlar.length.toLocaleString("tr-TR")} sorun{k.sorunlar.length > ORNEK_SINIRI && `, ilk ${ORNEK_SINIRI} tanesi gösteriliyor`}.
          </p>
          <VeriTablosu
            aciklama={`${k.ad}: sorunlu kayıtlar`}
            sutunlar={SORUN_SUTUNLARI}
            satirlar={k.sorunlar.slice(0, ORNEK_SINIRI)}
            satirAnahtari={(s) => `${s.kayit} ${s.aciklama}`}
          />
        </section>
      ))}
      {gozlemler.length > 0 && (
        <section className="bolum" aria-labelledby="gozlemler">
          <h2 id="gozlemler">Gözlemler</h2>
          <p>Sonucu değiştirmeyen, karar ya da dikkat isteyen notlar.</p>
          <ul>
            {gozlemler.map((g) => (
              <li key={g.metin}>{g.no}. kontrol: {g.metin}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
