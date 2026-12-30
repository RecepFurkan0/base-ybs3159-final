import { db } from "./db.js";
import { eposta, metin, uzunMetin, zorunlu } from "./dogrulama.js";
import { mesajiYolla } from "./eposta.js";
import { denemeSiniri, govde, IstekHatasi } from "./istek.js";

export async function mesajAl(istek) {
  const g = await govde(istek);
  if (g.website) throw new IstekHatasi(422, "reddedildi", "İstek kabul edilmedi.");
  const f = zorunlu({
    ad: metin(g.ad, 80), email: eposta(g.email), konu: metin(g.konu, 120), mesaj: uzunMetin(g.mesaj, 10, 2000), kvkk: g.kvkk === true ? true : null,
  });
  await denemeSiniri(istek, "mesaj", 5, 10);
  const { sorgu } = await db();
  const [{ no }] = await sorgu(
    `insert into messages (message_id, customer_id, full_name, email, subject, body, privacy_notice_at, created_at)
     values ('SM' || lpad(nextval('site_no')::text, 5, '0'), (select customer_id from contacts where email = $2), $1, $2, $3, $4, now(), now()) returning message_id as no`,
    [f.ad, f.email, f.konu, f.mesaj],
  );
  // Önce kayıt, sonra e-posta: posta servisi çalışmasa da mesaj CRM'de durur
  await sorgu("update messages set mail_status = $2 where message_id = $1", [no, await mesajiYolla({ ...f, no })]);
  return { no };
}
