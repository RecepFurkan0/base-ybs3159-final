import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useRol } from "../app/RolSaglayici";
import { useIslem, useVeri } from "../app/VeriSaglayici";
import { DurumRozeti } from "../components/DurumRozeti";
import { Modal } from "../components/Modal";
import { MusteriAdi } from "../components/MusteriProfili";
import { anAdi, aralikAdi, ayAdi } from "../domain/bicim";
import { anlik, enYogunAn, gunBasi, gununKayitlari, saatlikDoluluk, yerlestir, type BirimAni, type BirimDurumu } from "../domain/katPlani";
import { simdikiGecisler } from "../domain/kurallar";
import type { Booking, RezervasyonDurumu } from "../domain/tipler";
import { buyuk } from "./buyuk";
import { KatKrokisi } from "./KatKrokisi";

/** three yalnız 3B görünüm açılınca iner */
const Kafe3B = lazy(() => import("./Kafe3B"));

const SAAT = 3_600_000;
/** Bir saatin ekranda kaldığı süre; 3B'de gelenler masasına yürüyebilsin diye uzun */
const OYNATMA = { iki: 700, uc: 1700 };
const GORUNUM_KAYDI = "base-crm-kat-gorunumu";
type Gorunum = "3b" | "2b";
/** Seçim hatırlanır; ilk açılışta geniş ekranda 3B, telefonda 2B */
const ilkGorunum = (): Gorunum => {
  const k = localStorage.getItem(GORUNUM_KAYDI);
  return k === "3b" || k === "2b" ? k : matchMedia("(min-width: 901px)").matches ? "3b" : "2b";
};
const MASA_KOLTUK = 20;
const ODA_KISI: Record<string, 2 | 4 | 8 | 12> = { SP5: 2, SP3: 4, SP4: 8, SP6: 12 };
/** Plandan yapılabilen, geri alınabilir işlemler; iptal ve "gelmedi" Rezervasyonlar ekranında */
const ISLEM: Partial<Record<RezervasyonDurumu, string>> = { "onaylandı": "Onayla", "check-in": "Check-in yap" };

const istanbul = (ms: number) => new Date(ms + 3 * SAAT).toISOString();
const bugun = () => istanbul(Date.now()).slice(0, 10);
const gunEkle = (gun: string, n: number) => istanbul(gunBasi(gun) + n * 24 * SAAT + 12 * SAAT).slice(0, 10);
const saatYaz = (h: number) => `${String(h).padStart(2, "0")}.00`;
const gunYaz = (gun: string) => `${Number(gun.slice(8))} ${ayAdi(gun.slice(0, 7))}`;

function birimAdi(alan: string, u: number): string {
  if (alan === "SP1") return `PODS kabin ${u + 1}`;
  if (alan === "SP2") return `FOCUS masa ${Math.floor(u / MASA_KOLTUK) + 1}, koltuk ${(u % MASA_KOLTUK) + 1}`;
  if (alan === "SP6") return "MEET oda, 12 kişilik";
  return `MEET oda ${u + 1}, ${ODA_KISI[alan] ?? ""} kişilik`;
}
const durumAdi = (d: BirimDurumu) => (d === "dolu" ? "dolu" : "onay bekliyor");

type Secim = { alan: string; birim: number };
interface Bildirim { id: string; metin: string; gun: string; saat: number }

/** Bir bölgedeki birimler tek sekme durağıdır; ok tuşları bölge içinde gezer. */
function Bolge({ ad, sayac, sinif, children }: { ad: string; sayac: ReactNode; sinif: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const dugmeler = () => [...(ref.current?.querySelectorAll<HTMLButtonElement>("button[data-birim]") ?? [])];
  useEffect(() => { dugmeler().forEach((d, i) => { d.tabIndex = i === 0 ? 0 : -1; }); }, []);
  const tus = (e: KeyboardEvent) => {
    const l = dugmeler();
    const i = l.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const hedef = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key];
    if (hedef === undefined) return;
    e.preventDefault();
    const d = l[Math.max(0, Math.min(l.length - 1, hedef))]!;
    l.forEach((x) => { x.tabIndex = x === d ? 0 : -1; });
    d.focus();
  };
  return (
    <section className={`kat__bolge ${sinif}`} aria-label={ad}>
      <h3 className="kat__baslik">{ad} <span>{sayac}</span></h3>
      <div ref={ref} className="kat__birimler" onKeyDown={tus}>{children}</div>
    </section>
  );
}

