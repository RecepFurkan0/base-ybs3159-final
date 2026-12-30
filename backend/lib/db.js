// Veritabanı bağlantısı. DATABASE_URL varsa Supabase (PostgreSQL), yoksa bilgisayardaki yerel PostgreSQL (PGlite).
// İki yolda da aynı SQL çalışır: sorgu(metin, degerler) -> satırlar, islem(fn) -> tek işlem.

import { fileURLToPath } from "node:url";

let baglanti;

async function kur() {
  // YEREL_DB=1: .env'de Supabase adresi olsa da yerel veritabanı kullanılır (yalnız geliştirmede)
  const adres = process.env.YEREL_DB === "1" && !process.env.VERCEL ? "" : process.env.DATABASE_URL;
  if (adres) {
    const { default: pg } = await import("pg");
    // Supabase kendi sertifikasını kullanır: bağlantı şifrelidir, DATABASE_CA verilirse sertifika da doğrulanır
    const ca = process.env.DATABASE_CA;
    const havuz = new pg.Pool({ connectionString: adres, max: 3, ssl: ca ? { ca } : { rejectUnauthorized: false } });
    const sar = (c) => async (metin, degerler) => (await c.query(metin, degerler)).rows;
    return {
      sorgu: sar(havuz),
      async islem(fn) {
        const c = await havuz.connect();
        try {
          await c.query("begin");
          const sonuc = await fn(sar(c));
          await c.query("commit");
          return sonuc;
        } catch (e) {
          await c.query("rollback").catch(() => {});
          throw e;
        } finally {
          c.release();
        }
      },
      calistir: (sql) => havuz.query(sql),
      kapat: () => havuz.end(),
    };
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL tanımlı değil");
  // Yalnız geliştirmede kurulu; adı değişkende tutulur ki yayın paketine eklenmesin
  const paket = "@electric-sql/pglite";
  const { PGlite } = await import(paket);
  const db = await PGlite.create(process.env.YEREL_VERI ?? fileURLToPath(new URL("../.veri", import.meta.url)));
  const sar = (c) => async (metin, degerler) => (await c.query(metin, degerler)).rows;
  return { sorgu: sar(db), islem: (fn) => db.transaction((t) => fn(sar(t))), calistir: (sql) => db.exec(sql), kapat: () => db.close() };
}

export const db = () => (baglanti ??= kur().catch((e) => { baglanti = undefined; throw e; }));
