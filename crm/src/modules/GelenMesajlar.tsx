import { useMemo, useState, type FormEvent } from "react";
import { ROLLER, type Rol } from "../app/roller";
import { useRol } from "../app/RolSaglayici";
import { useIslem, useVeri } from "../app/VeriSaglayici";
import { DurumRozeti, type RozetTuru } from "../components/DurumRozeti";
import { Filtre, FormAlani, MetinAlani } from "../components/Form";
import { Modal } from "../components/Modal";
import { VeriTablosu, type Sutun } from "../components/VeriTablosu";
import { anAdi } from "../domain/bicim";
import { MESAJ_DURUMLARI, type MesajDurumu, type Message, type MessageReply } from "../domain/tipler";
import { buyuk } from "./buyuk";

const ROZET: Record<MesajDurumu, RozetTuru> = { "açık": "uyari", "işlemde": "notr", "çözüldü": "olumlu" };
const POSTA: Record<Message["MailStatus"], string> = {
  bekliyor: "E-posta kutusuna gönderiliyor",
  "gönderildi": "E-posta kutusuna da gönderildi",
  hata: "E-posta kutusuna gönderilemedi",
  "kapalı": "E-posta bildirimi henüz açılmadı",
};
const CEVAP: Record<MessageReply["MailStatus"], string> = { bekliyor: "Gönderiliyor", "gönderildi": "Müşteriye gönderildi", hata: "Gönderilemedi" };
const DURUM_SECENEKLERI = MESAJ_DURUMLARI.map((d) => ({ deger: d, etiket: buyuk(d) }));

/** Müşteriye e-postayla cevap: önceki cevaplar ve yeni cevap kutusu */
function CevapKutusu({ mesaj, bitti }: { mesaj: Message; bitti: () => void }) {
  const { replies } = useVeri();
  const { bilgi } = useRol();
  const { kaydet, mesgul, hata } = useIslem();
  const taslak = `Merhaba ${mesaj.FullName.split(" ")[0]},\n\n\n\nBASE ekibi`;
  const [metin, setMetin] = useState(taslak);
  const [coz, setCoz] = useState(true);
  const cevaplar = replies.filter((c) => c.MessageID === mesaj.MessageID).sort((a, b) => (a.CreatedAt < b.CreatedAt ? -1 : 1));
  const bos = metin.trim() === "" || metin.trim() === taslak.trim();
  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!bos && await kaydet("POST", "crm/messages", { id: mesaj.MessageID, metin, coz })) bitti();
  };
  return (
    <>
      {cevaplar.length > 0 && (
        <ol className="cevaplar" aria-label="Gönderilen cevaplar">
          {cevaplar.map((c) => (
            <li key={c.ReplyID}>
              <p className="hucre-ek">{ROLLER[c.SentBy as Rol]?.ad ?? c.SentBy}, {anAdi(c.CreatedAt)}. {CEVAP[c.MailStatus]}.</p>
              <p className="mesaj-govde">{c.Body}</p>
            </li>
          ))}
        </ol>
      )}
      {bilgi.mesaj && (
        <form className="yigin" onSubmit={(e) => void gonder(e)}>
          <MetinAlani etiket="Cevabın" value={metin} onChange={(e) => setMetin(e.target.value)} required minLength={2} maxLength={4000} rows={8}
            ipucu={`${mesaj.Email} adresine e-posta olarak gider. Müşterinin mesajı altına eklenir.`} />
          <label className="onay"><input type="checkbox" checked={coz} onChange={(e) => setCoz(e.target.checked)} /> <span>Gönderince mesajı çözüldü yap</span></label>
          {hata && <p className="alan__hata" role="alert">{hata}</p>}
          <button type="submit" className="dugme" aria-disabled={mesgul || bos}>{mesgul ? "Gönderiliyor…" : "Cevabı gönder"}</button>
        </form>
      )}
    </>
  );
}

