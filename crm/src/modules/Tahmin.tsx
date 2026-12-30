import { useMemo, useState } from "react";
import { usePano } from "../app/PanoFiltresi";
import { DurumRozeti } from "../components/DurumRozeti";
import { GrafikKabi } from "../components/GrafikKabi";
import { DegisimRozeti, KpiKarti } from "../components/KpiKarti";
import { CizgiGrafik, IsiHaritasi } from "../components/PanoGrafik";
import { VeriTablosu } from "../components/VeriTablosu";
import { ayAdi, degisim, donemAdi, sayi, yuzde } from "../domain/bicim";
import { gunEkle, PANO_BUGUN, type PanoVerisi } from "../domain/pano";
import {
  DILIMLER, dolulukMatrisi, enYogun, gercek, GRUP_ADI, GRUPLAR, haftaTahmini, HAFTA, KISI_BASINA_PERSONEL, oran, ortalamaOran, sina, SINAMA_GUNU,
  type Grup, type Matris, type TahminGunu,
} from "../domain/tahmin";

const onbellek = new WeakMap<PanoVerisi, { m: Matris; hafta: TahminGunu[] }>();
/** Doluluk matrisi ve haftanın tahmini; veri yenilenince bir kez yeniden kurulur. Bugünün işleri de bunu kullanır. */
export function useTahmin() {
  const v = usePano();
  let t = onbellek.get(v);
  if (!t) {
    const m = dolulukMatrisi(v);
    t = { m, hafta: haftaTahmini(m) };
    onbellek.set(v, t);
  }
  return t;
}

const gunKisa = (g: string) => `${Number(g.slice(8))} ${ayAdi(g.slice(0, 7)).split(" ")[0]}`;
const saatYaz = (h: number) => `${String(h).padStart(2, "0")}.00`;

