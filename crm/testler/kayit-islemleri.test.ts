import assert from "node:assert/strict";
import { test } from "node:test";
import { uret } from "../src/data/uretici.ts";
import { geriDonusOrtalamasi, kohortlar } from "../src/domain/analitik.ts";
import { kpiVerisi } from "../src/domain/kpi.ts";
import { kampanyaSonuclari, musteriSatirlari, PANO_BASI, PANO_BUGUN, panoVerisi, rfmSatirlari, yakinRezervasyonlar, yeniMusteriSayisi } from "../src/domain/pano.ts";
import { epostaDurumu, hedefUyan, planlananKampanyalar } from "../src/domain/pazarlama.ts";
import type { Campaign, CrmVerisi } from "../src/domain/tipler.ts";

const veri = (): CrmVerisi => ({ ...uret(1).veri, contacts: [], siteBookings: [], messages: [], redemptions: [], replies: [], campaignEmails: [] });
const yeni: Campaign = { CampaignID: "KC00001", CampaignName: "Geri dön", Channel: "e-posta", TargetSegment: "Risk altında", StartDate: "2026-12-21", EndDate: "2027-01-05", Budget: 150000 };

test("planlanan kampanya sonuç listesine girmez, yalnız izinli segment üyelerini sayar", () => {
  const d = veri();
  const once = kampanyaSonuclari(panoVerisi(d)).length;
  const v = panoVerisi({ ...d, campaigns: [...d.campaigns, yeni] });
  assert.equal(kampanyaSonuclari(v).length, once);
  const [k, ...baska] = planlananKampanyalar(v);
  assert.equal(baska.length, 0);
  const risk = new Set(rfmSatirlari(v, null).filter((x) => x.rfm === "Risk altında").map((x) => x.id));
  assert.ok(risk.size > 0 && k!.liste.hedef.every((c) => risk.has(c.CustomerID)));
  assert.equal(k!.liste.hedef.length + k!.liste.izinsiz, k!.liste.segmentte);
});

test("e-posta yalnız izinli gerçek müşterilere gider; almış olan ve sonucu belirsiz olan yeniden sayılmaz", () => {
  const d = veri();
  const kisiler = ["S1", "S2", "S3", "S4", "S5"];
  for (const id of kisiler) {
    d.customers.push({ ...d.customers[0]!, CustomerID: id, IsSynthetic: false, Status: "aktif" });
    d.consents.push({ ConsentID: `R${id}`, CustomerID: id, Channel: "e-posta", PermissionStatus: id === "S5" ? "izinsiz" : "izinli", UpdatedAt: "2026-12-20T10:00:00+03:00" });
  }
  const posta = (CustomerID: string, MailStatus: "bekliyor" | "gönderildi" | "hata", CampaignID = "KC00001") => ({ EmailID: `${CampaignID}${CustomerID}`, CampaignID, CustomerID, Subject: "Konu", Body: "Metin", SentBy: "sahip", MailStatus, CreatedAt: "2026-12-21T10:00:00+03:00" });
  d.campaignEmails.push(posta("S1", "gönderildi"), posta("S2", "hata"), posta("S3", "bekliyor"), posta("S4", "gönderildi", "KC00002"));
  const s = epostaDurumu(panoVerisi(d), { ...yeni, TargetSegment: null });
  assert.deepEqual(s.alicilar, ["S2", "S4"]);
  assert.deepEqual([s.gonderildi, s.hatali, s.belirsiz], [1, 1, 1]);
  assert.ok(s.sentetik > 0);
});

test("hedef grup: herkes, müşteri tipi", () => {
  const v = panoVerisi(veri());
  assert.equal(v.veri.customers.filter(hedefUyan(v, null)).length, v.veri.customers.length);
  assert.ok(v.veri.customers.filter(hedefUyan(v, "öğrenci")).every((c) => c.CustomerType === "öğrenci"));
});

test("arşivdeki müşteri yalnız istenince gelir; Siteden etiketi yalnız siteden gelende", () => {
  const d = veri();
  const ek = (no: string, kanal: "site" | "tavsiye", durum: "aktif" | "arşiv") => ({ ...d.customers[0]!, CustomerID: no, AcquisitionChannel: kanal, Status: durum, IsSynthetic: false });
  const v = panoVerisi({ ...d, customers: [...d.customers, ek("MC1", "tavsiye", "aktif"), ek("MC2", "site", "arşiv")] });
  assert.ok(musteriSatirlari(v, null).every((x) => !x.arsiv));
  const l = musteriSatirlari(v, null, true);
  assert.deepEqual([l.find((x) => x.id === "MC1")!.site, l.find((x) => x.id === "MC2")!.site, l.find((x) => x.id === "MC2")!.arsiv], [false, true, true]);
});

test("yeni müşteri: ayların toplamı gelen kişi sayısı; bu hafta bugünü kapsar", () => {
  const v = panoVerisi(veri());
  const say = (bas: string, bit: string) => yeniMusteriSayisi(v, { bas, bit, segment: null });
  assert.equal(say(PANO_BASI, "2026-06-30") + say("2026-07-01", PANO_BUGUN), say(PANO_BASI, PANO_BUGUN));
  // 2026-11-11 çarşamba; hafta 9–15 Kasım
  const y = yakinRezervasyonlar(v, "2026-11-11", null);
  const hafta = v.rez.filter((r) => r.alanId !== null && r.b.Status !== "iptal" && r.tarih >= "2026-11-09" && r.tarih <= "2026-11-15");
  assert.deepEqual(y, { bugun: hafta.filter((r) => r.tarih === "2026-11-11").length, hafta: hafta.length });
});

test("kohort ortalaması kişi sayısıyla ağırlıklı, yaşanmamış ay katılmaz", () => {
  const l = [{ ay: "2026-01", kisi: 30, oranlar: [1, 0.5, 0.2] }, { ay: "2026-02", kisi: 10, oranlar: [1, 0.1, null] }];
  assert.equal(geriDonusOrtalamasi(l, 1), 0.4);
  assert.equal(geriDonusOrtalamasi(l, 2), 0.2);
  assert.equal(geriDonusOrtalamasi(l, 3), null);
  const gercek = kohortlar(kpiVerisi(veri()), PANO_BASI, PANO_BUGUN);
  assert.ok(gercek.length > 0 && gercek.every((x) => x.oranlar.every((o) => o === null || (o >= 0 && o <= 1))));
});
