import { useMemo, useState } from "react";
import { useFiltre, usePano } from "../app/PanoFiltresi";
import { useRol } from "../app/RolSaglayici";
import { useIslem, useVeri } from "../app/VeriSaglayici";
import { MusteriAdi } from "../components/MusteriProfili";
import { KpiKarti } from "../components/KpiKarti";
import { DurumRozeti, type RozetTuru } from "../components/DurumRozeti";
import { Arama, Filtre } from "../components/Form";
import { KisiHucresi } from "../components/KisiHucresi";
import { Modal } from "../components/Modal";
import { VeriTablosu, type Sutun } from "../components/VeriTablosu";
import { anAdi, aralikAdi, donemAdi, sayi, tl, yuzde } from "../domain/bicim";
import { ALAN_ADI, donemRezervasyonlari, rezervasyonOzeti } from "../domain/pano";
import { gunu, kalemTutari, simdikiGecisler } from "../domain/kurallar";
import { REZERVASYON_DURUMLARI, type Booking, type Contact, type Customer, type RezervasyonDurumu, type SiteBooking } from "../domain/tipler";
import { buyuk } from "./buyuk";

const ROZET: Record<RezervasyonDurumu, RozetTuru> = {
  beklemede: "uyari", "onaylandı": "olumlu", "check-in": "olumlu", "tamamlandı": "notr", iptal: "olumsuz", "no-show": "olumsuz",
};
const ISLEM: Partial<Record<RezervasyonDurumu, string>> = {
  "onaylandı": "Onayla", "check-in": "Check-in yap", "tamamlandı": "Tamamla", iptal: "İptal et", "no-show": "Gelmedi",
};
/** Geri dönüşü olmayan değişiklikler önce sorulur */
const SORULAN: Partial<Record<RezervasyonDurumu, string>> = { iptal: "Rezervasyonu iptal et", "no-show": "Gelmedi olarak işaretle" };
const SAYFA = 50;
const kucuk = (s: string) => s.toLocaleLowerCase("tr-TR");

interface Satir {
  b: Booking;
  musteri: Customer;
  iletisim?: Contact;
  site?: SiteBooking;
  yer: string;
  hizmet: string;
  tutar: number;
}

