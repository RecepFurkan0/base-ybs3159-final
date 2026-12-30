import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useFiltre, usePano } from "../app/PanoFiltresi";
import { useRol } from "../app/RolSaglayici";
import { panoRolu } from "../app/roller";
import { istek, SunucuHatasi } from "../data/kaynak";
import { asistanOzeti, sorudakiDonem } from "../domain/asistanOzeti";
import { donemAdi } from "../domain/bicim";
import { PANO_BASI, type PanoFiltresi } from "../domain/pano";
import { MODULLER } from "./moduller";
import { useTahmin } from "./Tahmin";

/* Yönetici asistanı (Furkan, 2026-12-19): CRM hakkında soru yanıtlar, seçili dönemin raporunu yazar.
   Sunucuya yalnız isimsiz toplamlar gider; asistan hiçbir kaydı değiştirmez. Yazışma ekran açıkken bellekte durur. */

interface Cevap {
  cevap: string;
  ekran: string | null;
  taslak: string;
  kaynaksiz: string[];
  /** Cevap verilemedi: örnek sorular da gösterilir */
  oneri?: boolean;
}
/** Asistan başka bir dönem istiyor: CRM o dönemi hesaplar, soru yeniden gönderilir */
interface DonemIstegi {
  donem: { bas: string; bit: string };
}
interface Rapor {
  ozet: string;
  iyi: string[];
  dikkat: string[];
  oneriler: { is: string; neden: string; ekran: string | null }[];
  kaynaksiz: string[];
}
interface Mesaj {
  kim: "musteri" | "asistan";
  metin: string;
  /** Cevabın dayandığı dönem ve segment */
  kapsam?: string;
  yanit?: Cevap;
}

const ORNEKLER: Record<ReturnType<typeof panoRolu>, readonly string[]> = {
  sahip: ["Dün nasıl geçti?", "Gelir önceki döneme göre nasıl, en çok hangi alan değişti?", "Hangi kampanya işe yaradı, hangisi yaramadı?", "Uzun süredir gelmeyen müşterilere kısa bir mesaj yaz"],
  vardiya: ["Dün kaç kişi geldi?", "Yarın hangi saatlerde kaç personel lazım?", "Hangi destek konusu en çok tekrar ediyor?", "Önümüzdeki hafta en kalabalık gün hangisi?"],
  pazarlama: ["Geçen hafta kaç yeni müşteri geldi?", "Hangi kampanya işe yaradı, hangisi yaramadı?", "Kaybetme riski olan kaç müşteri var?", "Uzun süredir gelmeyen müşterilere kısa bir mesaj yaz"],
};
const kapsamYaz = ({ bas, bit, segment }: PanoFiltresi) => `${donemAdi(bas, bit)} ${bit.slice(0, 4)}${segment === null ? "" : segment === "Öğrenci" ? ", öğrenciler" : ", çalışanlar"}`;
const hataMetni = (e: unknown) => (e instanceof SunucuHatasi ? e.message : "Asistan cevap veremedi. Yeniden dene.");

function EkranBaglantisi({ ekran }: { ekran: string | null }) {
  const { bilgi } = useRol();
  const m = MODULLER.find((x) => x.yol === ekran);
  if (!m || !bilgi.ekranlar.includes(m.yol)) return null;
  return <a className="isler__eylem" href={`#/${m.yol}`}>{m.yol === "genel-bakis" ? bilgi.anaSayfa : m.ad} ekranını aç</a>;
}

function SayiUyarisi({ sayilar }: { sayilar: readonly string[] }) {
  if (sayilar.length === 0) return null;
  return <p className="asistan__uyari"><strong>Kontrol et:</strong> {sayilar.join(", ")} CRM özetinde yok. Kullanmadan önce ilgili ekrandan doğrula.</p>;
}

function Taslak({ metin }: { metin: string }) {
  const [durum, setDurum] = useState<"" | "tamam" | "hata">("");
  return (
    <div className="asistan__taslak">
      <blockquote>{metin}</blockquote>
      <button type="button" className="dugme dugme--ikincil" onClick={() => void navigator.clipboard.writeText(metin).then(() => setDurum("tamam"), () => setDurum("hata"))}>Taslağı kopyala</button>
      <span role="status" className="soluk-yazi"> {durum === "tamam" ? "Kopyalandı." : durum === "hata" ? "Kopyalanamadı; metni seçip kopyala." : "Mesaj gönderilmez, yalnız taslaktır."}</span>
    </div>
  );
}

