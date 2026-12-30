/* CRM rolleri (Furkan, 2026-12-17): her rolün kendi hesabı ve kendi panosu var.
   Sunucudaki lib/roller.js ile aynı rol adları; sunucu veriyi ve işlemleri ayrıca kısıtlar,
   buradaki tanım yalnız hangi ekranın ve düğmenin görüneceğini belirler. */

export type Rol = "sahip" | "vardiya" | "pazarlama" | "demo";

export interface RolBilgisi {
  ad: string;
  /** Rolün ilk ekranı (#/genel-bakis) menüde bu adla görünür */
  anaSayfa: string;
  /** Ana sayfanın cevap verdiği soru */
  soru: string;
  /** Menüde görünen ekranlar, sırasıyla */
  ekranlar: readonly string[];
  /** Para tutarlarını görür */
  para: boolean;
  /** Rezervasyon onaylar, check-in yapar, iptal eder */
  rezervasyon: boolean;
  /** Site mesajını üstlenir ve çözer */
  mesaj: boolean;
  /** Yıldızla içecek verir */
  icecek: boolean;
  /** Müşteri ekler, düzenler ve not yazar */
  musteri: boolean;
  /** Kampanya oluşturur */
  kampanya: boolean;
}

const SAHIP: RolBilgisi = {
  ad: "İşletme sahibi",
  anaSayfa: "Genel Bakış",
  soru: "BASE nasıl gidiyor, bugün neye bakmalıyım?",
  ekranlar: ["genel-bakis", "asistan", "musteriler", "rezervasyonlar", "kat-plani", "kafe", "tahmin", "pazarlama", "destek", "analitik"],
  para: true, rezervasyon: true, mesaj: true, icecek: true, musteri: true, kampanya: true,
};

export const ROLLER: Record<Rol, RolBilgisi> = {
  sahip: SAHIP,
  vardiya: {
    ad: "Vardiya yöneticisi",
    anaSayfa: "Vardiya",
    soru: "Bugün kim geliyor, ne bekliyor, nerede yer var?",
    ekranlar: ["genel-bakis", "asistan", "rezervasyonlar", "kat-plani", "kafe", "tahmin", "musteriler", "destek"],
    para: false, rezervasyon: true, mesaj: true, icecek: true, musteri: true, kampanya: false,
  },
  pazarlama: {
    ad: "Pazarlama sorumlusu",
    anaSayfa: "Pazarlama Özeti",
    soru: "Kimi kazandık, kimi kaybediyoruz, kampanyalar işe yarıyor mu?",
    ekranlar: ["genel-bakis", "asistan", "pazarlama", "kafe", "analitik", "musteriler"],
    para: true, rezervasyon: false, mesaj: false, icecek: false, musteri: false, kampanya: true,
  },
  // Herkese açık demo (Furkan, 2026-12-30): sahibin ekranları, yalnız sentetik kayıtlar, hiçbir işlem yok
  demo: { ...SAHIP, ad: "Demo", rezervasyon: false, mesaj: false, icecek: false, musteri: false, kampanya: false },
};

/** Panosu, iş listesi ve soru örnekleri gösterilecek rol: demo sahibin gördüğünü görür */
export const panoRolu = (r: Rol) => (r === "demo" ? "sahip" : r);

export const rolVar = (r: string): r is Rol => Object.hasOwn(ROLLER, r);

/* Sunum rolü: giriş kapalıyken (yalnız geliştirme) hangi rolle bakıldığı tarayıcı sekmesinde saklanır
   ve her isteğe X-Base-Rol başlığıyla eklenir. Yayında sunucu bu başlığı yok sayar. */
const ANAHTAR = "base-crm-sunum-rolu";
export function sunumRolu(): Rol | null {
  const r = sessionStorage.getItem(ANAHTAR) ?? "";
  return rolVar(r) ? r : null;
}
export function sunumRoluSec(r: Rol) {
  sessionStorage.setItem(ANAHTAR, r);
}
