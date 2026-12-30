// Bülten izni: e-posta bırakan kişi CRM'e "e-posta izni var" olarak düşer.
import { db } from "./db.js";
import { biri, eposta, metin, zorunlu } from "./dogrulama.js";
import { denemeSiniri, govde, IstekHatasi } from "./istek.js";
import { TIPLER } from "./rezervasyon.js";

export async function bultenKaydi(istek) {
  const g = await govde(istek);
  if (g.website) throw new IstekHatasi(422, "reddedildi", "İstek kabul edilmedi.");
  const f = zorunlu({ ad: metin(g.ad, 80), email: eposta(g.email), tip: biri(g.tip, TIPLER), izin: g.izin === true ? true : null });
  await denemeSiniri(istek, "bulten", 5, 10);
  const { islem } = await db();
  return islem(async (sorgu) => {
    // Aynı e-postayla aynı anda gelen iki istek iki müşteri açmasın
    await sorgu("select pg_advisory_xact_lock(hashtext($1))", [f.email]);
    let [m] = await sorgu("select customer_id from contacts where email = $1", [f.email]);
    if (!m) {
      [m] = await sorgu("insert into customers values ('S' || lpad(nextval('site_no')::text, 5, '0'), $1, $2, 'site', now(), 'aktif', false) returning customer_id", [f.ad, f.tip]);
      // Bülten formu telefon istemez: boş telefon "verilmedi" demektir, ilk rezervasyonda dolar
      await sorgu("insert into contacts values ($1, $2, '', now())", [m.customer_id, f.email]);
    }
    const guncel = await sorgu("update consents set permission_status = 'izinli', updated_at = now() where customer_id = $1 and channel = 'e-posta' returning consent_id", [m.customer_id]);
    if (guncel.length === 0) await sorgu("insert into consents values ($1, $2, 'e-posta', 'izinli', now())", [`R${m.customer_id}-1`, m.customer_id]);
    // E-postanın daha önce kayıtlı olup olmadığı söylenmez
    return { tamam: true };
  });
}
