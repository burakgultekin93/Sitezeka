import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  workers: 1, // g25 testi paylaşılan site ayarını geçici değiştirir
  use: { baseURL: "http://localhost:3000", locale: "tr-TR", timezoneId: "Europe/Istanbul" },
  webServer: { command: "pnpm dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 120000 },
});
