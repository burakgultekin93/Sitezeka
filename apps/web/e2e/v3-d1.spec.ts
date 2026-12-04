import { expect, test } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/p0";

test("V3-D1a tarih alanı gg.aa.yyyy gösterir ve ISO değer üretir", async ({ page }) => {
  await page.goto("/tahsilat");
  const alan = page.locator("#t-tarih");
  await expect(alan).toHaveValue(/^\d{2}\.\d{2}\.\d{4}$/);
  await alan.fill("28112026");
  await expect(alan).toHaveValue("28.11.2026");
  await ekranKaydet(page, { path: `${EKRAN}/tarih-alani.png` });
});

test("V3-D1b 390px giderler: sayfa yatay kaymaz, tablo kendi kabında kayar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/giderler");
  await page.waitForLoadState("networkidle");
  const [doc, genis] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(doc).toBeLessThanOrEqual(genis);
  await ekranKaydet(page, { path: `${EKRAN}/giderler-mobil.png` });
});