export function KatPlani() {
  const veri = useVeri();
  const { kaydet, mesgul, hata, hatayiSil } = useIslem();
  const { bilgi } = useRol();

  const yerlesim = useMemo(() => yerlestir(veri.bookings, veri.spaces), [veri.bookings, veri.spaces]);
  const yogun = useMemo(() => enYogunAn(veri.bookings, veri.spaces), [veri.bookings, veri.spaces]);
  const yogunGun = yogun?.gun ?? null;
  const ilk = useMemo(() => {
    const b = bugun();
    if (gununKayitlari(veri.bookings, b).length > 0 || yogun === null) return { gun: b, saat: Number(istanbul(Date.now()).slice(11, 13)), bos: false };
    return { gun: yogun.gun, saat: yogun.saat, bos: true };
    // Yalnız ilk açılışta seçilir; sonraki veri yenilemeleri kullanıcının seçimini değiştirmez
  }, []);
  const [gun, setGun] = useState(ilk.gun);
  const [saat, setSaat] = useState(ilk.saat);
  const [oynuyor, setOynuyor] = useState(false);
  const [secim, setSecim] = useState<Secim | null>(null);
  const [vurgu, setVurgu] = useState<string | null>(null);
  const [bildirimler, setBildirimler] = useState<Bildirim[]>([]);
  const [gorunum, setGorunum] = useState<Gorunum>(ilkGorunum);
  const [webgl, setWebgl] = useState(true);
  const [tam, setTam] = useState(false);
  const uc = gorunum === "3b" && webgl;
  const gorunumSec = (g: Gorunum) => { localStorage.setItem(GORUNUM_KAYDI, g); setGorunum(g); setWebgl(true); };
  useEffect(() => {
    if (!tam) return;
    // Esc tarayıcının tam ekranını kendisi kapatır; tarayıcı tam ekrana izin vermediyse burada kapanır
    const f = () => { if (document.fullscreenElement === null) setTam(false); };
    const k = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) setTam(false); };
    document.addEventListener("fullscreenchange", f);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("fullscreenchange", f); document.removeEventListener("keydown", k); if (document.fullscreenElement) void document.exitFullscreen(); };
  }, [tam]);

  const kayitlar = useMemo(() => gununKayitlari(veri.bookings, gun), [veri.bookings, gun]);
  const saatlik = useMemo(() => saatlikDoluluk(kayitlar, gun), [kayitlar, gun]);
  const t = gunBasi(gun) + saat * SAAT;
  const plan = useMemo(() => anlik(kayitlar, veri.spaces, yerlesim, t), [kayitlar, veri.spaces, yerlesim, t]);
  const alan = useMemo(() => new Map(veri.spaces.map((s) => [s.SpaceID, s])), [veri.spaces]);
  const musteri = useMemo(() => new Map(veri.customers.map((c) => [c.CustomerID, c])), [veri.customers]);
  const site = useMemo(() => new Map(veri.siteBookings.map((s) => [s.BookingID, s])), [veri.siteBookings]);
  const toplamBirim = veri.spaces.reduce((n, s) => n + s.SellableUnits, 0);

  // Oynat: saat saat ilerler, gün bitince durur
  useEffect(() => {
    if (!oynuyor) return;
    const id = window.setInterval(() => setSaat((h) => { if (h >= 23) { setOynuyor(false); return h; } return h + 1; }), uc ? OYNATMA.uc : OYNATMA.iki);
    return () => window.clearInterval(id);
  }, [oynuyor, uc]);

  // Canlı izleme veri sağlayıcıda: yeni kayıt gelince veri yenilenir, aşağıdaki etki planı o saate götürür

  // Siteden yeni rezervasyon gelince plan o saate gider ve yeri vurgulanır
  const bilinen = useRef<Set<string> | null>(null);
  const oynuyorRef = useRef(oynuyor);
  oynuyorRef.current = oynuyor;
  useEffect(() => {
    const simdiki = new Set(veri.siteBookings.map((s) => s.BookingID));
    const onceki = bilinen.current;
    bilinen.current = simdiki;
    if (onceki === null) return;
    const yeniler = veri.bookings.filter((b) => simdiki.has(b.BookingID) && !onceki.has(b.BookingID) && b.SpaceID !== null);
    if (yeniler.length === 0) return;
    const ekle = yeniler.map((b): Bildirim => {
      const u = yerlesim.birimler.get(b.BookingID)?.[0];
      const yer = u === undefined ? alan.get(b.SpaceID!)?.SpaceName : birimAdi(b.SpaceID!, u);
      return { id: b.BookingID, metin: `Yeni rezervasyon: ${site.get(b.BookingID)?.Code ?? b.BookingID}, ${yer}, ${aralikAdi(b.StartAt, b.EndAt)}`, gun: b.StartAt.slice(0, 10), saat: Number(b.StartAt.slice(11, 13)) };
    });
    setBildirimler((l) => [...ekle, ...l].slice(0, 3));
    const son = ekle[0]!;
    if (!oynuyorRef.current) { setGun(son.gun); setSaat(son.saat); }
    setVurgu(son.id);
  }, [veri.siteBookings, veri.bookings, yerlesim, alan, site]);
  useEffect(() => {
    if (vurgu === null) return;
    const id = window.setTimeout(() => setVurgu(null), 14_000);
    return () => window.clearTimeout(id);
  }, [vurgu]);

  // Odadaki kişi sayısı yalnız siteden gelen kayıtta bilinir; diğerinde yalnız rezervasyon sahibi gösterilir
  const kisi = useCallback((x: BirimAni) => ({ sayi: x.b.SpaceID === "SP2" || x.b.SpaceID === "SP1" ? 1 : site.get(x.b.BookingID)?.PartySize ?? 1, ogrenci: musteri.get(x.b.CustomerID)?.CustomerType === "öğrenci" }), [site, musteri]);
  const sayac = (id: string) => {
    const l = plan.alanlar.get(id) ?? [];
    return `${l.filter(Boolean).length} / ${l.length} dolu`;
  };
  const ozet = veri.spaces
    .map((s) => `${s.SpaceName}: ${(plan.alanlar.get(s.SpaceID) ?? []).filter(Boolean).length} / ${s.SellableUnits}`).join(", ");

  const etiket = (id: string, u: number, x: BirimAni | null) =>
    x ? `${birimAdi(id, u)}: ${durumAdi(x.durum)}, ${musteri.get(x.b.CustomerID)?.DisplayName ?? x.b.CustomerID}, ${aralikAdi(x.b.StartAt, x.b.EndAt).slice(-11)}` : `${birimAdi(id, u)}: boş`;
  const birim = (id: string, u: number, x: BirimAni | null, icerik: ReactNode, sinif: string) => (
    <button
      key={u} type="button" data-birim className={`kat__birim ${sinif}`} data-durum={x?.durum} data-vurgu={x && vurgu === x.b.BookingID ? "" : undefined}
      aria-label={etiket(id, u, x)} title={etiket(id, u, x)} onClick={() => { hatayiSil(); setSecim({ alan: id, birim: u }); }}
    >
      {icerik}
    </button>
  );
  const birimler = (id: string, sinif: string, icerik: (u: number) => ReactNode) => (plan.alanlar.get(id) ?? []).map((x, u) => birim(id, u, x, icerik(u), sinif));

  const koltuklar = plan.alanlar.get("SP2") ?? [];
  const masalar = Array.from({ length: Math.ceil(koltuklar.length / MASA_KOLTUK) }, (_, m) => koltuklar.slice(m * MASA_KOLTUK, (m + 1) * MASA_KOLTUK));

  // Seçilen birimin bilgisi
  const secili = secim ? plan.alanlar.get(secim.alan)?.[secim.birim] ?? null : null;
  const siradaki = secim && !secili
    ? kayitlar.filter((b) => b.SpaceID === secim.alan && Date.parse(b.StartAt) > t && yerlesim.birimler.get(b.BookingID)?.includes(secim.birim)).sort((a, b) => (a.StartAt < b.StartAt ? -1 : 1))[0]
    : undefined;
  const ayrinti = (b: Booking, durum: BirimDurumu) => {
    const kod = site.get(b.BookingID);
    const m = musteri.get(b.CustomerID);
    return (
      <>
        <dl className="kat__ayrinti">
          <dt>Müşteri</dt><dd>{m ? <MusteriAdi id={m.CustomerID} ad={m.DisplayName} /> : b.CustomerID}{m && !m.IsSynthetic && " (siteden)"}</dd>
          <dt>Zaman</dt><dd>{aralikAdi(b.StartAt, b.EndAt)}</dd>
          <dt>Durum</dt><dd><DurumRozeti tur={durum === "dolu" ? "olumlu" : "uyari"}>{buyuk(b.Status)}</DurumRozeti></dd>
          <dt>Kayıt</dt><dd>{kod ? `${kod.Code}, ${kod.PartySize} kişi` : b.BookingID}</dd>
        </dl>
        <div className="islemler kat__islemler">
          {bilgi.rezervasyon && simdikiGecisler(b, Date.now()).filter((d) => ISLEM[d]).map((d) => (
            <button key={d} type="button" className="dugme" aria-disabled={mesgul} onClick={() => void kaydet("PATCH", "crm/bookings", { id: b.BookingID, durum: d })}>{ISLEM[d]}</button>
          ))}
        </div>
        {hata && <p className="durum durum--hata" role="alert">{hata}</p>}
        {bilgi.rezervasyon && <p className="kat__not"><a href="#/rezervasyonlar">Rezervasyonlar</a> ekranında iptal edebilir ya da "gelmedi" olarak işaretleyebilirsin.</p>}
      </>
    );
  };

  return (
    <div className="yigin">
      <section className="kat__arac" aria-label="Gün ve saat">
        <div className="filtreler">
          <button type="button" className="dugme dugme--ikincil" onClick={() => setGun((g) => gunEkle(g, -1))}>Önceki gün</button>
          <div className="alan kat__tarih">
            <label htmlFor="kat-gun">Gün</label>
            <input id="kat-gun" type="date" value={gun} onChange={(e) => e.target.value && setGun(e.target.value)} />
          </div>
          <button type="button" className="dugme dugme--ikincil" onClick={() => setGun((g) => gunEkle(g, 1))}>Sonraki gün</button>
          <button type="button" className="dugme dugme--ikincil" onClick={() => { setOynuyor(false); setGun(bugun()); setSaat(Number(istanbul(Date.now()).slice(11, 13))); }}>Şu an</button>
          {yogun && <button type="button" className="dugme dugme--ikincil" onClick={() => { setOynuyor(false); setGun(yogun.gun); setSaat(yogun.saat); }}>En yoğun gün</button>}
        </div>
        {ilk.bos && gun === yogunGun && <p className="filtre-ozeti">Bugün için rezervasyon yok. Plan, kayıtlarda en çok yerin dolu olduğu anla ({gunYaz(yogun!.gun)} {saatYaz(yogun!.saat)}) açıldı.</p>}
      </section>

      <section className={uc && tam ? "kat kat--tam" : "kat"} aria-label="Kat planı">
        <div className="kat__zaman">
          <button type="button" className="dugme kat__oynat" aria-pressed={oynuyor} onClick={() => { if (!oynuyor && saat >= 23) setSaat(0); setOynuyor((o) => !o); }}>
            {oynuyor ? "Durdur" : "Günü oynat"}
          </button>
          <div className="kat__serit">
            <div className="kat__cubuklar" aria-hidden="true">
              {saatlik.map((n, h) => <i key={h} data-secili={h === saat || undefined} style={{ height: `${Math.max(4, (n / toplamBirim) * 100 * 2.2)}%` }} />)}
            </div>
            <input
              type="range" min={0} max={23} step={1} value={saat} aria-label="Saat" aria-valuetext={`${gunYaz(gun)}, ${saatYaz(saat)}`}
              onChange={(e) => { setOynuyor(false); setSaat(Number(e.target.value)); }}
            />
            <div className="kat__saatler" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
          </div>
          <p className="kat__an"><strong>{saatYaz(saat)}</strong> {gunYaz(gun)}</p>
        </div>

        <div className="kat__gorunum">
          <div className="hap-grup" role="group" aria-label="Görünüm">
            <button type="button" className="hap" aria-pressed={uc} onClick={() => gorunumSec("3b")}>3B kafe</button>
            <button type="button" className="hap" aria-pressed={!uc} onClick={() => gorunumSec("2b")}>2B plan</button>
          </div>
          {uc ? <p className="kat__not">Sürükleyip döndür, bir odaya ya da koltuğa tıkla. Yakınlaşmak için Ctrl ile kaydır.</p> : !webgl && <p className="kat__not" role="status">Bu tarayıcı 3B görünümü açamadı; 2B plan gösteriliyor.</p>}
          {uc && <button type="button" className="dugme dugme--ikincil" onClick={() => { if (!tam) document.documentElement.requestFullscreen?.().catch(() => {}); setTam(!tam); }}>{tam ? "Tam ekrandan çık" : "Tam ekran"}</button>}
        </div>

        {uc ? (
          <Suspense fallback={<p className="kafe3b kafe3b--yukleniyor" role="status">3B kafe hazırlanıyor</p>}>
            <Kafe3B
              plan={plan} saat={saat} vurgu={vurgu} vurguMetni={vurgu === null ? null : bildirimler.find((b) => b.id === vurgu)?.metin.replace("Yeni rezervasyon: ", "") ?? null}
              secili={secim} etiket={etiket} sayac={sayac} kisi={kisi} olmadi={() => setWebgl(false)}
              sec={(id, u) => { hatayiSil(); setSecim({ alan: id, birim: u }); }}
            />
          </Suspense>
        ) : <>
        <KatKrokisi
          plan={plan} vurgu={vurgu} etiket={etiket} sayac={sayac}
          sec={(id, u) => { hatayiSil(); setSecim({ alan: id, birim: u }); }}
        />
        <div className="kat__plan">
          <Bolge ad="MEET odaları, 4 kişilik" sayac={sayac("SP3")} sinif="kat__oda4">
            {birimler("SP3", "kat__oda", (u) => <><OdaCizimi kisi={4} /><span>{u + 1}</span></>)}
          </Bolge>
          <Bolge ad="PODS görüşme kabinleri" sayac={sayac("SP1")} sinif="kat__kabin">
            {birimler("SP1", "kat__kabinbirim", (u) => <span>K{u + 1}</span>)}
          </Bolge>
          <Bolge ad="FOCUS sessiz çalışma" sayac={sayac("SP2")} sinif="kat__masa">
            {masalar.map((m, i) => (
              <div key={i} className="kat__uzunmasa" role="group" aria-label={`Masa ${i + 1}`}>
                {m.map((x, k) => birim("SP2", i * MASA_KOLTUK + k, x, null, "kat__koltuk"))}
                <span className="kat__tabla" aria-hidden="true" />
              </div>
            ))}
          </Bolge>
          <Bolge ad="MEET odaları, 8 kişilik" sayac={sayac("SP4")} sinif="kat__oda8">
            {birimler("SP4", "kat__oda kat__oda--buyuk", (u) => <><OdaCizimi kisi={8} /><span>{u + 1}</span></>)}
          </Bolge>
          <Bolge ad="MEET odaları, 2 kişilik" sayac={sayac("SP5")} sinif="kat__oda2">
            {birimler("SP5", "kat__oda", (u) => <><OdaCizimi kisi={2} /><span>{u + 1}</span></>)}
          </Bolge>
          <Bolge ad="MEET odası, 12 kişilik" sayac={sayac("SP6")} sinif="kat__oda12">
            {birimler("SP6", "kat__oda kat__oda--genis", () => <OdaCizimi kisi={12} />)}
          </Bolge>
          <div className="kat__bar" aria-hidden="true"><span>REFRESH kahve barı</span><span>Giriş</span></div>
        </div>
        </>}

        <ul className="kat__lejant" aria-label="Renklerin anlamı">
          <li><i data-durum="dolu" data-isik={uc || undefined} /> Dolu{uc && " (ışığı yanar)"}</li>
          <li><i data-durum="bekliyor" /> Onay bekliyor{uc && " (üstünde turuncu işaret)"}</li>
          <li><i /> Boş</li>
          {uc && <><li><i data-kisi="ogrenci" /> Öğrenci</li><li><i data-kisi="calisan" /> Çalışan</li></>}
        </ul>
        <p className="kat__not">Kroki, BASE için çizilen temsili plandır. Kayıtlar yalnız kaç birimin tutulduğunu söyler; kabin, koltuk ve oda numaraları temsilidir. MEET odasında kaç kişi olduğu yalnız siteden gelen kayıtta bilinir{uc ? "; diğer odalarda yalnız rezervasyon sahibi görünür. Barista dekordur" : ""}.</p>
      </section>

      <p className="gorunmez" role="status">{oynuyor ? "" : `${gunYaz(gun)} ${saatYaz(saat)}. ${ozet}.`}</p>
      <div className="kat__bildirimler" role="status">
        {/* 3B'de yeni kayıt önce sahnedeki kartta duyurulur; liste kart kapanınca görünür */}
        {!(uc && vurgu) && bildirimler.map((b) => (
          <div key={b.id} className="kat__bildirim">
            <p>{b.metin}</p>
            <div className="kat__bildirimdugme">
              <button type="button" className="dugme" onClick={() => { setOynuyor(false); setGun(b.gun); setSaat(b.saat); setVurgu(b.id); }}>Planda göster</button>
              <button type="button" className="dugme dugme--ikincil" onClick={() => setBildirimler((l) => l.filter((x) => x.id !== b.id))}>Kapat</button>
            </div>
          </div>
        ))}
      </div>

      <Modal yan={uc ? "saydam" : false} acik={secim !== null} baslik={secim ? birimAdi(secim.alan, secim.birim) : ""} kapat={() => setSecim(null)}>
        <p className="kat__not">{gunYaz(gun)} {saatYaz(saat)}</p>
        {secim && (secili ? ayrinti(secili.b, secili.durum) : (
          <p>Bu saatte boş. {siradaki ? `Sıradaki rezervasyon ${anAdi(siradaki.StartAt).slice(-5)}'de başlıyor.` : "Gün sonuna kadar rezervasyon yok."}</p>
        ))}
      </Modal>
    </div>
  );
}

/** Odanın kuşbakışı çizimi: masa ve sandalyeler */
function OdaCizimi({ kisi }: { kisi: 2 | 4 | 8 | 12 }) {
  const yan = kisi / 2;
  return (
    <svg viewBox={`0 0 ${yan * 12 + 8} 30`} aria-hidden="true" focusable="false">
      <rect x="4" y="10" width={yan * 12} height="10" rx="2" />
      {Array.from({ length: yan }, (_, i) => <circle key={`u${i}`} cx={10 + i * 12} cy="5" r="3" />)}
      {Array.from({ length: yan }, (_, i) => <circle key={`a${i}`} cx={10 + i * 12} cy="25" r="3" />)}
    </svg>
  );
}
