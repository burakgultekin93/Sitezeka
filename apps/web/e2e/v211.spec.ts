import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";
import { e2eSiteleriniSil } from "./yardimci/site-sil";
import { kurulumV2Doldur } from "./yardimci/kurulum";

const AD = `E2E-Deneme Sitesi ${Date.now()}`;

test.afterAll(async () => { await e2eSiteleriniSil(); });

test("V2-11 kurulum sihirbazı -> başlarken -> demo siteye dön", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await page.getByTestId("yeni-site-kur").click();
  await expect(page).toHaveURL(/\/kurulum/);

  // KR-2: kurulum v2. Adım 1: boş geçilemez, açıklayıcı Türkçe mesaj
  await page.getByTestId("devam").click();
  await expect(page.getByRole("alert").first()).toContainText("Site adını yazın");
  await ekranKaydet(page, { path: "../../demo-ekran/v211/adim1.png" });
  // 2 blok x 8 daire = 16 daire, her dairede arsa payı (Başlarken'de "arsa payı" tamam), sabit 1.250,00
  await kurulumV2Doldur(page, { ad: AD, il: "Ankara", ilce: "Çankaya", bloklar: [8, 8], aidat: "1.250,00", pay: true });
  await expect(page.getByTestId("hazir-sayilar")).toContainText("16");
  await ekranKaydet(page, { path: "../../demo-ekran/v211/adim4.png" });
  await page.goto("/baslarken");
  await expect(page).toHaveURL(/\/baslarken/);
  await expect(page.getByTestId("baslarken-yuzde")).toHaveText("%40");
  await expect(page.getByTestId("madde-daireler")).toContainText("2 blok, 16 daire");
  await expect(page.getByTestId("madde-daireler")).toHaveAttribute("data-tamam", "1");
  await expect(page.getByTestId("madde-arsa")).toHaveAttribute("data-tamam", "1");
  await expect(page.getByTestId("madde-kisiler")).toHaveAttribute("data-tamam", "0");
  await expect(page.getByTestId("madde-davet")).toContainText("Yakında");
  await expect(page.getByTestId("site-secici")).toContainText(AD);
  await ekranKaydet(page, { path: "../../demo-ekran/v211/baslarken.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await ekranKaydet(page, { path: "../../demo-ekran/v211/baslarken-mobil.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });

  // KR-2 (#7): V2-09'dan beri tüm ekranlar AKTİF siteyi okur; "demo siteyi gösteriyor" bandı kaldırıldı (yanıltıcıydı)
  await page.goto("/panel");
  await expect(page.getByTestId("site-uyari")).toHaveCount(0);

  // Site seçici: demo siteye dön
  await page.getByTestId("site-secici").click();
  await ekranKaydet(page, { path: "../../demo-ekran/v211/site-secici.png" });
  await page.getByRole("option", { name: /Kalevar Demo Sitesi/ }).getByRole("button").click();
  await expect(page).toHaveURL(/\/panel/);
  await expect(page.getByTestId("site-secici")).toContainText("Kalevar Demo Sitesi");
  await expect(page.getByTestId("site-uyari")).toHaveCount(0);
  const gorev = page.locator("p", { hasText: "dairenin ödemesi gecikmiş" }).locator("xpath=..");
  await expect(gorev.locator("p").first()).toHaveText("16");
});
