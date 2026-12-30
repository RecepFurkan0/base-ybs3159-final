import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// base "./": derlenen paket bir alt klasörden (ör. /admin) de açılabilsin
export default defineConfig({
  base: "./",
  plugins: [react()],
  // Geliştirirken /api istekleri backend yerel sunucusuna gider
  server: { port: 5503, strictPort: true, proxy: { "/api": "http://localhost:5504" } },
});
