import { expect, test } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";

test("V2-12 yaşlandırma kartı", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  const kart = page.getByTestId("yaslandirma-karti");
  await expect(kart).toBeVisible();
  const dilimler = kart.getByTestId("yas-dilim");
  await expect(dilimler).toHaveCount(5);
  let toplam = 0;
  for (const d of await dilimler.all()) toplam += Number(await d.getAttribute("data-tutar"));
  expect(toplam).toBe(Number(await kart.getByTestId("yas-toplam").getAttribute("data-tutar")));
  await expect(page.getByTestId("en-borclu").getByRole("link")).toHaveCount(6);
  await expect(page.getByTestId("son-islemler")).toBeVisible();
  await ekranKaydet(page, { path: "../../demo-ekran/v212/panel-masaustu.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await ekranKaydet(page, { path: "../../demo-ekran/v212/panel-mobil.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");

  const dilim = page.getByTestId("yaslandirma-karti").getByTestId("yas-dilim").filter({ hasText: "31-60" });
  const sayi = Number((await dilim.innerText()).match(/(\d+) daire/)![1]);
  await dilim.click();
  await expect(page).toHaveURL(/\/daireler\?yas=31-60/);
  await expect(page.getByTestId("yas-filtre")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(sayi);
  await ekranKaydet(page, { path: "../../demo-ekran/v212/daireler-filtreli.png" });
});
