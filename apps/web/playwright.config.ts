import { defineConfig } from "@playwright/test";

// Tam izole koşu: pnpm test:e2e:izole (scripts/e2e-izole.ts üretim sunucusunu kendisi açar ve her dosya öncesi DB'yi sıfırlar).
// Elle koşu: PORT=3101 NEXT_DIST_DIR=.next-e2e pnpm test:e2e  (sunucu yoksa next dev açılır).
const PORT = process.env.PORT ?? "3000";
export default defineConfig({
  testDir: "./e2e",
  workers: 1, // veri değiştiren testler ortak DB'yi kullanır; sıra önemli
  timeout: 120000, // next dev: ilk ziyarette sayfa derlemesi yavaş olabilir
  expect: { timeout: 20000 },
  use: { baseURL: `http://localhost:${PORT}`, locale: "tr-TR", timezoneId: "Europe/Istanbul", actionTimeout: 15000, navigationTimeout: 30000 },
  webServer: { command: `pnpm exec next dev -p ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: true, timeout: 120000 },
});
