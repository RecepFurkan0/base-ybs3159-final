import { useMemo, useState } from "react";
import { useFiltre, usePano } from "../app/PanoFiltresi";
import { BugununIsleri } from "../components/BugununIsleri";
import { GrafikKabi } from "../components/GrafikKabi";
import { DegisimRozeti, KpiKarti } from "../components/KpiKarti";
import { CizgiGrafik, Cubuklar } from "../components/PanoGrafik";
import { SutunGrafik } from "../components/Grafikler";
import { VeriTablosu } from "../components/VeriTablosu";
import { ayAdi, ayKisa, degisim, donemAdi, tl, tlEksen, tlKisa, yuzde, sayi, type Degisim } from "../domain/bicim";
import { gunu } from "../domain/kurallar";
import { alanGeliri, aylikGelir, gelirTrendi, haftaGunu, musteriSayilari, ozet, saatlikDolulukOrani, varsayilanTrend, type TrendBirimi, type TrendNoktasi, yakinRezervasyonlar } from "../domain/pano";

const GUNLER = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const gunAdi = (g: string) => `${Number(g.slice(8))} ${ayAdi(g.slice(0, 7)).split(" ")[0]}`;
const trendAdi = (n: TrendNoktasi, b: TrendBirimi) =>
  b === "ay" ? ayAdi(n.anahtar.slice(0, 7)) : b === "hafta" ? `${gunAdi(n.anahtar)} haftası` : `${GUNLER[haftaGunu(n.anahtar)]}, ${gunAdi(n.anahtar)}`;

function Kiyas({ d, artisIyi = true }: { d: Degisim | null; artisIyi?: boolean }) {
  return d ? <><DegisimRozeti degisim={d} artisIyi={artisIyi} /> önceki döneme göre</> : <>Karşılaştırma yok</>;
}

