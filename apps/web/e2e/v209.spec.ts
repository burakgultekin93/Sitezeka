import { test, expect } from "@playwright/test";

// V2-09 roller: denetçi girişi -> yazma menüleri yok; kullanıcı göstergesi + çıkış
test("denetçi girişi: tahsilat menüsü yok, rol göstergesi görünür, çıkış çalışır", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  // Demo modunda oturumsuz: "Demo yönetici", tüm menüler
  await page.goto("/panel");
  await expect(page.getByTestId("kullanici-ad")).toHaveText("Demo yönetici");
  await expect(page.getByRole("navigation", { name: "Ana menü" }).getByRole("link", { name: "Tahsilat" })).toBeVisible();

  // Denetçi girişi
  await page.goto("/giris");
  await page.getByRole("button", { name: /Denetçi/ }).click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);

  const menu = page.getByRole("navigation", { name: "Ana menü" });
  await expect(page.getByTestId("kullanici-rol")).toHaveText("Denetçi");
  await expect(menu.getByRole("link", { name: "Raporlar" })).toBeVisible();
  for (const ad of ["Tahsilat", "Borçlandır", "Faturalar", "Hukuk", "Sayaç ve yakıt", "İletişim"]) await expect(menu.getByRole("link", { name: ad })).toHaveCount(0);

  // Çıkış
  await page.getByTestId("cikis").click();
  await page.waitForURL(/\/giris/);
  await page.goto("/panel");
  await expect(page.getByTestId("kullanici-ad")).toHaveText("Demo yönetici");
});
