import { expect, test } from "@playwright/test";

// F-1 İleri tarihli borç. Demo: "Asansör yenileme 1/6..6/6" kesin taksitler + tahmin satırları. Bugün 2026-12-04.
test("F-1 yönetici: matris, Tahmin etiketi, filtre ve B-7 ödeme planı", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/ileri-tarihli");
  await expect(page.getByTestId("ileri-matris")).toBeVisible();
  await expect(page.getByTestId("tazminat-notu")).toContainText("Vadeden önce gecikme tazminatı işlemez");
  await expect(page.getByTestId("ileri-toplam-satiri")).toBeVisible();
  await expect(page.getByTestId("ileri-matris").getByText("Tahmin").first()).toBeVisible();

  // Tahmin hariç: matriste Tahmin etiketi kalmaz
  await page.getByTestId("filtre-tahmin").uncheck();
  await expect(page.getByTestId("ileri-matris").locator('[data-tur="tahmin"]')).toHaveCount(0);
  await page.getByTestId("filtre-tahmin").check();
  await expect(page.getByTestId("ileri-matris").locator('[data-tur="tahmin"]').first()).toBeVisible();

  // B-7 ödeme planı
  await page.locator('[data-testid="ileri-satir"][data-daire="B-7"]').getByTestId("daire-plan").click();
  const plan = page.getByTestId("odeme-plani");
  await expect(plan).toBeVisible();
  await expect(plan).toContainText("Daire B-7");
  await expect(plan).toContainText("Asansör yenileme");
  await expect(plan.getByTestId("plan-toplam")).toContainText("₺");

  // Excel indirilir
  const [indirme] = await Promise.all([page.waitForEvent("download"), page.getByTestId("plan-excel").click()]);
  expect(indirme.suggestedFilename()).toMatch(/\.xlsx$/);
});

test("F-1 daire detayından ödeme planı bağlantısı", async ({ page }) => {
  await page.goto("/bakiye/B-7");
  await page.getByTestId("odeme-plani-link").click();
  await page.waitForURL(/\/ileri-tarihli\?daire=B-7/);
  await expect(page.getByTestId("odeme-plani")).toContainText("Daire B-7");
});

test("F-1 sakin portalı: Yaklaşan ödemeler var, Tahmin yok, borç kartına dahil değil", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sakin/B-7");
  const kart = page.getByTestId("yaklasan-odemeler");
  await expect(kart).toBeVisible();
  // Seed'de KESİN ileri tarihli tahakkuk yok (yalnız taslak "Tahmin"); sakine yalnız kesin kalemler gösterilir -> boş durum.
  await expect(kart.getByTestId("yaklasan-bos")).toContainText("Kesinleşmiş yaklaşan ödemeniz yok");
  await expect(kart).not.toContainText("Tahmin");
  await expect(page.getByTestId("borc-karti")).not.toContainText("Yaklaşan");
});