/** Sitedeki "Bize yaz" formundan gelen mesajlar. */
export function GelenMesajlar() {
  const { rol } = useRol();
  const { messages } = useVeri();
  const { kaydet, tazele, mesgul, hata, hatayiSil } = useIslem();
  const [durum, setDurum] = useState<MesajDurumu | "">("");
  const [secili, setSecili] = useState<Message | null>(null);
  const [yeniDurum, setYeniDurum] = useState<MesajDurumu>("açık");
  const sirali = useMemo(() => [...messages].sort((a, b) => (a.CreatedAt < b.CreatedAt ? 1 : -1)), [messages]);

  const ac = (m: Message) => {
    hatayiSil();
    setYeniDurum(m.Status);
    setSecili(m);
  };
  const gonder = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const sorumlu = new FormData(e.currentTarget).get("sorumlu");
    if (await kaydet("PATCH", "crm/messages", { id: secili!.MessageID, durum: yeniDurum, sorumlu })) setSecili(null);
  };
  const sutunlar: Sutun<Message>[] = [
    { anahtar: "no", baslik: "Mesaj", hucre: (m) => <div className="tek-satir"><strong>{m.MessageID}</strong><div className="hucre-ek">{anAdi(m.CreatedAt)}</div></div> },
    { anahtar: "kim", baslik: "Gönderen", hucre: (m) => <div className="hucre-ad">{m.FullName}<div className="hucre-ek">{m.Email}</div></div> },
    { anahtar: "konu", baslik: "Konu", hucre: (m) => <div className="hucre-metin"><strong>{m.Subject}</strong><div className="hucre-ek iki-satir">{m.Body}</div></div> },
    { anahtar: "durum", baslik: "Durum", hucre: (m) => <DurumRozeti tur={ROZET[m.Status]}>{buyuk(m.Status)}</DurumRozeti> },
    { anahtar: "sorumlu", baslik: "Sorumlu", hucre: (m) => m.AssignedTo ?? "Atanmadı" },
    { anahtar: "ac", baslik: "İşlem", hucre: (m) => <button type="button" className="dugme dugme--ikincil" aria-label={`Aç ve cevapla: ${m.Subject}`} onClick={() => ac(m)}>Cevapla</button> },
  ];

  return (
    <section className="yigin" aria-labelledby="mesajlar-baslik">
      <h2 id="mesajlar-baslik">Gelen mesajlar</h2>
      <div className="filtreler">
        <Filtre etiket="Durum" deger={durum} degisti={setDurum} secenekler={[{ deger: "", etiket: "Bütün mesajlar" }, ...DURUM_SECENEKLERI]} />
        <button type="button" className="dugme dugme--ikincil filtreler__dugme" aria-disabled={mesgul} onClick={() => void tazele()}>Yenile</button>
      </div>
      {hata && !secili && <p className="durum durum--hata" role="alert">{hata}</p>}
      <VeriTablosu
        aciklama="Gelen mesajlar tablosu" sutunlar={sutunlar} satirlar={sirali.filter((m) => !durum || m.Status === durum)} satirAnahtari={(m) => m.MessageID}
        bosBaslik="Mesaj yok" bosMetin={rol === "demo" ? "Siteden gelen mesajlar kişisel bilgi içerdiği için demo hesabında görünmez." : durum ? "Bu durumda mesaj yok." : "Sitedeki “Bize yaz” formundan gelen mesajlar burada görünür."}
      />
      <Modal acik={secili !== null} baslik={secili?.Subject ?? ""} kapat={() => setSecili(null)}>
        {secili && (
          <div key={secili.MessageID} className="yigin">
            <p className="hucre-ek">
              {secili.FullName}, {secili.Email}
              <br />
              {anAdi(secili.CreatedAt)}. {POSTA[secili.MailStatus]}.
            </p>
            <p className="mesaj-govde">{secili.Body}</p>
            <CevapKutusu mesaj={secili} bitti={() => setSecili(null)} />
            <form className="yigin mesaj-durum" onSubmit={(e) => void gonder(e)}>
            <h3>E-posta göndermeden güncelle</h3>
            <Filtre etiket="Durum" deger={yeniDurum} degisti={setYeniDurum} secenekler={DURUM_SECENEKLERI} />
            <FormAlani etiket="Sorumlu" name="sorumlu" defaultValue={secili.AssignedTo ?? ""} maxLength={80} ipucu="Mesajla ilgilenen kişi" />
            {hata && <p className="alan__hata" role="alert">{hata}</p>}
            <button type="submit" className="dugme dugme--ikincil" aria-disabled={mesgul}>Kaydet</button>
            </form>
          </div>
        )}
      </Modal>
    </section>
  );
}
