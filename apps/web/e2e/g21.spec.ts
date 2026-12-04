import { test } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";
test.use({ viewport: { width: 390, height: 844 } });
test("g21 mobil ekran görüntüleri", async ({ page }) => {
  await page.goto("/daireler");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: "../../demo-ekran/g21/daireler-mobil.png", fullPage: true });
  await page.goto("/panel");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: "../../demo-ekran/g21/panel-mobil.png", fullPage: true });
});
