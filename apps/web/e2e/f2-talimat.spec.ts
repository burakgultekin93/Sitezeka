import { expect, test } from "@playwright/test";

// F-2 Ödeme talimatı. Seed: T-1 TASLAK, toplam 42.560,00 ₺. Bu akış T-1'i ÖDENDİ yapar (durum değiştirir); tek test, sıralı.
test("F-2 T-1: aç, toplam, Excel, Ödendi önizleme + onay, ikinci ödeme engeli", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });

  // Bağlantılar
  await page.goto("/giderler");
  await expect(page.getByTestId("talimat-baglanti")).toBeVisible();
  await page.goto("/kasa");
  await expect(page.getByTestId("banka-excel-baglanti")).toBeVisible();

  await page.goto("/talimat");
  const satir = page.locator('[data-testid="talimat-satir"][data-kod="T-1"]');
  await expect(satir).toContainText("42.560,00 ₺");
  await expect(satir.getByTestId("talimat-durum")).toHaveText("TASLAK");
  await satir.getByTestId("talimat-ac").click();
  await page.waitForURL(/\/talimat\/[^/]+$/);
  await expect(page.getByTestId("talimat-toplam")).toContainText("42.560,00 ₺");
  await expect(page.getByTestId("talimat-detay")).not.toContainText(/TR\d{24}/); // tam IBAN hiçbir yerde yok

  // Excel
  const [indirme] = await Promise.all([page.waitForEvent("download"), page.getByTestId("talimat-excel").click()]);
  expect(indirme.suggestedFilename()).toMatch(/odeme-talimati-T-1\.xlsx$/);

  // Ödendi: önce önizleme penceresi, açık tıklamayla onay
  await page.getByTestId("talimat-odendi").click();
  const pencere = page.getByTestId("odendi-pencere");
  await expect(pencere.getByTestId("yevmiye-onizleme")).toContainText("Bankalar");
  await expect(pencere).toContainText("42.560,00 ₺");
  await expect(page.getByTestId("talimat-durum")).toHaveText("TASLAK"); // henüz onaylanmadı
  await pencere.getByTestId("odendi-onayla").click();
  await expect(page.getByTestId("talimat-mesaj")).toContainText("ödendi");
  await expect(page.getByTestId("talimat-durum")).toHaveText("ÖDENDİ");

  // İkinci ödeme engellenir: düğme yok, listede de ÖDENDİ
  await expect(page.getByTestId("talimat-odendi")).toHaveCount(0);
  await expect(page.getByTestId("talimat-iptal")).toHaveCount(0);
});

test("F-2 yeni talimat akışı: tür seç, ödenecekleri seç, kaydet; iptalde gerekçe zorunlu", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/talimat/yeni");
  await page.getByTestId("tur-TEDARIKCI").click();
  const ilk = page.getByTestId("aday-sec").first();
  await expect(ilk).toBeVisible();
  await ilk.check();
  await expect(page.getByTestId("yeni-toplam")).not.toHaveText("0,00 ₺");
  await page.getByTestId("talimat-kaydet").click();
  await page.waitForURL(/\/talimat\/[^/]+$/);
  await expect(page.getByTestId("talimat-durum")).toHaveText("TASLAK");

  await page.getByTestId("talimat-iptal").click();
  await expect(page.getByTestId("iptal-onayla")).toBeDisabled(); // gerekçe yok
  await page.getByTestId("iptal-gerekce").fill("Yanlış firma seçildi");
  await page.getByTestId("iptal-onayla").click();
  await expect(page.getByTestId("talimat-durum")).toHaveText("İPTAL");
});
