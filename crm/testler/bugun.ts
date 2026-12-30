// Testler takvimden bağımsız olsun: "bugün" 30 Kasım 2026'dır (npm test bu dosyayı önce yükler)
(globalThis as { BASE_BUGUN?: string }).BASE_BUGUN = "2026-11-30";
