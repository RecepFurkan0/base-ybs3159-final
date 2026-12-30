import { CALISMA_ALANLARI, YILDIZ_HAKKI, YILDIZ_SQL } from "./crm.js";
import { db } from "./db.js";
import { eposta, metin, zorunlu } from "./dogrulama.js";
import { denemeSiniri, govde, IstekHatasi } from "./istek.js";
import { KROKI_ALANLARI } from "./rezervasyon.js";

/* Sitedeki "Rezervasyonum" sayfası (Furkan, 2026-12-19): müşteri rezervasyon kodu ve e-postasıyla kaydını görür,
   başlamadan iptal eder, yıldızlarına bakar. Ad ve telefon dönmez. Kod ile e-postanın hangisinin yanlış olduğu
   söylenmez; yoksa bir e-postanın kayıtlı olup olmadığı denenerek öğrenilebilirdi. */

const SAAT = 3_600_000;
const IPTAL_EDILEBILIR = ["beklemede", "onaylandı"];
const an = (t) => `${new Date(+new Date(t) + 3 * SAAT).toISOString().slice(0, 19)}+03:00`;

/** "base-ab12cd", "AB12CD" ya da "BASE-AB12CD" aynı koddur */
function kodOku(x) {
  const s = (metin(x, 20) ?? "").toUpperCase().replace(/[\s-]/g, "").replace(/^BASE(?=.{6}$)/, "");
  return /^[A-Z2-9]{6}$/.test(s) ? `BASE-${s}` : null;
}

async function oku(istek) {
  const g = await govde(istek);
  if (g.website) throw new IstekHatasi(422, "reddedildi", "İstek kabul edilmedi.");
  const f = zorunlu({ kod: kodOku(g.kod), email: eposta(g.email) });
  await denemeSiniri(istek, "rezervasyonum", 10, 10);
  return f;
}

async function bul(sorgu, { kod, email }, kilit = "") {
  const [r] = await sorgu(
    `select b.booking_id, b.customer_id, b.space_id, b.start_at, b.end_at, b.status, s.code, s.party_size
     from site_bookings s join bookings b using (booking_id) join contacts c on c.customer_id = b.customer_id
     where s.code = $1 and c.email = $2 ${kilit}`,
    [kod, email],
  );
  if (!r) throw new IstekHatasi(404, "yok", "Bu kod ve e-postayla rezervasyon bulunamadı.");
  return r;
}

async function ozet(sorgu, r, simdi) {
  const [{ yildiz }] = await sorgu(YILDIZ_SQL, [r.customer_id, CALISMA_ALANLARI]);
  const [{ n }] = await sorgu("select count(*)::int as n from reward_redemptions where customer_id = $1", [r.customer_id]);
  return {
    kod: r.code,
    alan: Object.keys(KROKI_ALANLARI).find((a) => KROKI_ALANLARI[a] === r.space_id),
    baslangic: an(r.start_at),
    bitis: an(r.end_at),
    kisi: r.party_size,
    durum: r.status,
    iptalEdilebilir: IPTAL_EDILEBILIR.includes(r.status) && +new Date(r.start_at) > simdi,
    // Sayaç: sıradaki içecek için biriken yıldız; hak: kullanılmayı bekleyen içecek
    yildiz: { toplam: yildiz, sayac: yildiz % YILDIZ_HAKKI, gerek: YILDIZ_HAKKI, hak: Math.max(0, Math.floor(yildiz / YILDIZ_HAKKI) - n) },
  };
}

export async function rezervasyonum(istek, simdi = Date.now()) {
  const f = await oku(istek);
  const { sorgu } = await db();
  return ozet(sorgu, await bul(sorgu, f), simdi);
}

export async function rezervasyonumIptal(istek, simdi = Date.now()) {
  const f = await oku(istek);
  const { islem } = await db();
  return islem(async (sorgu) => {
    const r = await bul(sorgu, f, "for update of b");
    if (!IPTAL_EDILEBILIR.includes(r.status) || +new Date(r.start_at) <= simdi) throw new IstekHatasi(409, "iptal-olmaz", "Bu rezervasyon artık iptal edilemez.");
    await sorgu("update bookings set status = 'iptal', cancelled_at = $2 where booking_id = $1", [r.booking_id, new Date(simdi).toISOString()]);
    return ozet(sorgu, { ...r, status: "iptal" }, simdi);
  });
}