export function Tahmin() {
  const { m, hafta } = useTahmin();
  const [grup, setGrup] = useState<Grup>("MEET");

  const p = useMemo(() => {
    const son7 = Array.from({ length: 7 }, (_, i) => gercek(m, gunEkle(PANO_BUGUN, -1 - i)));
    const enCokPersonel = hafta.flatMap((d) => d.dilimler.map((x) => ({ d, x }))).reduce((a, b) => (b.x.personel > a.x.personel || (b.x.personel === a.x.personel && b.x.kisi > a.x.kisi) ? b : a));
    return {
      beklenen: ortalamaOran(m, hafta.map((d) => d.t), grup),
      gecen: ortalamaOran(m, son7, grup),
      yogun: enYogun(m, hafta, grup),
      sinama: sina(m, grup),
      enCokPersonel,
    };
  }, [m, hafta, grup]);

  const bas = hafta[0]!.gun, bit = hafta.at(-1)!.gun;
  const ad = GRUP_ADI[grup];
  const kap = m.kapasite[grup];
  const s = p.sinama;
  const fark = s.isabet !== null && s.naifIsabet !== null ? s.isabet - s.naifIsabet : null;
  const d = degisim(p.beklenen, p.gecen, "oran");

  return (
    <div className="yigin">
      <section className="pano-ozet" aria-label="Özet">
        <p>
          <strong>{donemAdi(bas, bit)}</strong> için {ad} ortalama <strong>{yuzde(p.beklenen)}</strong> dolu bekleniyor.
          En yoğun an <strong>{p.yogun.gun.ad} {saatYaz(p.yogun.saat)}</strong>: {sayi(kap)} birimin {yuzde(p.yogun.oran)} kadarı.
          En çok personel <strong>{p.enCokPersonel.d.ad} {p.enCokPersonel.x.ad.toLocaleLowerCase("tr")}</strong> gerekiyor.
        </p>
        <p className="pano-ozet__alt">Tahmin {donemAdi(gunEkle(PANO_BUGUN, -1), gunEkle(PANO_BUGUN, -1))} ve öncesindeki kayıtlardan yapılır; bugün henüz bitmediği için sayılmaz. Şimdiden alınmış rezervasyonlar tahminin tabanıdır.</p>
      </section>

      <div className="hap-grup" role="group" aria-label="Tahmin edilen alan">
        {GRUPLAR.map((g) => (
          <button key={g} type="button" className="hap" aria-pressed={grup === g} onClick={() => setGrup(g)}>{GRUP_ADI[g]}</button>
        ))}
      </div>

      <div className="kpi-izgara">
        <KpiKarti baslik="Beklenen doluluk" deger={yuzde(p.beklenen)}
          kiyas={d ? <><DegisimRozeti degisim={d} artisIyi /> son 7 güne göre</> : <>Karşılaştırma yok</>}
          aciklama={`Önümüzdeki 7 günün ortalaması, ${ad} (${sayi(kap)} birim, 24 saat).`} />
        <KpiKarti baslik="En yoğun saat" deger={`${p.yogun.gun.ad} ${saatYaz(p.yogun.saat)}`}
          aciklama={`${gunKisa(p.yogun.gun.gun)}: birimlerin ${yuzde(p.yogun.oran)} kadarı dolu bekleniyor.`} />
        <KpiKarti baslik="Tahmin isabeti" deger={s.isabet === null ? null : yuzde(s.isabet)} bosMetin="Ölçülemedi"
          kiyas={fark === null ? undefined : <><DurumRozeti tur={fark > 0 ? "olumlu" : fark < 0 ? "olumsuz" : "notr"} simgesiz>{fark >= 0 ? "↑" : "↓"} {yuzde(Math.abs(fark)).replace("%", "")} puan</DurumRozeti> "geçen haftanın aynısı" yöntemine göre</>}
          aciklama={`Son ${SINAMA_GUNU} günün her biri yalnız o günden önceki kayıtlarla tahmin edildi; 6 saatlik dilimlerde 1 − sapma ÷ gerçekleşen.`}
          tanim={{
            soru: "Bu yöntemle geçmişi tahmin etseydik ne kadar tutardı?",
            formul: `İsabet = 1 − Σ |tahmin − gerçekleşen| ÷ Σ gerçekleşen. Tahmin: son ${HAFTA} haftanın aynı gün ve saatinin ortalaması.`,
            kaynak: "Rezervasyonlar (iptaller hariç), son 28 gün, 6 saatlik dilimler.",
            hesap: [["Bu yöntem", s.isabet === null ? "—" : yuzde(s.isabet)], ["Geçen haftanın aynısı", s.naifIsabet === null ? "—" : yuzde(s.naifIsabet)]],
            not: "Sayılar sentetik örnek kayıtlardan hesaplanır; gerçek kayıtlar biriktikçe aynı hesap kendiliğinden güncellenir.",
          }} />
        <KpiKarti baslik="En çok personel" deger={`${sayi(p.enCokPersonel.x.personel)} kişi`}
          aciklama={`${p.enCokPersonel.d.ad} ${p.enCokPersonel.x.ad.toLocaleLowerCase("tr")}: yaklaşık ${sayi(p.enCokPersonel.x.kisi)} müşteri. Varsayım: 1 personel ${KISI_BASINA_PERSONEL} kişiye bakar.`} />
      </div>

      <GrafikKabi genis baslik={`${ad}: önümüzdeki 7 gün, saat saat`} aciklama="Koyu hücre daha dolu. Bir günün bir saati, son 8 haftada aynı gün ve saatte dolu olan birimlerin ortalamasıdır."
        tablo={<VeriTablosu aciklama={`${ad}, dilimlere göre beklenen doluluk`} satirAnahtari={(x) => x.gun} satirlar={hafta}
          sutunlar={[
            { anahtar: "g", baslik: "Gün", hucre: (x) => `${x.ad}, ${gunKisa(x.gun)}` },
            ...DILIMLER.map((dl) => ({ anahtar: dl.ad, baslik: `${dl.ad} (${saatYaz(dl.bas)}–${saatYaz((dl.bas + 6) % 24)})`, sayi: true,
              hucre: (x: TahminGunu) => yuzde(oran(m, grup, x.t.birim[grup].slice(dl.bas, dl.bas + 6).reduce((a, b) => a + b, 0) / 6)) })),
          ]} />}>
        <IsiHaritasi ad={`${ad}, önümüzdeki 7 gün saat saat beklenen doluluk`} bicim={yuzde}
          satirlar={hafta.map((x) => ({
            anahtar: x.gun, ad: `${x.ad} ${Number(x.gun.slice(8))}`,
            degerler: x.t.birim[grup].map((b) => oran(m, grup, b)),
            not: (h) => `yaklaşık ${sayi(Math.round(x.t.birim[grup][h]!))} / ${sayi(kap)} birim${x.kesin.birim[grup][h]! > 0 ? `, ${sayi(Math.round(x.kesin.birim[grup][h]!))} tanesi şimdiden rezerve` : ""}`,
          }))} />
      </GrafikKabi>

      <div className="grafik-izgara">
        <GrafikKabi baslik="Vardiya önerisi" aciklama={`Her dilimin en kalabalık saatindeki beklenen müşteri (FOCUS, PODS ve MEET birlikte; oda kapasitesiyle) ÷ ${KISI_BASINA_PERSONEL}, en az 1.`}>
          <VeriTablosu aciklama="Gün ve dilime göre önerilen personel" satirAnahtari={(x) => x.gun} satirlar={hafta}
            sutunlar={[
              { anahtar: "g", baslik: "Gün", hucre: (x) => x.ad },
              ...DILIMLER.map((dl, i) => ({ anahtar: dl.ad, baslik: dl.ad, sayi: true,
                hucre: (x: TahminGunu) => <div className="tek-satir"><strong>{x.dilimler[i]!.personel}</strong><div className="hucre-ek">~{sayi(x.dilimler[i]!.kisi)} kişi</div></div> })),
            ]} />
        </GrafikKabi>
        <GrafikKabi baslik="Yöntem son 4 haftada ne kadar tuttu?" aciklama={`${ad}: her gün yalnız o günden önceki kayıtlarla tahmin edildi. Günlük ortalama doluluk.`}
          tablo={<VeriTablosu aciklama="Günlük tahmin ve gerçekleşen doluluk" satirAnahtari={(x) => x.gun} satirlar={s.gunler}
            sutunlar={[{ anahtar: "g", baslik: "Gün", hucre: (x) => gunKisa(x.gun) }, { anahtar: "r", baslik: "Gerçekleşen", sayi: true, hucre: (x) => yuzde(x.gercek) }, { anahtar: "t", baslik: "Tahmin", sayi: true, hucre: (x) => yuzde(x.tahmin) }]} />}>
          <CizgiGrafik ad="Günlük doluluk: gerçekleşen ve tahmin" bicim={(x) => yuzde(x / 100)} eksenBicimi={(x) => `%${x}`} yukseklik={220}
            noktalar={s.gunler.map((x) => ({ anahtar: x.gun, kisa: gunKisa(x.gun), uzun: gunKisa(x.gun), deger: x.gercek * 100 }))}
            karsi={{ anaAd: "Gerçekleşen", ad: "Tahmin", degerler: s.gunler.map((x) => x.tahmin * 100) }} />
        </GrafikKabi>
      </div>
    </div>
  );
}
