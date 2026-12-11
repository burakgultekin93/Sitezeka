import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";
import { e2eSiteleriniSil } from "./yardimci/site-sil";

const AD = `E2E-Deneme Sitesi ${Date.now()}`;

test.afterAll(async () => { await e2eSiteleriniSil(); });

test("V2-11 kurulum sihirbazı -> başlarken -> demo siteye dön", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await page.getByTestId("yeni-site-kur").click();
  await expect(page).toHaveURL(/\/kurulum/);

  // Adım 1: boş geçilemez, açıklayıcı Türkçe mesaj
  await page.getByRole("button", { name: /Devam/ }).click();
  await expect(page.getByRole("alert").first()).toContainText("Site adını yazın");
  await page.getByLabel("Site adı").fill(AD);
  await page.getByLabel("İl", { exact: true }).fill("Ankara");
  await page.getByLabel("İlçe").fill("Çankaya");
  await ekranKaydet(page, { path: "../../demo-ekran/v211/adim1.png" });
  await page.getByRole("button", { name: /Devam/ }).click();

  // Adım 2: 2 blok x (2 kat x 4 daire) = 16 daire, canlı önizleme
  await page.getByLabel("Kaç blok var?").fill("2");
  await page.getByLabel("Kat sayısı").fill("2");
  await page.getByLabel("Kat başına daire").fill("4");
  await expect(page.getByTestId("onizleme")).toContainText("A-1 … A-8");
  await expect(page.getByTestId("onizleme")).toContainText("B-1 … B-8");
  await expect(page.getByTestId("onizleme")).toContainText("toplam 16 daire");
  await ekranKaydet(page, { path: "../../demo-ekran/v211/adim2.png" });
  await page.getByRole("button", { name: /Devam/ }).click();

  // Adım 3
  await expect(page.getByTestId("arsa-excel")).toBeVisible();
  // Demo dışı modda arsa payı varsayılanı "Sonra gireceğim"; %40 beklentisi için "Eşit dağıt" seçilir.
  if (process.env.ACIK_KAYIT === "true") await page.getByText("Eşit dağıt", { exact: true }).click();
  await page.getByLabel(/Aylık aidat/).fill("1.250,00");
  await ekranKaydet(page, { path: "../../demo-ekran/v211/adim3.png" });
  await page.getByRole("button", { name: /Devam/ }).click();

  // Adım 4: özet
  await expect(page.getByTestId("ozet")).toContainText("Toplam 16 daire");
  await expect(page.getByTestId("ozet")).toContainText("1.250,00 ₺");
  await ekranKaydet(page, { path: "../../demo-ekran/v211/adim4.png" });
  await page.getByTestId("olustur").click();

  // Başlarken: 2/5 adım = %40. Ürün kararı (B5): demo dışı (ACIK_KAYIT=true) modda oluşturma sonrası /panel; demoda /baslarken.
  if (process.env.ACIK_KAYIT === "true") {
    await expect(page).toHaveURL(/\/panel/);
    await page.goto("/baslarken");
  }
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