export function GenelBakis() {
  const v = usePano();
  const { filtre } = useFiltre();
  const [secilenTrend, setTrend] = useState<TrendBirimi | null>(null);
  const [trendTablo, setTrendTablo] = useState(false);
  const birim = secilenTrend ?? varsayilanTrend(filtre);

  const p = useMemo(() => ({
    o: ozet(v, filtre),
    trend: gelirTrendi(v, filtre, birim),
    aylar: aylikGelir(v, filtre),
    alan: alanGeliri(v, filtre),
    saat: saatlikDolulukOrani(v, filtre),
    musteri: musteriSayilari(v, filtre.segment),
  }), [v, filtre, birim]);
  const { simdi: s, onceki: o, d } = p.o;
  const bugun = gunu(new Date().toISOString());
  const yakin = useMemo(() => yakinRezervasyonlar(v, bugun, filtre.segment), [v, bugun, filtre.segment]);
  const acikMesaj = v.veri.messages.filter((m) => m.Status !== "çözüldü").length;
  const enYogun = Math.max(...p.saat);

  return (
    <div className="yigin">
      <section className="pano-ozet" aria-label="Özet">
        <p>
          <strong>{donemAdi(d.bas, d.bit)}</strong> döneminde gelir <strong>{tl(s.gelir)}</strong> oldu
          {o && o.gelir > 0 ? <>; önceki eş döneme göre değişim <strong>{degisim(s.gelir, o.gelir, "miktar")?.metin}</strong></> : null}.
          MEET odaları ve PODS kabinleri açık saatlerin <strong>{yuzde(s.doluluk)}</strong> kadarında doluydu.
        </p>
        <p className="pano-ozet__alt">{d.onceki ? `Önceki eş dönem: ${donemAdi(d.onceki.bas, d.onceki.bit)}.` : "Önceki dönem kayıtların başladığı 1 Ocak'tan önceye düştüğü için karşılaştırma yok."}</p>
      </section>

      <div className="kpi-izgara">
        <KpiKarti baslik="Gelir" deger={tlKisa(s.gelir)} kiyas={<Kiyas d={degisim(s.gelir, o?.gelir ?? null, "miktar")} />}
          tanim={{ soru: "BASE bu dönemde ne kadar kazandı?", formul: "Gelinen rezervasyonların alan ücreti + kafe harcaması − indirim − iade", kaynak: "Rezervasyonlar ve hizmet kalemleri.",
            hesap: [["Seçili dönem", tl(s.gelir)], ["Önceki dönem", o ? tl(o.gelir) : "—"]], not: "Üyelik ödemeleri ve maliyetler dahil değil." }} />
        <KpiKarti baslik="Oda ve kabin doluluğu" deger={yuzde(s.doluluk)} kiyas={<Kiyas d={degisim(s.doluluk, o?.doluluk ?? null, "oran")} />}
          tanim={{ soru: "Kabinler ve odalar ne kadar doluydu?", formul: "Rezerve birim-saat ÷ açık birim-saat (24 saat)", kaynak: "Rezervasyonlar: 8 PODS kabini ve 17 MEET odası.",
            hesap: [["Seçili dönem", yuzde(s.doluluk)], ["Önceki dönem", o ? yuzde(o.doluluk) : "—"]], not: "İptaller yer tutmaz. FOCUS masaları dahil değil." }} />
        <KpiKarti baslik="Aktif müşteri" deger={sayi(s.aktif)} kiyas={<Kiyas d={degisim(s.aktif, o?.aktif ?? null, "miktar")} />} aciklama={`Dönemde gelen. Kayıtlı müşteri ${sayi(p.musteri.kayitli)}.`}
          tanim={{ soru: "Kaç farklı kişi geldi?", formul: "Dönemde en az bir kez gelen benzersiz müşteri: alan kullanan ya da kafeden alışveriş yapan", kaynak: "Rezervasyonlar ve kafe alışverişleri.",
            hesap: [["Seçili dönem", sayi(s.aktif)], ["Önceki dönem", o ? sayi(o.aktif) : "—"], ["Bütün geçmişte gelen", sayi(p.musteri.gelen)], ["Kayıtlı, henüz gelmemiş", sayi(p.musteri.gelmeyen)], ["Kayıtlı müşteri", sayi(p.musteri.kayitli)]] }} />
        <KpiKarti baslik="Bugünkü rezervasyon" deger={sayi(yakin.bugun)} kiyas={<>Bu hafta {sayi(yakin.hafta)} · açık mesaj {sayi(acikMesaj)}</>}
          tanim={{ soru: "Bugün ve bu hafta kaç rezervasyon var?", formul: "Bugün başlayan, iptal edilmemiş alan rezervasyonu", kaynak: "Rezervasyonlar ve site mesajları.",
            hesap: [[`Bugün, ${donemAdi(bugun, bugun)}`, sayi(yakin.bugun)], ["Bu hafta", sayi(yakin.hafta)], ["Çözülmemiş site mesajı", sayi(acikMesaj)]], not: "Takvimdeki bugüne bakar, dönem seçiminden etkilenmez." }} />
      </div>

      <div className="pano-ikili pano-ikili--uc">
      <section className="grafik" aria-labelledby="trend-baslik">
        <div className="kart-ust">
          <h3 id="trend-baslik" className="grafik__baslik">Gelir trendi</h3>
          <div className="hap-grup" role="group" aria-label="Gelir trendinin aralığı">
            {(["gun", "hafta", "ay"] as const).map((b) => (
              <button key={b} type="button" className="hap" aria-pressed={birim === b} onClick={() => setTrend(b)}>{{ gun: "Günlük", hafta: "Haftalık", ay: "Aylık" }[b]}</button>
            ))}
            <button type="button" className="metin-dugme" aria-label={`${trendTablo ? "Grafik" : "Tablo"}: Gelir trendi`} onClick={() => setTrendTablo(!trendTablo)}>{trendTablo ? "Grafik" : "Tablo"}</button>
          </div>
        </div>
        <div className="grafik__alan">
          {trendTablo ? (
            <VeriTablosu aciklama="Gelir trendi" satirAnahtari={(x) => x.ad}
              satirlar={birim === "ay" ? p.aylar.map((n) => ({ ad: ayAdi(n.anahtar.slice(0, 7)) + (n.secili ? "" : " (seçili dönemin dışında)"), gelir: n.gelir })) : p.trend.map((n) => ({ ad: trendAdi(n, birim) + (n.kismi ? ` (yalnız ${donemAdi(n.bas, n.bit)})` : ""), gelir: n.gelir }))}
              sutunlar={[{ anahtar: "a", baslik: "Dönem", hucre: (x) => x.ad }, { anahtar: "g", baslik: "Gelir", sayi: true, hucre: (x) => tl(x.gelir) }]} />
          ) : birim === "ay" ? (
            <SutunGrafik ad="Aylık gelir" seriler={[{ ad: "Gelir", renk: 1 }]} bicim={tl} eksenBicimi={tlEksen}
              gruplar={p.aylar.map((n) => ({ anahtar: n.anahtar, kisa: ayKisa(n.anahtar.slice(0, 7)), uzun: `${ayAdi(n.anahtar.slice(0, 7))}${n.secili ? "" : " (seçili dönemin dışında)"}`, degerler: [n.gelir], soluk: !n.secili }))} />
          ) : (
            <CizgiGrafik ad={birim === "hafta" ? "Haftalık gelir" : "Günlük gelir"} bicim={tl} eksenBicimi={tlEksen}
              noktalar={p.trend.map((n) => ({ anahtar: n.anahtar, kisa: gunAdi(n.anahtar), uzun: trendAdi(n, birim), deger: n.gelir, kismi: n.kismi, not: n.kismi ? `Yalnız ${donemAdi(n.bas, n.bit)} sayıldı` : undefined }))} />
          )}
        </div>
        {trendTablo ? null : birim === "ay" ? (
          <p className="grafik__aciklama">Bütün aylar görünür; koyu çubuklar seçili döneme giren aylar. Her çubuk ayın tamamının gelirini gösterir.</p>
        ) : p.trend.some((n) => n.kismi) && <p className="grafik__aciklama">İçi boş noktalar dönemin yalnız bir kısmını kapsar.</p>}
      </section>
      <BugununIsleri />
        <GrafikKabi baslik="Alan türüne göre gelir" aciklama="Kafe, masada ve odada alınanları da kapsar." tablo={
          <VeriTablosu aciklama="Alan türüne göre gelir" satirAnahtari={(x) => x.alan} satirlar={p.alan}
            sutunlar={[{ anahtar: "a", baslik: "Alan", hucre: (x) => x.alan }, { anahtar: "g", baslik: "Gelir", sayi: true, hucre: (x) => tl(x.gelir) }]} />
        }>
          <Cubuklar ad="Alan türüne göre gelir" satirlar={p.alan.map((x) => ({ ad: x.alan, deger: x.gelir, metin: tlKisa(x.gelir) }))} />
        </GrafikKabi>
      </div>

      <GrafikKabi genis baslik="Saatlere göre oda ve kabin doluluğu" aciklama={`En yoğun saat ${String(p.saat.indexOf(enYogun)).padStart(2, "0")}.00 (${yuzde(enYogun)}).`} tablo={
        <VeriTablosu aciklama="Saatlere göre oda ve kabin doluluğu" satirAnahtari={(x) => x.saat} satirlar={p.saat.map((x, h) => ({ saat: `${String(h).padStart(2, "0")}.00`, x }))}
          sutunlar={[{ anahtar: "s", baslik: "Saat", hucre: (r) => r.saat }, { anahtar: "d", baslik: "Doluluk", sayi: true, hucre: (r) => yuzde(r.x) }]} />
      }>
        <SutunGrafik ad="Saat dilimlerine göre doluluk" seriler={[{ ad: "Doluluk", renk: 1 }]} bicim={(x) => yuzde(x / 100)} eksenBicimi={(x) => `%${x}`}
          gruplar={p.saat.map((x, h) => ({ anahtar: String(h), kisa: h % 3 === 0 ? String(h).padStart(2, "0") : "", uzun: `${String(h).padStart(2, "0")}.00–${String((h + 1) % 24).padStart(2, "0")}.00`, degerler: [x * 100] }))} />
      </GrafikKabi>
    </div>
  );
}
