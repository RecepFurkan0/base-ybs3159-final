// Kayıtları tablolara toplu yazma; kurulum, yenileme ve sentetik akış aynı yolu kullanır
export const TABLO = { redemptions: "reward_redemptions", customers: "customers", spaces: "spaces", services: "services", menuItems: "menu_items", memberships: "memberships", bookings: "bookings", bookingItems: "booking_items", itemMilks: "item_milks", interactions: "interactions", tickets: "tickets", campaigns: "campaigns", campaignEvents: "campaign_events", consents: "consents" };
export const SIRA = ["customers", "spaces", "services", "menuItems", "memberships", "bookings", "bookingItems", "itemMilks", "interactions", "tickets", "campaigns", "campaignEvents", "consents", "redemptions"];
/** CustomerID -> customer_id, UnitPriceAtSale -> unit_price_at_sale */
export const sutun = (a) => a.replace(/ID$/, "Id").replace(/(?<!^)[A-Z]/g, (h) => `_${h}`).toLowerCase();
export const satir = (r) => Object.fromEntries(Object.entries(r).map(([a, d]) => [sutun(a), d]));

/** Verilen tabloların kayıtlarını tek sorguda ekler; çakışan anahtarda isteğe bağlı olarak günceller. */
export async function yukle(q, veri, tablolar, guncelle = false) {
  for (const ad of tablolar) {
    if (!veri[ad]?.length) continue;
    const sutunlar = Object.keys(veri[ad][0]).map(sutun);
    const cakisma = guncelle ? ` on conflict (${sutunlar[0]}) do update set ${sutunlar.slice(1).map((s) => `${s} = excluded.${s}`).join(", ")}` : "";
    await q(`insert into ${TABLO[ad]} (${sutunlar.join(", ")}) select ${sutunlar.join(", ")} from json_populate_recordset(null::${TABLO[ad]}, $1::json)${cakisma}`, [JSON.stringify(veri[ad].map(satir))]);
  }
}
