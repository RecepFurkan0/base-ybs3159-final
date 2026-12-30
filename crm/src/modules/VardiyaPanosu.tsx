import { useMemo, useState } from "react";
import { useCanli } from "../app/canli";
import { usePano } from "../app/PanoFiltresi";
import { BugununIsleri } from "../components/BugununIsleri";
import { DurumRozeti, type RozetTuru } from "../components/DurumRozeti";
import { GrafikKabi } from "../components/GrafikKabi";
import { SutunGrafik } from "../components/Grafikler";
import { GunSecici } from "../components/GunSecici";
import { KpiKarti } from "../components/KpiKarti";
import { MusteriAdi } from "../components/MusteriProfili";
import { SiraliTablo, type SiraliSutun } from "../components/SiraliTablo";
import { VeriTablosu } from "../components/VeriTablosu";
import { sayi, yuzde } from "../domain/bicim";
import { gunGelisleri, gunlukDoluluk, gunOzeti, varsayilanGun } from "../domain/gunluk";
import { gunu } from "../domain/kurallar";
import { PANO_BUGUN, type PanoDurumu, type RezSatiri } from "../domain/pano";
import { rezervasyonYildizi } from "../domain/yildiz";

/** "10.00–12.00"; bitişi ertesi güne taşan tam gün kaydında yine yalnız saat */
export const saatAraligi = (r: RezSatiri) => `${r.b.StartAt.slice(11, 16).replace(":", ".")}${r.b.EndAt ? `–${r.b.EndAt.slice(11, 16).replace(":", ".")}` : ""}`;

const ROZET: Record<PanoDurumu, RozetTuru> = { Beklemede: "uyari", Onaylandı: "notr", Tamamlandı: "olumlu", İptal: "olumsuz", Gelmedi: "olumsuz" };

/** Vardiya yöneticisinin panosu: seçili günün gelişleri, saat saat doluluk, bekleyen işler. Para yok. */
export function VardiyaPanosu() {
  const v = usePano();
  const canli = useCanli();
  const bugun = gunu(new Date().toISOString());
  const [gun, setGun] = useState(() => varsayilanGun(v, bugun, PANO_BUGUN));
  const p = useMemo(() => ({ oz: gunOzeti(v, gun), l: gunGelisleri(v, gun), dol: gunlukDoluluk(v, gun) }), [v, gun]);
  const acikTalep = v.talepler.filter((t) => t.durum !== "Çözüldü").length;
  const enYogun = Math.max(...p.dol);

  const sutunlar: SiraliSutun<RezSatiri>[] = [
    { anahtar: "saat", baslik: "Saat", sirala: (r) => r.b.StartAt, hucre: (r) => <span className="tek-satir">{saatAraligi(r)}</span> },
    { anahtar: "ad", baslik: "Müşteri", sirala: (r) => r.ad, hucre: (r) => <div className="hucre-ad"><MusteriAdi id={r.musteri} ad={r.ad} />{r.site && <> <DurumRozeti tur="olumlu">Siteden</DurumRozeti></>}</div> },
    { anahtar: "alan", baslik: "Alan", sirala: (r) => r.alan, hucre: (r) => r.alan },
    { anahtar: "kisi", baslik: "Birim", sayi: true, sirala: (r) => r.b.UnitsReserved, hucre: (r) => sayi(r.b.UnitsReserved) },
    { anahtar: "durum", baslik: "Durum", sirala: (r) => r.durum, hucre: (r) => <DurumRozeti tur={r.b.Status === "check-in" ? "olumlu" : ROZET[r.durum]}>{r.b.Status === "check-in" ? "İçeride" : r.durum}</DurumRozeti> },
    { anahtar: "y", baslik: "Kazanacağı yıldız", sayi: true, hucre: (r) => sayi(rezervasyonYildizi({ ...r.b, Status: "tamamlandı" })) },
  ];

  return (
    <div className="yigin">
      <GunSecici gun={gun} sec={setGun} bugun={bugun} sonGun={PANO_BUGUN} />
      <p className="pano-ozet">
        Bu gün <strong>{sayi(p.oz.gelis)} rezervasyon</strong> var, <strong>{sayi(p.oz.musteri)} müşteri</strong> gelecek.
        {enYogun > 0 && <> En yoğun saat <strong>{String(p.dol.indexOf(enYogun)).padStart(2, "0")}.00</strong> (kabin ve odaların {yuzde(enYogun)} kadarı dolu).</>}
      </p>
      <div className="kpi-izgara">
        <KpiKarti baslik="Günün gelişleri" deger={sayi(p.oz.gelis)} aciklama={`${sayi(p.oz.beklemede)} tanesi henüz onaylanmadı.`} />
        <KpiKarti baslik="Şu an içeride" deger={sayi(p.oz.iceride)} aciklama="Check-in yapılmış, çıkışı işlenmemiş." />
        <KpiKarti baslik="Onay bekleyen site talebi" deger={sayi(canli.rezervasyon)} aciklama={<>Bütün tarihler. <a href="#/rezervasyonlar">Rezervasyonlar'da onayla</a></>} />
        <KpiKarti baslik="Açık destek" deger={sayi(acikTalep)} aciklama={<>Site mesajı ve kayıtlı talep. <a href="#/destek">Destek'e git</a></>} />
      </div>
      <div className="pano-ikili">
      <GrafikKabi baslik="Saat saat doluluk" aciklama="PODS kabinleri ve MEET odaları (25 birim). FOCUS masaları dahil değil."
        tablo={<VeriTablosu aciklama="Saat saat doluluk" satirAnahtari={(x) => x.h} satirlar={p.dol.map((x, h) => ({ h: `${String(h).padStart(2, "0")}.00`, x }))}
          sutunlar={[{ anahtar: "h", baslik: "Saat", hucre: (x) => x.h }, { anahtar: "x", baslik: "Doluluk", sayi: true, hucre: (x) => yuzde(x.x) }]} />}>
        <SutunGrafik ad="Saat saat doluluk" seriler={[{ ad: "Doluluk", renk: 1 }]} bicim={(x) => yuzde(x / 100)} eksenBicimi={(x) => `%${x}`}
          gruplar={p.dol.map((x, h) => ({ anahtar: String(h), kisa: h % 3 === 0 ? String(h).padStart(2, "0") : "", uzun: `${String(h).padStart(2, "0")}.00–${String((h + 1) % 24).padStart(2, "0")}.00`, degerler: [x * 100] }))} />
      </GrafikKabi>
      <BugununIsleri />
      </div>
      <section className="grafik grafik--genis" aria-labelledby="gelisler-baslik">
        <div className="kart-ust"><h3 id="gelisler-baslik" className="grafik__baslik">Günün gelişleri</h3><a href="#/kat-plani">Kat planında gör</a></div>
        <SiraliTablo aciklama="Seçili günün rezervasyonları" birim="rezervasyon" sutunlar={sutunlar} satirlar={p.l} satirAnahtari={(r) => r.b.BookingID}
          ilkSira={{ anahtar: "saat", yon: 1 }} bosBaslik="Bu gün rezervasyon yok" bosMetin="Başka bir gün seç." />
      </section>
    </div>
  );
}
