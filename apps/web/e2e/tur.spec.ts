import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../docs/qa/tur";

test("TUR-1 ilk açılışta görünür, Atla sonrası yeniden yüklemede görünmez, tekrar başlat çalışır", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto("/panel");
  await expect(page.getByTestId("tur-kart")).toHaveCount(0); // demo/e2e: kendiliğinden açılmaz
  await page.goto("/panel?yeni=1");
  const kart = page.getByTestId("tur-kart");
  await expect(kart).toBeVisible();
  await expect(page.getByTestId("tur-ilerleme")).toHaveText("1/9");
  await expect(page.getByTestId("tur-isik")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/masaustu-1-site.png` });
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("tur-ilerleme")).toHaveText("2/9");
  await page.getByTestId("tur-ileri").click();
  await expect(kart.getByRole("heading", { name: "Daireler ve Sakinler" })).toBeVisible();
  await page.waitForTimeout(400); // spot ışığı geçişi bitsin
  await ekranKaydet(page, { path: `${EKRAN}/masaustu-3-daireler.png` });
  await page.getByTestId("tur-geri").click();
  await expect(page.getByTestId("tur-ilerleme")).toHaveText("2/9");
  await page.getByTestId("tur-atla").click();
  await expect(kart).toHaveCount(0);
  await page.goto("/panel?yeni=1");
  await expect(page.getByTestId("tur-baslat")).toBeVisible();
  await expect(kart).toHaveCount(0);
  await page.getByTestId("tur-baslat").click();
  await expect(kart).toBeVisible();
  await expect(page.getByTestId("tur-ilerleme")).toHaveText("1/9");
  await page.keyboard.press("Escape");
  await expect(kart).toHaveCount(0);
});

test("TUR-1 390px: kart ekran içinde, yatay taşma yok, son adımda Bitir", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/panel");
  await page.getByTestId("tur-baslat").click();
  const kart = page.getByTestId("tur-kart");
  await expect(kart).toBeVisible();
  for (let n = 0; n < 4; n++) await page.getByTestId("tur-ileri").click(); // 5/9: menü kapalı -> ortada kart
  await expect(page.getByTestId("tur-ilerleme")).toHaveText("5/9");
  await expect(page.getByTestId("tur-isik")).toHaveCount(0);
  const kutu = (await kart.boundingBox())!;
  expect(kutu.x).toBeGreaterThanOrEqual(0);
  expect(kutu.x + kutu.width).toBeLessThanOrEqual(390);
  expect(kutu.y + kutu.height).toBeLessThanOrEqual(780);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await ekranKaydet(page, { path: `${EKRAN}/mobil-390-adim5.png` });
  for (let n = 0; n < 4; n++) await page.getByTestId("tur-ileri").click();
  await expect(page.getByTestId("tur-ileri")).toHaveText("Bitir");
  await page.getByTestId("tur-ileri").click();
  await expect(kart).toHaveCount(0);
});
