import { expect, test } from "./yardimci/test";

test("gider kaydı: Yeni grup ile grup ekle, hemen seçili gelir; aynı ad anlaşılır hata verir (390px)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/giderler?sekme=kayit");
  const ad = `E2E Grup ${Date.now()}`;
  await page.getByTestId("yeni-grup").click();
  await page.getByLabel("Grup adı").fill(ad);
  await page.getByTestId("grup-kaydet").click();
  await expect(page.getByTestId("grup-pencere")).not.toBeVisible();
  await expect(page.locator("#g-grup option:checked")).toHaveText(ad);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByTestId("yeni-grup").click();
  await page.getByLabel("Grup adı").fill(ad);
  await page.getByTestId("grup-kaydet").click();
  await expect(page.getByTestId("grup-hata")).toContainText("zaten var");
});