function Liste({ baslik, satirlar }: { baslik: string; satirlar: readonly string[] }) {
  if (satirlar.length === 0) return null;
  return (
    <div>
      <h4>{baslik}</h4>
      <ul>{satirlar.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}

export function Asistan() {
  const v = usePano();
  const { m, hafta } = useTahmin();
  const { rol } = useRol();
  const { filtre } = useFiltre();
  const { bas, bit, segment } = filtre;
  const ozet = useMemo(() => asistanOzeti(v, { bas, bit, segment }, m, hafta, rol), [v, bas, bit, segment, m, hafta, rol]);
  const kapsam = kapsamYaz(filtre);

  const [mesajlar, setMesajlar] = useState<Mesaj[]>([]);
  const [metin, setMetin] = useState("");
  const [rapor, setRapor] = useState<{ r: Rapor; kapsam: string } | null>(null);
  const [mesgul, setMesgul] = useState<"" | "soru" | "rapor">("");
  const [hata, setHata] = useState<{ yer: "soru" | "rapor"; metin: string } | null>(null);
  const akis = useRef<HTMLDivElement>(null);
  const son = useRef<HTMLDivElement>(null);

  // Yeni cevabın başı görünür; sayfanın kendisi kaymaz
  useEffect(() => {
    if (akis.current && son.current) akis.current.scrollTop = son.current.offsetTop - akis.current.offsetTop - 8;
  }, [mesajlar, mesgul]);

  async function sor(soru: string) {
    const temiz = soru.trim();
    if (!temiz || mesgul) return;
    const yeni: Mesaj[] = [...mesajlar, { kim: "musteri", metin: temiz }];
    setMesajlar(yeni);
    setMetin("");
    setHata(null);
    setMesgul("soru");
    try {
      const govde = { tur: "soru", mesajlar: yeni.slice(-9).map((x) => ({ kim: x.kim, metin: x.metin.slice(0, 500) })) };
      const sorulan = sorudakiDonem(soru);
      let yanit: Cevap | DonemIstegi = sorulan ? { donem: sorulan } : await istek<Cevap | DonemIstegi>("POST", "crm/assistant", { ...govde, ozet });
      let yanitKapsami = kapsam;
      if ("donem" in yanit) {
        // Soruda başka bir dönem geçti (dün, mart ayı): aynı hesaplar o dönem için yapılır
        const d: PanoFiltresi = { ...yanit.donem, segment };
        if (d.bit < PANO_BASI) {
          const metin = `Kayıtlar ${donemAdi(PANO_BASI, PANO_BASI)} ${PANO_BASI.slice(0, 4)} tarihinde başlıyor; daha eski bir dönem için veri yok.`;
          yanit = { cevap: metin, ekran: null, taslak: "", kaynaksiz: [] };
        } else {
          if (d.bas < PANO_BASI) d.bas = PANO_BASI;
          yanitKapsami = kapsamYaz(d);
          yanit = await istek<Cevap>("POST", "crm/assistant", { ...govde, ozet: asistanOzeti(v, d, m, hafta, rol), donemBelli: true });
        }
      }
      setMesajlar([...yeni, { kim: "asistan", metin: yanit.cevap, kapsam: yanitKapsami, yanit }]);
    } catch (e) {
      setMesajlar(mesajlar);
      setMetin(temiz); // yeniden yazmak gerekmesin
      setHata({ yer: "soru", metin: hataMetni(e) });
    }
    setMesgul("");
  }

  async function raporYaz() {
    if (mesgul) return;
    setHata(null);
    setMesgul("rapor");
    try {
      setRapor({ r: await istek<Rapor>("POST", "crm/assistant", { tur: "rapor", ozet }), kapsam });
    } catch (e) {
      setHata({ yer: "rapor", metin: hataMetni(e) });
    }
    setMesgul("");
  }

  const gonder = (e: FormEvent) => { e.preventDefault(); void sor(metin); };
  const tus = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void sor(metin); }
  };

  const ornekler = ORNEKLER[panoRolu(rol)].map((x) => <button key={x} type="button" className="hap" disabled={mesgul !== ""} onClick={() => void sor(x)}>{x}</button>);

  return (
    <div className="yigin">
      <section className="grafik grafik--genis asistan" aria-labelledby="asistan-soru">
        <h3 id="asistan-soru" className="grafik__baslik">CRM'e sor</h3>
        <div ref={akis} className="asistan__akis" role="log" aria-live="polite" aria-label="Yazışma" tabIndex={0}>
          {mesajlar.length === 0 && (
            <div className="asistan__ornekler">
              <p className="soluk-yazi">Örneğin:</p>
              {ornekler}
            </div>
          )}
          {mesajlar.map((x, i) => (
            <div key={i} ref={i === mesajlar.length - 1 ? son : undefined} className={`asistan__mesaj asistan__mesaj--${x.kim}`}>
              <p>{x.metin}</p>
              {x.yanit && (
                <>
                  {x.yanit.taslak && <Taslak metin={x.yanit.taslak} />}
                  <SayiUyarisi sayilar={x.yanit.kaynaksiz} />
                  {x.yanit.oneri ? <div className="asistan__ornekler">{ornekler}</div> : <p className="asistan__kaynak"><span>Kaynak: CRM, {x.kapsam}</span> <EkranBaglantisi ekran={x.yanit.ekran} /></p>}
                </>
              )}
            </div>
          ))}
          {mesgul === "soru" && <p className="soluk-yazi">Kayıtlara bakılıyor…</p>}
        </div>
        {hata?.yer === "soru" && <p className="alan__hata" role="alert">{hata.metin}</p>}
        <form className="asistan__form" onSubmit={gonder}>
          <label className="gorunmez" htmlFor="asistan-metin">Sorun</label>
          <textarea id="asistan-metin" rows={2} maxLength={500} placeholder="Gelir, doluluk, müşteri, kampanya ya da personel sor" value={metin} onChange={(e) => setMetin(e.target.value)} onKeyDown={tus} />
          <button type="submit" className="dugme" disabled={mesgul !== ""}>Sor</button>
        </form>
        <p className="grafik__aciklama">Google Gemini'ye yalnız isimsiz toplamlar ve sorun gider. Soruya müşteri adı ya da iletişim bilgisi yazma. Asistan kayıt değiştirmez, mesaj göndermez.</p>
      </section>

      <section className="grafik grafik--genis asistan" aria-labelledby="asistan-rapor">
        <div className="kart-ust">
          <h3 id="asistan-rapor" className="grafik__baslik">Dönem raporu</h3>
          <button type="button" className="dugme" disabled={mesgul !== ""} onClick={() => void raporYaz()}>{mesgul === "rapor" ? "Yazılıyor…" : rapor ? "Yeniden yaz" : "Raporu yaz"}</button>
        </div>
        {hata?.yer === "rapor" && <p className="alan__hata" role="alert">{hata.metin}</p>}
        <div aria-live="polite">
          {!rapor && <p className="soluk-yazi">{kapsam} için iyi gidenleri, dikkat isteyenleri ve sıradaki 3 işi yazar.</p>}
          {rapor && (
            <div className="asistan__rapor">
              <p className="pano-ozet">{rapor.r.ozet}</p>
              <div className="grafik-izgara">
                <Liste baslik="İyi giden" satirlar={rapor.r.iyi} />
                <Liste baslik="Dikkat isteyen" satirlar={rapor.r.dikkat} />
              </div>
              <h4>Sıradaki 3 iş</h4>
              <ol className="isler__liste">
                {rapor.r.oneriler.map((x) => (
                  <li key={x.is} className="isler__is">
                    <div className="isler__metin"><strong>{x.is}</strong><p>{x.neden}</p></div>
                    <EkranBaglantisi ekran={x.ekran} />
                  </li>
                ))}
              </ol>
              <SayiUyarisi sayilar={rapor.r.kaynaksiz} />
              <p className="asistan__kaynak">Kaynak: CRM, {rapor.kapsam}. Yorumu yapay zeka yazdı, sayılar CRM'den.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
