// Kampanya e-postası: yalnız e-posta izni olan, arşivde olmayan gerçek müşteriye gider; aynı kampanya bir kişiye bir kez ulaşır.
// Hedef grubu CRM hesaplar (davranış segmentleri orada); izin, arşiv ve tekrar denetimi burada yapılır.
import { createHash, randomBytes } from "node:crypto";
import { db } from "./db.js";
import { metin, uzunMetin, zorunlu } from "./dogrulama.js";
import { postaHatti, yollanabilir } from "./eposta.js";
import { denemeSiniri, govde, IstekHatasi } from "./istek.js";
import { MUSTERI_TIPLERI } from "./kayit.js";

/** Yayın ortamı işlemi 60 saniyede keser: yeni gönderim bu süreden sonra başlamaz, kalanlar düğmeye yeniden basınca gider */
const SURE = 30_000;
const AYNI_ANDA = 3;
const ozet = (kod) => createHash("sha256").update(kod).digest("hex");
const IZINLI = "exists (select 1 from consents i where i.customer_id = c.customer_id and i.channel = 'e-posta' and i.permission_status = 'izinli')";
const kimlikler = (x) => (Array.isArray(x) && x.length > 0 && x.length <= 500 && x.every((k) => typeof k === "string" && k.length <= 20) ? [...new Set(x)] : null);

export async function kampanyaYolla(istek, rol) {
  const g = await govde(istek);
  const f = zorunlu({ id: metin(g.id, 20), konu: metin(g.konu, 120), metin: uzunMetin(g.metin, 2, 4000), kisiler: kimlikler(g.kisiler) });
  const { sorgu } = await db();
  const [k] = await sorgu("select channel, target_segment, end_date < (now() at time zone 'Europe/Istanbul')::date as bitti from campaigns where campaign_id = $1", [f.id]);
  if (!k) throw new IstekHatasi(404, "yok", "Kampanya bulunamadı.");
  if (k.channel !== "e-posta") throw new IstekHatasi(409, "kanal", "Yalnız e-posta kampanyası buradan gönderilir.");
  if (k.bitti) throw new IstekHatasi(409, "bitti", "Kampanyanın süresi dolmuş. Önce bitiş tarihini uzat.");
  if (!yollanabilir("musteri")) throw new IstekHatasi(409, "posta-kapali", "Gönderilmedi: müşteriye e-posta gönderecek hesap henüz ayarlanmadı.");
  const alicilar = await sorgu(
    `select c.customer_id as id, c.display_name as ad, t.email from customers c join contacts t using (customer_id)
     where c.customer_id = any($1) and c.status = 'aktif' and not c.is_synthetic and ($3::text is null or c.customer_type = $3) and ${IZINLI}
       and not exists (select 1 from campaign_emails e where e.campaign_id = $2 and e.customer_id = c.customer_id and e.mail_status <> 'hata')
     order by c.customer_id`,
    [f.kisiler, f.id, MUSTERI_TIPLERI.includes(k.target_segment) ? k.target_segment : null],
  );
  if (alicilar.length === 0) throw new IstekHatasi(409, "alici-yok", "Gönderilecek kişi yok: izinli herkese bu kampanya zaten gitmiş ya da izinler değişmiş.");
  await denemeSiniri(istek, "kampanya", 10, 10);

  const site = new URL(istek.url).origin;
  const son = Date.now() + SURE;
  const sonuc = { gonderilen: 0, hatali: 0, kalan: 0 };
  const hat = await postaHatti();
  const sira = [...alicilar];
  const calis = async () => {
    while (sira.length > 0 && Date.now() < son) {
      const a = sira.shift();
      const kod = randomBytes(24).toString("base64url");
      // Göndermeden hemen önce yer tutulur: düğmeye iki kez basılsa da kişi tek e-posta alır, az önce çıkan kişi hiç almaz
      const [yer] = await sorgu(
        `insert into campaign_emails (email_id, campaign_id, customer_id, subject, body, sent_by, created_at, unsubscribe_hash)
         select 'KE' || lpad(nextval('site_no')::text, 5, '0'), $1, c.customer_id, $3, $4, $5, now(), $6 from customers c where c.customer_id = $2 and ${IZINLI}
         on conflict (campaign_id, customer_id) do update set subject = excluded.subject, body = excluded.body, sent_by = excluded.sent_by,
           created_at = excluded.created_at, unsubscribe_hash = excluded.unsubscribe_hash, mail_status = 'bekliyor' where campaign_emails.mail_status = 'hata'
         returning email_id`,
        [f.id, a.id, f.konu, f.metin, rol, ozet(kod)],
      );
      if (!yer) continue;
      const cikis = `${site}/api/unsubscribe?kod=${kod}`;
      const gitti = (await hat.yolla({
        kime: a.email, konu: f.konu,
        metin: `Merhaba ${a.ad.split(" ")[0]},\n\n${f.metin}\n\nBASE ekibi\n\n--\nBu e-postayı BASE'ten kampanya ve haber almaya izin verdiğin için aldın.\nListeden çık: ${cikis}`,
        basliklar: { "List-Unsubscribe": `<${cikis}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      })) === "gönderildi";
      await sorgu("update campaign_emails set mail_status = $2 where email_id = $1", [yer.email_id, gitti ? "gönderildi" : "hata"]);
      sonuc[gitti ? "gonderilen" : "hatali"]++;
    }
  };
  try {
    await Promise.all(Array.from({ length: AYNI_ANDA }, calis));
  } finally {
    hat.kapat();
  }
  sonuc.kalan = sira.length;
  if (sonuc.gonderilen === 0 && sonuc.hatali > 0) throw new IstekHatasi(502, "posta", "E-posta gönderilemedi, kimseye ulaşmadı. Biraz sonra yeniden dene.");
  return sonuc;
}

/** E-postadaki bağlantının kodu geçerliyse kişinin e-posta iznini kapatır. Aynı bağlantı yeniden kullanılabilir. */
export async function listedenCik(kod) {
  if (!/^[\w-]{32}$/.test(kod ?? "")) return false;
  const { sorgu } = await db();
  const [e] = await sorgu("select customer_id from campaign_emails where unsubscribe_hash = $1", [ozet(kod)]);
  if (!e) return false;
  await sorgu("update consents set permission_status = 'izinsiz', updated_at = now() where customer_id = $1 and channel = 'e-posta' and permission_status = 'izinli'", [e.customer_id]);
  return true;
}
