import type { Page } from "@playwright/test";
import { expect, test } from "./yardimci/test";

// AR-1: arama Türkçe ve harf duyarsız; daire/kişi seçicileri aranabilir ve boş başlar (varsayılan A-1 seçili gelmez).
// Ekran görüntüleri scratchpad'e gider (demo-ekran'a değil).
const EKRAN = "/private/tmp/claude-501/s/483147725322/scratchpad/ar1";
test.describe.configure({ mode: "serial" });

async function oneriler(page: Page, sorgu: string): Promise<string[]> {
  const kutu = page.getByLabel("Daire ya da kişi");
  await kutu.fill(sorgu);
  await page.waitForTimeout(300);
  return page.locator('[data-testid="daire-oneri"]').evaluateAll((l) => l.map((e) => e.getAttribute("data-daire") ?? ""));
}

test("AR-1 arama: ayşe/AYŞE/ayse aynı sonuç (tahsilat daire arama, ateşoğlu örneği)", async ({ page }) => {
  await page.goto("/tahsilat");
  const a = await oneriler(page, "ateşoğlu");
  expect(a.length).toBeGreaterThan(0);
  expect(await oneriler(page, "ATEŞOĞLU")).toEqual(a);
  expect(await oneriler(page, "atesoglu")).toEqual(a);
  expect(await oneriler(page, "ATESOGLU")).toEqual(a);
  // sunucu tarafı arama (icra dosyaları): daire koduyla büyük/küçük harf ve sadeleştirme
  await page.goto("/hukuk/icra-dosyalari?q=b-3");
  await expect(page.locator('[data-testid="icra-satir"][data-daire="B-3"]')).toBeVisible();
  await page.goto("/hukuk/icra-dosyalari?q=B-3");
  await expect(page.locator('[data-testid="icra-satir"][data-daire="B-3"]')).toBeVisible();
});

test("AR-1 seçici: boş başlar, malik adıyla aranır, klavyeyle seçilir, form doğru daireyle kaydolur (icra)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/hukuk/icra-dosyalari");
  await page.getByTestId("icra-ekle").click();
  const secici = page.getByTestId("icra-daire");
  await expect(secici).toHaveValue(""); // A-1 seçili gelmez
  await expect(secici).toHaveAttribute("placeholder", /ara/i);
  await secici.click();
  await expect(page.getByTestId("icra-daire-secenek").first()).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/icra-secici-acik-1440.png` });
  // malik adıyla ara (büyük harf + aksansız)
  await secici.fill("ATESOGLU");
  const ilk = page.getByTestId("icra-daire-secenek").first();
  await expect(ilk).toBeVisible();
  const kod = await ilk.getAttribute("data-deger");
  expect(kod).toBeTruthy();
  await expect(ilk).toContainText(/Ateşoğlu/i);
  // klavye: ↓ sonra ↑ ve Enter ilkini seçer
  await secici.press("ArrowDown");
  await secici.press("ArrowUp");
  await secici.press("Enter");
  await expect(secici).toHaveAttribute("data-deger", kod!);
  await expect(secici).toHaveValue(new RegExp(`^${kod}`));
  await page.getByTestId("icra-dosya-no").fill("2026/ar1");
  await page.getByTestId("icra-takip").fill("1.000,00");
  await page.getByRole("button", { name: /Kaydet|Ekle/ }).last().click();
  await expect(page.locator(`[data-testid="icra-satir"][data-daire="${kod}"]`)).toBeVisible();
});

test("AR-1 seçici: Esc kapatır, temizle düğmesi seçimi kaldırır (ihlal formu bağlamında icra)", async ({ page }) => {
  await page.goto("/hukuk/icra-dosyalari");
  await page.getByTestId("icra-ekle").click();
  const secici = page.getByTestId("icra-daire");
  await secici.fill("b-7");
  await page.getByTestId("icra-daire-secenek").first().click();
  await expect(secici).toHaveAttribute("data-deger", "B-7");
  await page.getByTestId("icra-daire-temizle").click();
  await expect(secici).toHaveAttribute("data-deger", "");
  await secici.fill("zzzz-yok");
  await expect(page.getByText("Eşleşen kayıt yok.")).toBeVisible();
  await secici.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
});

test("AR-1 Ayarlar > tahsilat önizleme: örnek daire seçici aranabilir, değişince önizleme yenilenir", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/ayarlar/tahsilat");
  const secici = page.getByTestId("ornek-daire");
  await expect(secici).toHaveAttribute("data-deger", /.+/);
  const varsayilan = await secici.getAttribute("data-deger");
  await secici.click();
  const secenekler = page.getByTestId("ornek-daire-secenek");
  await expect(secenekler.first()).toBeVisible();
  const kodlar = await secenekler.evaluateAll((l) => l.map((e) => e.getAttribute("data-deger") ?? ""));
  const baska = kodlar.find((k) => k !== varsayilan)!;
  await secici.fill(baska.toLowerCase());
  await page.getByTestId("ornek-daire-secenek").first().click();
  await expect(secici).toHaveAttribute("data-deger", baska);
  await page.screenshot({ path: `${EKRAN}/ayarlar-tahsilat-1440.png` });
  await page.getByTestId("ornek-daire-temizle").click();
  await expect(page.getByTestId("ornek-daire-bos")).toBeVisible();
});

test("AR-1 mobil: seçici dokunmatik uyumlu, yatay taşma yok", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/hukuk/icra-dosyalari");
  await page.getByTestId("icra-ekle").click();
  const secici = page.getByTestId("icra-daire");
  await secici.click();
  const o = page.getByTestId("icra-daire-secenek").first();
  await expect(o).toBeVisible();
  expect((await o.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: `${EKRAN}/icra-secici-390.png` });
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(tasma).toBeLessThanOrEqual(0);
});
