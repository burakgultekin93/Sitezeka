import { test, expect } from "./yardimci/test";

// V2-08 sayaç: Aralık okumaları -> dağıtım önizle -> uygula -> geri al. Kasım yalnız görüntülenir.
test("sayaç: okuma, önizleme (oran boşsa uyarı), uygula, geri al; Kasım salt görüntü", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  // Kasım taslağı: salt görüntü
  await page.goto("/sayac?donem=2026-11");
  await expect(page.getByTestId("salt-gorunum")).toContainText("yalnızca görüntülenir");
  await expect(page.getByTestId("dagitim-onizle")).toHaveCount(0);
  await expect(page.getByTestId("ornek-doldur")).toHaveCount(0);
  await expect(page.getByTestId("dagitim-kayit").first()).toHaveAttribute("data-durum", "TASLAK");
  expect(await page.getByTestId("okuma-satir").count()).toBe(48);
  expect(await page.locator('[data-testid="okuma-satir"][data-uyari]').count()).toBeGreaterThanOrEqual(2);

  // Aralık: okumalar
  await page.goto("/sayac");
  await expect(page.getByTestId("okuma-ozet")).toContainText("0 / 48");
  await page.getByTestId("ornek-doldur").click();
  await page.getByTestId("okuma-kaydet").click();
  await expect(page.getByTestId("sayac-bildirim")).toContainText("48 okuma kaydedildi");
  await expect(page.getByTestId("okuma-ozet")).toContainText("48 / 48");
  expect(await page.locator('[data-testid="okuma-satir"][data-uyari]').count()).toBeGreaterThanOrEqual(1);

  // Oran boş: uyarı + uygulanamaz
  await page.getByTestId("dagitim-onizle").click();
  await expect(page.getByTestId("mevzuat-uyari")).toContainText("mevzuat kaynağını kontrol edin");
  await expect(page.getByTestId("dagitim-uygula")).toBeDisabled();

  // Oran 20: uygulanabilir
  await page.getByTestId("ortak-yuzde").fill("20");
  await page.getByTestId("dagitim-onizle").click();
  await expect(page.getByTestId("toplam-kontrol")).toContainText("tam eşit");
  await expect(page.getByTestId("mevzuat-uyari")).toHaveCount(0);
  await expect(page.getByTestId("dagitim-satir")).toHaveCount(48);
  await page.getByTestId("dagitim-uygula").click();
  await page.getByTestId("uygula-onayla").click();
  await expect(page.getByTestId("sayac-bildirim")).toContainText("48 daireye borç olarak yazıldı");
  await expect(page.getByTestId("dagitim-kayit").first()).toHaveAttribute("data-durum", "UYGULANDI");

  // Geri al
  await page.getByTestId("dagitim-geri-al").click();
  await page.getByTestId("geri-al-gerekce").fill("e2e denemesi");
  await page.getByTestId("geri-al-onayla").click();
  await expect(page.getByTestId("sayac-bildirim")).toContainText("geri alındı");
  await expect(page.getByTestId("dagitim-kayit").first()).toHaveAttribute("data-durum", "GERI_ALINDI");

  // Kilit rakam geri geldi
  await page.goto("/bakiye/B-7");
  await page.getByRole("tab", { name: "Birleşik" }).click();
  await expect(page.getByText("Toplam güncel borç").locator("xpath=following-sibling::p").first()).toHaveText("4.589,78 ₺");
});
