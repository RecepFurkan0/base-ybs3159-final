/** Sentetik verinin kapsadığı günler; ikisi de dahil. */
export const DONEM_BASI = "2026-01-01";
/** Üretimin son günü. Vakti gelmeyen kayıtlar CRM'e günü gelince düşer (akis.ts). */
export const DONEM_SONU = "2027-01-31";

/** Takvimdeki bugün, BASE saatiyle (İstanbul). Testler `BASE_BUGUN` ile sabitler. */
export const takvimGunu = (): string =>
  (globalThis as { BASE_BUGUN?: string }).BASE_BUGUN ?? new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);
