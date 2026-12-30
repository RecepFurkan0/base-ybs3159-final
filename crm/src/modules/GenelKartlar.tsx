import { KpiKarti, type KpiTanimi } from "../components/KpiKarti";
import { KucukGrafik } from "../components/KucukGrafik";
import { ayAdi, degisim, sayi, tl, yuzde } from "../domain/bicim";
import { oran, type Kpi } from "../domain/kpi";

const KULLANIM_KAYNAGI = "Bookings, BookingItems, Memberships. Tarih: StartAt";
const parca = (pay: number, payda: number) => (payda === 0 ? "hesaplanamaz" : yuzde(pay / payda));

interface Olcum {
  baslik: string;
  sec: (k: Kpi) => number | null;
  yaz: (x: number) => string;
  tur: "miktar" | "oran";
  artisIyi?: boolean;
  aciklama?: string;
  tanim: KpiTanimi;
}

interface Ozellikler {
  simdi: Kpi;
  once: Kpi | null;
  /** Küçük grafik için son aylar (kpi.ts sonAylar) */
  aylar: { ay: string; kismi: boolean; kpi: Kpi }[];
}

export function GenelKartlar({ simdi: k, once, aylar }: Ozellikler) {
  const kart = ({ baslik, sec, yaz, tur, artisIyi = true, aciklama, tanim }: Olcum) => {
    const deger = sec(k);
    const onceki = once && sec(once);
    const fark = degisim(deger, onceki, tur);
    const iyi = fark === null || fark.yon === 0 ? null : fark.yon > 0 === artisIyi;
    return (
      <KpiKarti
        baslik={baslik}
        deger={deger === null ? null : yaz(deger)}
        bosMetin="Hesaplanamaz"
        aciklama={aciklama}
        tanim={tanim}
        kiyas={
          <>
            <KucukGrafik
              ad={`${baslik}, son ${aylar.length} ay`}
              noktalar={aylar.map((a) => ({ ad: ayAdi(a.ay) + (a.kismi ? " (kısmi)" : ""), deger: sec(a.kpi) }))}
              yaz={yaz}
            />
            {once && (
              <span className="kpi__fark" data-iyi={iyi === null ? undefined : String(iyi)}>
                {fark ? `${fark.metin} ` : ""}önceki döneme göre
                <span className="gorunmez">{iyi === null ? "" : iyi ? ", iyileşme" : ", kötüleşme"}. Önceki: {onceki === null ? "hesaplanamaz" : yaz(onceki)}</span>
              </span>
            )}
          </>
        }
      />
    );
  };

  return (
    <section aria-label="Yönetici KPI'ları" className="yigin">
      <div className="kpi-izgara">
        {kart({
          baslik: "Net gelir", sec: (x) => x.netGelir, yaz: tl, tur: "miktar",
          tanim: {
            soru: "BASE bu dönemde ne kadar kazandı?",
            formul: "Tamamlanmış kullanımların tutarı + üyelik ödemeleri − iadeler",
            kaynak: "Bookings, BookingItems, Memberships. Kullanım ziyaret gününe, üyelik ödeme gününe, iade yapıldığı güne yazılır.",
            hesap: [["Kullanım geliri", tl(k.kullanimGeliri)], ["Üyelik ödemeleri", tl(k.uyelikGeliri)], ["İadeler", tl(-k.iade)], ["Net gelir", tl(k.netGelir)]],
            not: "İptal ve no-show gelire girmez; iptalin iadesi bu yüzden ayrıca düşülmez.",
          },
        })}
        {kart({
          baslik: "Tamamlanmış kullanım", sec: (x) => x.kullanim, yaz: sayi, tur: "miktar",
          tanim: {
            soru: "Alanlar gerçekte kaç kez kullanıldı?",
            formul: "Durumu check-in ya da tamamlandı olan kayıt sayısı",
            kaynak: "Bookings: Status, Channel. Tarih: StartAt",
            hesap: [["Tamamlanmış kullanım", sayi(k.kullanim)]],
            not: "Kapıdan gelen ücretsiz ziyaret sayılmaz.",
          },
        })}
        {kart({
          baslik: "Aktif ücretli müşteri", sec: (x) => x.aktif, yaz: sayi, tur: "miktar",
          tanim: {
            soru: "Kaç kişi BASE'i ücretli olarak kullandı?",
            formul: "Dönemde en az bir ücretli kullanımı olan benzersiz müşteri",
            kaynak: KULLANIM_KAYNAGI,
            hesap: [["Aktif ücretli müşteri", sayi(k.aktif)]],
            not: "Üyelikle yapılan ziyaret ücretlidir. Üyelik ödeyip hiç gelmeyen müşteri aktif sayılmaz.",
          },
        })}
        {kart({
          baslik: "Tekrar kullanım oranı", sec: (x) => oran(x.tekrar), yaz: yuzde, tur: "oran",
          tanim: {
            soru: "Gelenler yeniden geliyor mu?",
            formul: "Dönemde en az iki ücretli kullanımı olan müşteri ÷ aktif ücretli müşteri",
            kaynak: KULLANIM_KAYNAGI,
            hesap: [["En az iki kez gelen", sayi(k.tekrar.pay)], ["Aktif ücretli müşteri", sayi(k.tekrar.payda)], ["Oran", parca(k.tekrar.pay, k.tekrar.payda)]],
            not: "Dönem uzadıkça oran yükselir; yalnız eşit uzunlukta dönemler kıyaslanır.",
          },
        })}
      </div>
    </section>
  );
}
