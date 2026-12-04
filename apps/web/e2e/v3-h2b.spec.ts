import { expect, test } from "./yardimci/test";

test("V3-H2b rıza: işaretsiz başlar, işaretlenince veritabanına yazılır ve yenilemede kalır, geri alınır", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/sakin/A-5");
  const kutu = page.getByTestId("riza-r1");
  await expect(kutu).not.toBeChecked();
  await kutu.check();
  await expect(page.getByRole("status").filter({ hasText: "Rıza verildi" })).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("riza-r1")).toBeChecked();
  await page.getByTestId("riza-r1").uncheck();
  await expect(page.getByRole("status").filter({ hasText: "Rıza verilmedi" })).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("riza-r1")).not.toBeChecked();
});

test("V3-H2b okudum kaydı kalıcı; başvuru formu kayıt oluşturur ve yönetici listesinde sayaçla görünür", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/sakin/A-6");
  await page.getByTestId("okudum").click();
  await expect(page.getByTestId("okundu-durum")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("okundu-durum")).toBeVisible();

  await page.goto("/giris/kvkk/basvuru");
  await page.getByTestId("basvuru-formu").getByRole("textbox").first().fill("Demo E2E Kişi");
  await page.getByLabel("Açıklama").fill("E2E: bilgi talep ediyorum.");
  await page.getByRole("button", { name: "Başvuruyu gönder" }).click();
  await expect(page.getByTestId("basvuru-tamam")).toBeVisible();

  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/ayarlar/kvkk");
  await expect(page.getByTestId("basvuru-satir").filter({ hasText: "Demo E2E Kişi" })).toBeVisible();
  await expect(page.getByTestId("basvuru-satir").first().getByTestId("sayac")).toContainText("gün kaldı");
  await expect(page.getByTestId("riza-istatistik")).toContainText("R-1");
});
