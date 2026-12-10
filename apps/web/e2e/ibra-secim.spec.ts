import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// FX-1: ibra maddesinde ibra edilen bölümlerin seçimi + oy ekranında "oy kullanamaz".
const EKRAN = "../../demo-ekran/ux1";
test("ibra seçimi: bölüm işaretle, kaydet, oy ekranında oy kullanamaz görünür", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/genel-kurul");
  const kart = page.getByTestId("ibra-karti");
  await expect(kart).toBeVisible();
  const kutu = kart.locator("input[type=checkbox]").first();
  await kutu.check();
  await kart.getByRole("button", { name: "İbra seçimini kaydet" }).first().click();
  await expect(page.getByRole("status").filter({ hasText: "oy kullanamaz" })).toBeVisible();
  await kart.scrollIntoViewIfNeeded();
  await ekranKaydet(kart, { path: `${EKRAN}/genel-kurul-ibra-1440.png` });
  await page.getByTestId("adim-2").click();
  await page.getByTestId("hizli-katilim").click();
  await expect(page.getByTestId("nisap-durum")).toContainText("SAĞLANDI");
  await page.getByTestId("adim-3").click();
  await page.getByTestId("hizli-oylama").click();
  await expect(page.getByTestId("sonuc-rozeti").first()).toBeVisible();
  await expect(page.getByTestId("ibra-oy-yasagi").first()).toContainText("Bu maddede oy kullanamaz");
});

test("ekran görüntüleri 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [ad, yol] of [["rapor-390", "/raporlar/borclu"], ["cari-390", "/cari"]] as const) {
    await page.goto(yol);
    await page.waitForTimeout(1500);
    await ekranKaydet(page, { path: `${EKRAN}/${ad}.png` });
    const f = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(f, ad).toBeLessThanOrEqual(0);
  }
  await page.goto("/borclandir");
  await page.getByLabel("Nasıl dağıtılsın?").selectOption("M2");
  await page.getByLabel("Toplam tutar (₺)").fill("48.000,00");
  await page.getByTestId("onizle").click();
  await expect(page.getByTestId("onizleme-pencere")).toBeVisible();
  await expect(page.getByTestId("kaydir-ipucu")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/onizleme-390.png` });
});
