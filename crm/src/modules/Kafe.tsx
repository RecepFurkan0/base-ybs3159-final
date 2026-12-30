import { useMemo, useState } from "react";
import { useFiltre, usePano } from "../app/PanoFiltresi";
import { useRol } from "../app/RolSaglayici";
import { GrafikKabi } from "../components/GrafikKabi";
import { DegisimRozeti, KpiKarti } from "../components/KpiKarti";
import { Cubuklar } from "../components/PanoGrafik";
import { SiraliTablo, type SiraliSutun } from "../components/SiraliTablo";
import { VeriTablosu } from "../components/VeriTablosu";
import { degisim, sayi, tl, tlKisa, yuzde, type Degisim } from "../domain/bicim";
import { kafeSatisi, type UrunSatisi } from "../domain/menu";

const ILK = 10;
const pay = (x: number, toplam: number) => (toplam === 0 ? "—" : yuzde(x / toplam));

function Kiyas({ d }: { d: Degisim | null }) {
  return d ? <><DegisimRozeti degisim={d} artisIyi /> önceki döneme göre</> : <>Karşılaştırma yok</>;
}

export function Kafe() {
  const v = usePano();
  const { filtre } = useFiltre();
  const { bilgi: { para } } = useRol();
  const [olcu, setOlcu] = useState<"adet" | "gelir">("adet");
  const k = useMemo(() => kafeSatisi(v, filtre), [v, filtre.bas, filtre.bit, filtre.segment]);

  const gelirle = para && olcu === "gelir";
  const sirali = gelirle ? [...k.urunler].sort((a, b) => b.gelir - a.gelir) : k.urunler;
  const ilkler = sirali.filter((u) => u.adet > 0).slice(0, ILK);
  const birinci = k.urunler[0];
  const sutToplam = k.sutler.reduce((t, s) => t + s.adet, 0);
  const ekstraToplam = k.ekstralar.reduce((t, e) => t + e.adet, 0);

  const sutunlar = useMemo((): SiraliSutun<UrunSatisi>[] => [
    { anahtar: "ad", baslik: "Ürün", hucre: (u) => u.ad, sirala: (u) => u.ad },
    { anahtar: "bolum", baslik: "Bölüm", hucre: (u) => u.bolum, sirala: (u) => u.bolum },
    { anahtar: "adet", baslik: "Satılan", sayi: true, hucre: (u) => sayi(u.adet), sirala: (u) => u.adet },
    { anahtar: "fark", baslik: "Önceki döneme göre", sayi: true, hucre: (u) => degisim(u.adet, u.oncekiAdet, "miktar")?.metin ?? "—", sirala: (u) => (u.oncekiAdet ? u.adet / u.oncekiAdet : null) },
    ...(para ? [{ anahtar: "gelir", baslik: "Gelir", sayi: true, hucre: (u: UrunSatisi) => tl(u.gelir), sirala: (u: UrunSatisi) => u.gelir }] : []),
    { anahtar: "fiyat", baslik: "Fiyat", sayi: true, hucre: (u) => tl(u.fiyat), sirala: (u) => u.fiyat },
    { anahtar: "kalori", baslik: "Kalori (yaklaşık)", sayi: true, hucre: (u) => `${sayi(u.kalori)} kcal`, sirala: (u) => u.kalori },
  ], [para]);
  const tumu = useMemo(() => [...k.urunler, ...k.ekstralar], [k]);

  return (
    <div className="yigin">
      <div className={para ? "kpi-izgara" : "kpi-izgara kpi-izgara--uc"}>
        <KpiKarti baslik="En çok satan" deger={birinci && birinci.adet > 0 ? birinci.ad : null} bosMetin="Satış yok" kiyas={birinci && birinci.adet > 0 && <>{sayi(birinci.adet)} adet · payı {pay(birinci.adet, k.adet)}</>} />
        <KpiKarti baslik="Satılan ürün" deger={sayi(k.adet)} kiyas={<Kiyas d={degisim(k.adet, k.oncekiAdet, "miktar")} />}
          tanim={{ soru: "Barda kaç ürün satıldı?", formul: "Gelinen ziyaretlerdeki kafe kalemlerinin miktar toplamı", kaynak: "Hizmet kalemleri ve menü.",
            hesap: [["Seçili dönem", sayi(k.adet)], ["Önceki dönem", k.oncekiAdet === null ? "—" : sayi(k.oncekiAdet)], ["Ayrıca satılan ekstra", sayi(ekstraToplam)]], not: "Ekstralar bu sayıya dahil değil." }} />
        {para && <KpiKarti baslik="Kafe geliri" deger={tlKisa(k.gelir)} kiyas={<Kiyas d={degisim(k.gelir, k.oncekiGelir, "miktar")} />}
          tanim={{ soru: "Barda ne kadar kazanıldı?", formul: "Kafe kalemlerinin miktar × satış fiyatı − indirim − iade payı toplamı, ekstralar dahil", kaynak: "Hizmet kalemleri.",
            hesap: [["Seçili dönem", tl(k.gelir)], ["Önceki dönem", k.oncekiGelir === null ? "—" : tl(k.oncekiGelir)]], not: "Masada ve odada alınanlar da dahil. Genel Bakış'taki Kafe geliriyle aynı sayıdır." }} />}
        <KpiKarti baslik="Kafeden alışveriş yapan ziyaret" deger={k.ziyaret === 0 ? null : yuzde(k.kafeli / k.ziyaret)} kiyas={<>{sayi(k.ziyaret)} ziyaretin {sayi(k.kafeli)} tanesi</>} />
      </div>

      <div className="pano-ikili">
        <section className="grafik" aria-labelledby="cok-satan">
          <div className="kart-ust">
            <h3 id="cok-satan" className="grafik__baslik">{gelirle ? "En çok kazandıran ürünler" : "En çok satan ürünler"}</h3>
            {para && (
              <div className="hap-grup" role="group" aria-label="Sıralama ölçüsü">
                <button type="button" className="hap" aria-pressed={olcu === "adet"} onClick={() => setOlcu("adet")}>Adet</button>
                <button type="button" className="hap" aria-pressed={olcu === "gelir"} onClick={() => setOlcu("gelir")}>Gelir</button>
              </div>
            )}
          </div>
          <div className="grafik__alan">
            <Cubuklar ad={gelirle ? "En çok kazandıran ürünler" : "En çok satan ürünler"} satirlar={ilkler.map((u) => ({ ad: u.ad, deger: gelirle ? u.gelir : u.adet, metin: gelirle ? tlKisa(u.gelir) : sayi(u.adet) }))} />
          </div>
        </section>
        <GrafikKabi baslik="Menü bölümlerine göre satış" aciklama="Satılan adet." tablo={
          <VeriTablosu aciklama="Menü bölümlerine göre satış" satirAnahtari={(x) => x.bolum} satirlar={k.bolumler}
            sutunlar={[{ anahtar: "b", baslik: "Bölüm", hucre: (x) => x.bolum }, { anahtar: "a", baslik: "Satılan", sayi: true, hucre: (x) => sayi(x.adet) }, ...(para ? [{ anahtar: "g", baslik: "Gelir", sayi: true, hucre: (x: (typeof k.bolumler)[number]) => tl(x.gelir) }] : [])]} />
        }>
          <Cubuklar ad="Menü bölümlerine göre satış" satirlar={k.bolumler.map((x) => ({ ad: x.bolum, deger: x.adet, metin: sayi(x.adet) }))} />
        </GrafikKabi>
      </div>

      <div className="grafik-izgara">
        <GrafikKabi baslik="Süt tercihi" aciklama={`Sütü seçilen ${sayi(sutToplam)} içecek.`}>
          <Cubuklar ad="Süt tercihi" satirlar={k.sutler.map((s) => ({ ad: s.sut, deger: s.adet, metin: pay(s.adet, sutToplam) }))} />
        </GrafikKabi>
        <GrafikKabi baslik="Ekstralar" aciklama={`Toplam ${sayi(ekstraToplam)} ekstra satıldı.`}>
          <Cubuklar ad="Ekstralar" satirlar={k.ekstralar.filter((e) => e.adet > 0).map((e) => ({ ad: e.ad, deger: e.adet, metin: sayi(e.adet) }))} />
        </GrafikKabi>
      </div>

      <section className="grafik" aria-labelledby="menu-tablo">
        <h3 id="menu-tablo" className="grafik__baslik">Bütün menü</h3>
        <SiraliTablo aciklama="Bütün menünün satışı" birim="ürün" satirlar={tumu} sutunlar={sutunlar} satirAnahtari={(u) => u.id} ilkSira={{ anahtar: "adet", yon: -1 }} sayfa={15} />
      </section>
    </div>
  );
}