export function Rezervasyonlar() {
  const veri = useVeri();
  const v = usePano();
  const { filtre } = useFiltre();
  const oz = useMemo(() => rezervasyonOzeti(donemRezervasyonlari(v, filtre)), [v, filtre]);
  const [alan, setAlan] = useState("");
  const { rol, bilgi } = useRol();
  const { kaydet, tazele, mesgul, hata, hatayiSil } = useIslem();
  const [kaynak, setKaynak] = useState<"site" | "hepsi">(rol === "demo" ? "hepsi" : "site");
  const [durum, setDurum] = useState<RezervasyonDurumu | "">("");
  const [arama, setArama] = useState("");
  const [sinir, setSinir] = useState(SAYFA);
  const [soru, setSoru] = useState<{ s: Satir; durum: RezervasyonDurumu } | null>(null);

  const satirlar = useMemo<Satir[]>(() => {
    const musteri = new Map(veri.customers.map((m) => [m.CustomerID, m]));
    const iletisim = new Map(veri.contacts.map((c) => [c.CustomerID, c]));
    const site = new Map(veri.siteBookings.map((s) => [s.BookingID, s]));
    const yer = new Map(veri.spaces.map((a) => [a.SpaceID, a.SpaceName]));
    const hizmet = new Map(veri.services.map((h) => [h.ServiceID, h.ServiceName]));
    const kalemler = new Map<string, { adlar: string[]; tutar: number }>();
    for (const k of veri.bookingItems) {
      const x = kalemler.get(k.BookingID) ?? { adlar: [], tutar: 0 };
      x.adlar.push(`${hizmet.get(k.ServiceID)} × ${k.Quantity}`);
      x.tutar += kalemTutari(k);
      kalemler.set(k.BookingID, x);
    }
    return veri.bookings
      .map((b) => ({
        b,
        musteri: musteri.get(b.CustomerID)!,
        iletisim: iletisim.get(b.CustomerID),
        site: site.get(b.BookingID),
        yer: b.SpaceID ? yer.get(b.SpaceID)! : "Kafe",
        hizmet: kalemler.get(b.BookingID)?.adlar.join(", ") ?? "",
        tutar: kalemler.get(b.BookingID)?.tutar ?? 0,
      }))
      .sort((x, y) => (x.b.CreatedAt < y.b.CreatedAt ? 1 : -1));
  }, [veri]);

  const gorunen = useMemo(() => {
    const aranan = kucuk(arama.trim());
    return satirlar.filter((s) =>
      (kaynak === "site" ? s.site !== undefined : s.b.SpaceID !== null && gunu(s.b.StartAt) >= filtre.bas && gunu(s.b.StartAt) <= filtre.bit && (filtre.segment === null || v.segment.get(s.b.CustomerID) === filtre.segment)) &&
      (!durum || s.b.Status === durum) && (!alan || s.b.SpaceID === alan) &&
      (!aranan || [s.b.BookingID, s.site?.Code, s.musteri.DisplayName, s.iletisim?.Email, s.iletisim?.Phone].some((x) => x && kucuk(x).includes(aranan))));
  }, [satirlar, kaynak, durum, alan, arama, filtre, v]);
  const bekleyen = satirlar.filter((s) => s.site && s.b.Status === "beklemede").length;

  const degistir = async (s: Satir, yeni: RezervasyonDurumu) => {
    await kaydet("PATCH", "crm/bookings", { id: s.b.BookingID, durum: yeni });
    setSoru(null);
  };
  const tikla = (s: Satir, yeni: RezervasyonDurumu) => {
    hatayiSil();
    if (SORULAN[yeni]) setSoru({ s, durum: yeni });
    else void degistir(s, yeni);
  };

  const sutunlar: Sutun<Satir>[] = [
    { anahtar: "kod", baslik: "Kod", hucre: (s) => <div><strong className="tek-satir">{s.site?.Code ?? s.b.BookingID}</strong><div className="hucre-ek">{anAdi(s.b.CreatedAt)}</div></div> },
    {
      anahtar: "kisi", baslik: "Müşteri", hucre: (s) => (
        <KisiHucresi ad={<MusteriAdi id={s.musteri.CustomerID} ad={s.musteri.DisplayName} />} sentetik={s.musteri.IsSynthetic}>
          {s.iletisim && (
            <div className="hucre-ek">
              <a href={`tel:${s.iletisim.Phone.replace(/[^+\d]/g, "")}`}>{s.iletisim.Phone}</a>
              <br />
              <a href={`mailto:${s.iletisim.Email}`}>{s.iletisim.Email}</a>
            </div>
          )}
        </KisiHucresi>
      ),
    },
    { anahtar: "zaman", baslik: "Geliş", hucre: (s) => <div className="hucre-ad">{aralikAdi(s.b.StartAt, s.b.EndAt)}</div> },
    { anahtar: "yer", baslik: "Yer", hucre: (s) => <div className="hucre-ad">{s.yer}<div className="hucre-ek">{s.site && `${s.site.PartySize} kişi, `}{s.hizmet}</div></div> },
    // Vardiya yöneticisi parayı görmez (sunucu tutarları da göndermez)
    ...(bilgi.para ? [{ anahtar: "tutar", baslik: "Tutar", sayi: true, hucre: (s: Satir) => <span className="tek-satir">{tl(s.tutar)}</span> }] : []),
    { anahtar: "durum", baslik: "Durum", hucre: (s) => <DurumRozeti tur={ROZET[s.b.Status]}>{buyuk(s.b.Status)}</DurumRozeti> },
    ...(bilgi.rezervasyon ? [{
      anahtar: "islem", baslik: "İşlem", hucre: (s: Satir) => (
        <div className="islemler">
          {simdikiGecisler(s.b, Date.now()).map((d) => (
            <button key={d} type="button" className={SORULAN[d] ? "dugme dugme--ikincil" : "dugme"} aria-disabled={mesgul} aria-label={`${ISLEM[d]}: ${s.site?.Code ?? s.b.BookingID}`} onClick={() => tikla(s, d)}>
              {ISLEM[d]}
            </button>
          ))}
        </div>
      ),
    }] : []),
  ];

  return (
    <div className="yigin">
      <p className="pano-ozet"><strong>{donemAdi(filtre.bas, filtre.bit)}</strong> döneminde başlayan alan rezervasyonları{filtre.segment && `, ${filtre.segment.toLocaleLowerCase("tr-TR")} müşteriler`}. Siteden gelen rezervasyon birkaç saniye içinde listeye düşer ve onay bekler.</p>
      <div className="kpi-izgara kpi-izgara--alti">
        <KpiKarti baslik="Toplam" deger={sayi(oz.toplam)} aciklama={oz.iptalOrani === null ? undefined : `İptal oranı ${yuzde(oz.iptalOrani)}`} />
        <KpiKarti baslik="Onay bekliyor" deger={sayi(oz.beklemede)} aciklama={oz.beklemede > 0 && (
          <button type="button" className="metin-dugme" onClick={() => { setKaynak("hepsi"); setDurum("beklemede"); setAlan(""); setArama(""); setSinir(SAYFA); }}>Listede göster</button>
        )} />
        <KpiKarti baslik="Onaylandı" deger={sayi(oz.onaylandi)} />
        <KpiKarti baslik="Tamamlandı" deger={sayi(oz.tamamlandi)} aciklama="Check-in yapılanlar dahil." />
        <KpiKarti baslik="İptal" deger={sayi(oz.iptal)} />
        <KpiKarti baslik="Gelmedi" deger={sayi(oz.gelmedi)} />
      </div>
      <section aria-label="Filtreler">
        <div className="filtreler">
          <Filtre etiket="Kayıtlar" deger={kaynak} degisti={(k) => { setKaynak(k); setSinir(SAYFA); }} secenekler={[{ deger: "site", etiket: "Siteden gelenler (bütün tarihler)" }, { deger: "hepsi", etiket: "Seçili dönemdeki rezervasyonlar" }]} />
          <Filtre etiket="Durum" deger={durum} degisti={(d) => { setDurum(d); setSinir(SAYFA); }} secenekler={[{ deger: "", etiket: "Bütün durumlar" }, ...REZERVASYON_DURUMLARI.map((d) => ({ deger: d, etiket: buyuk(d) }))]} />
          <Filtre etiket="Alan" deger={alan} degisti={(a) => { setAlan(a); setSinir(SAYFA); }} secenekler={[{ deger: "", etiket: "Bütün alanlar" }, ...Object.entries(ALAN_ADI).map(([d, e]) => ({ deger: d, etiket: e }))]} />
          <Arama etiket="Kod, ad, telefon ya da e-posta" deger={arama} degisti={(a) => { setArama(a); setSinir(SAYFA); }} />
          <button type="button" className="dugme dugme--ikincil filtreler__dugme" aria-disabled={mesgul} onClick={() => void tazele()}>Yenile</button>
        </div>
        <p className="filtre-ozeti" role="status">
          <strong>{sayi(gorunen.length)} kayıt</strong>. Siteden gelen {sayi(bekleyen)} rezervasyon onay bekliyor.
          {kaynak === "site" && " Üstteki sayılar seçili dönemin bütün rezervasyonlarını, bu liste yalnız siteden gelenleri gösterir."}
        </p>
      </section>
      {hata && <p className="durum durum--hata" role="alert">{hata}</p>}
      <VeriTablosu
        aciklama="Rezervasyonlar" sutunlar={sutunlar} satirlar={gorunen.slice(0, sinir)} satirAnahtari={(s) => s.b.BookingID}
        bosBaslik="Bu filtrede rezervasyon yok" bosMetin={kaynak === "site" ? "Siteden yapılan rezervasyonlar burada görünür." : "Filtreleri değiştir."}
      />
      {gorunen.length > sinir && (
        <button type="button" className="dugme dugme--ikincil ortala" onClick={() => setSinir((n) => n + SAYFA)}>
          {sayi(Math.min(SAYFA, gorunen.length - sinir))} kayıt daha göster
        </button>
      )}
      <Modal acik={soru !== null} baslik={(soru && SORULAN[soru.durum]) ?? ""} kapat={() => setSoru(null)}>
        {soru && (
          <>
            <p>{soru.s.musteri.DisplayName}, {soru.s.yer}, {aralikAdi(soru.s.b.StartAt, soru.s.b.EndAt)}. Bu değişiklik geri alınamaz{soru.durum === "iptal" && " ve yer yeniden açılır"}.</p>
            <button type="button" className="dugme modal__eylem" aria-disabled={mesgul} onClick={() => void degistir(soru.s, soru.durum)}>{SORULAN[soru.durum]}</button>
          </>
        )}
      </Modal>
    </div>
  );
}
