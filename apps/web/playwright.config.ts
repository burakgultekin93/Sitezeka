import { defineConfig } from "@playwright/test";

// Port 3000 başka (eski) bir sunucuda açıksa: PORT=3101 NEXT_DIST_DIR=.next-e2e pnpm test:e2e
const PORT = process.env.PORT ?? "3000";
export default defineConfig({
  testDir: "./e2e",
  workers: 1, // g25 testi paylaşılan site ayarını geçici değiştirir
  use: { baseURL: `http://localhost:${PORT}`, locale: "tr-TR", timezoneId: "Europe/Istanbul" },
  webServer: { command: `pnpm exec next dev -p ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: true, timeout: 120000 },
});
