// Sentetik akış: vakti gelen örnek kayıtları sıradan (sentetik_akis) alıp gerçek tablolara yazar.
// Sırayı crm/src/data/akis.ts hazırlar. CRM açıldıkça çalışır; tarih böylece kendiliğinden ilerler.
// Elle değiştirilen kayda dokunmaz: güncelleme yalnız durum, akışın bıraktığı gibiyse uygulanır.
import { db } from "./db.js";
import { CALISMA_ALANLARI, YILDIZ_HAKKI } from "./crm.js";
import { satir, SIRA, TABLO, yukle } from "./tablolar.js";

/** Aynı kayda ait güncellemede değişen sütunlar. Talebin sorumlusu elle atandıysa korunur. */
const GUNCELLENEN = {
  bookings: "status = x.status, cancelled_at = x.cancelled_at, refund_amount = x.refund_amount, refunded_at = x.refunded_at",
  memberships: "status = x.status, cancelled_at = x.cancelled_at, refund_amount = x.refund_amount, refunded_at = x.refunded_at",
  tickets: "status = x.status, assigned_to = coalesce(t.assigned_to, x.assigned_to), resolved_at = x.resolved_at",
};
const ANAHTAR = { bookings: "booking_id", memberships: "membership_id", tickets: "ticket_id" };
const varOlan = async (q, idler) => new Set((await q("select booking_id from bookings where booking_id in (select json_array_elements_text($1::json))", [JSON.stringify([...new Set(idler)])])).map((r) => r.booking_id));

export async function akisiIsle(simdi = Date.now()) {
  const { sorgu, islem } = await db();
  const an = new Date(simdi).toISOString();
  if (!(await sorgu("select exists (select 1 from sentetik_akis where zaman <= $1) as var", [an]))[0].var) return 0;
  return islem(async (q) => {
    // Silinen satırlar kilitlenir: aynı anda açılan ikinci CRM aynı olayı bir daha işleyemez
    const olaylar = (await q("delete from sentetik_akis where zaman <= $1 returning sira, tablo, kimlik, onceki, satir", [an])).sort((a, b) => a.sira - b.sira);
    // Bir kaydın biriken olayları tek adıma iner: ilk olayın beklediği durum, son olayın yazdığı hal
    const kayitlar = new Map();
    for (const o of olaylar) {
      const k = kayitlar.get(`${o.tablo}|${o.kimlik}`);
      if (k) k.satir = o.satir;
      else kayitlar.set(`${o.tablo}|${o.kimlik}`, { ...o });
    }
    const yeni = Object.fromEntries(SIRA.map((t) => [t, []]));
    const degisen = { memberships: [], bookings: [], tickets: [] };
    for (const k of kayitlar.values()) (k.onceki === null ? yeni[k.tablo] : degisen[k.tablo]).push(k);
    for (const t of SIRA) yeni[t] = yeni[t].map((k) => k.satir);

    // Oda ya da kabini siteden biri tuttuysa sentetik kayıt aynı saate yazılmaz
    const odali = yeni.bookings.filter((b) => b.SpaceID !== null && b.SpaceID !== "SP2" && b.Status !== "iptal");
    if (odali.length > 0) {
      const gercek = await q("select b.space_id, b.start_at, b.end_at from bookings b join customers c using (customer_id) where not c.is_synthetic and b.space_id is not null and b.status <> 'iptal' and b.end_at > $1", [odali.reduce((a, b) => (Date.parse(a) < Date.parse(b.StartAt) ? a : b.StartAt), odali[0].StartAt)]);
      const cakisan = new Set(odali.filter((b) => gercek.some((g) => g.space_id === b.SpaceID && +new Date(g.start_at) < Date.parse(b.EndAt) && +new Date(g.end_at) > Date.parse(b.StartAt))).map((b) => b.BookingID));
      yeni.bookings = yeni.bookings.filter((b) => !cakisan.has(b.BookingID));
    }
    await yukle(q, yeni, ["customers", "memberships", "bookings"]);
    const bagli = await varOlan(q, [...yeni.bookingItems, ...yeni.tickets, ...yeni.campaignEvents].flatMap((x) => x.BookingID ?? []));
    yeni.bookingItems = yeni.bookingItems.filter((x) => bagli.has(x.BookingID));
    const kalemler = new Set(yeni.bookingItems.map((x) => x.BookingItemID));
    yeni.itemMilks = yeni.itemMilks.filter((x) => kalemler.has(x.BookingItemID));
    yeni.tickets = yeni.tickets.map((x) => (x.BookingID && !bagli.has(x.BookingID) ? { ...x, BookingID: null } : x));
    yeni.campaignEvents = yeni.campaignEvents.filter((x) => x.BookingID === null || bagli.has(x.BookingID));
    await yukle(q, yeni, ["bookingItems", "itemMilks", "interactions", "tickets", "campaignEvents", "consents"]);

    for (const [t, liste] of Object.entries(degisen)) {
      if (liste.length === 0) continue;
      await q(
        `update ${TABLO[t]} t set ${GUNCELLENEN[t]} from json_populate_recordset(null::${TABLO[t]}, $1::json) x join json_to_recordset($2::json) as o(id text, onceki text) on o.id = x.${ANAHTAR[t]} where t.${ANAHTAR[t]} = x.${ANAHTAR[t]} and t.status = o.onceki`,
        [JSON.stringify(liste.map((k) => satir(k.satir))), JSON.stringify(liste.map((k) => ({ id: k.kimlik, onceki: k.onceki })))],
      );
    }
    // İçecek, kasada elle verilmiş olabilir: kalan hakkı aşan örnek ikram yazılmaz
    if (yeni.redemptions.length > 0) {
      const haklar = await q(
        `select c.customer_id,
          (select coalesce(sum(floor(extract(epoch from (b.end_at - b.start_at)) / 3600)), 0)::int from bookings b
            where b.customer_id = c.customer_id and b.status in ('check-in', 'tamamlandı') and b.space_id = any($2) and b.end_at is not null) as yildiz,
          (select count(*)::int from reward_redemptions r where r.customer_id = c.customer_id) as verilen
        from customers c where c.customer_id in (select json_array_elements_text($1::json)) for update of c`,
        [JSON.stringify([...new Set(yeni.redemptions.map((x) => x.CustomerID))]), CALISMA_ALANLARI],
      );
      const kalan = new Map(haklar.map((h) => [h.customer_id, Math.floor(h.yildiz / YILDIZ_HAKKI) - h.verilen]));
      yeni.redemptions = yeni.redemptions.filter((x) => {
        const n = kalan.get(x.CustomerID) ?? 0;
        kalan.set(x.CustomerID, n - 1);
        return n > 0;
      });
      await yukle(q, yeni, ["redemptions"]);
    }
    return olaylar.length;
  });
}
