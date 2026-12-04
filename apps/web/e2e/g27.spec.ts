import type { Page } from "@playwright/test";
import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/g27";
test.describe.configure({ mode: "serial" });

async function sifirla(page: Page) {
  await page.goto("/faturalar");
  await page.getByRole("button", { name: "Demo verisini sıfırla" }).click();
  // Sıfırlama seed'i yeniden kurar (birkaç sn): bitiş bildirimini bekle.
  await expect(page.getByRole("status").filter({ hasText: "sıfırlandı" })).toBeVisible({ timeout: 60000 });
  await expect(page.getByText("Henüz fatura girilmedi")).toBeVisible();
}

async function borc(page: Page, daire: string): Promise<string> {
  await page.goto(`/bakiye/${daire}`);
  await page.getByRole("tab", { name: "Birleşik" }).click();
  return (await page.getByText("Toplam güncel borç").locator("xpath=following-sibling::p").first().textContent()) ?? "";
}

test("fatura: örnek elektrik faturası okunur, dağıtılır, bakiye artar, sıfırlanır", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sifirla(page);
  const once = await borc(page, "A-1");

  await page.goto("/faturalar");
  await page.getByTestId("ornek-elektrik-ortak-alan").click();
  await expect(page.getByTestId("okunuyor")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/okunuyor-masaustu.png` });
  await expect(page.getByLabel("Tutar (₺)")).toHaveValue("4.872,35", { timeout: 15000 });
  await expect(page.getByLabel("Tedarikçi")).toHaveValue("Örnek Enerji A.Ş.");
  await expect(page.getByTestId("alan-tutar")).toHaveAttribute("data-dusuk", "hayir");
  await page.waitForLoadState("networkidle");
  await ekranKaydet(page, { path: `${EKRAN}/okuma-sonucu-masaustu.png` });

  await page.getByRole("radio", { name: /Arsa payı/ }).click();
  await expect(page.getByTestId("dagitim-toplam")).toHaveText("4.872,35 ₺");
  await page.getByRole("radio", { name: /Eşit/ }).click();
  await expect(page.getByTestId("dagitim-toplam")).toHaveText("4.872,35 ₺");
  await page.getByRole("radio", { name: /Arsa payı/ }).click();
  await page.getByTestId("dagitim").scrollIntoViewIfNeeded();
  await ekranKaydet(page, { path: `${EKRAN}/dagitim-onizleme-masaustu.png` });

  await page.getByTestId("onayla-dagit").click();
  await expect(page.getByTestId("onay-daire")).toHaveText("48");
  await expect(page.getByTestId("onay-tutar")).toHaveText("4.872,35 ₺");
  await page.getByTestId("onayi-bitir").click();
  await expect(page.getByRole("status").filter({ hasText: "48 daireye dağıtıldı" })).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId("gider-tablosu")).toContainText("Örnek Enerji A.Ş.");

  const sonra = await borc(page, "A-1");
  expect(sonra).not.toBe(once);

  await page.goto("/panel");
  await expect(page.getByText("beklenen fatura bu ay girilmedi")).toBeVisible();

  await sifirla(page);
  expect(await borc(page, "A-1")).toBe(once);
});

test("fatura: asansör faturasında sarı alanlar; bilinmeyen görselde elle giriş", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sifirla(page);
  await page.goto("/faturalar");
  await page.getByTestId("ornek-asansor-bakim").click();
  await expect(page.getByTestId("alan-faturaTuru")).toHaveAttribute("data-dusuk", "evet", { timeout: 15000 });
  await expect(page.getByTestId("alan-aboneNo")).toHaveAttribute("data-dusuk", "evet");
  await expect(page.getByTestId("alan-tutar")).toHaveAttribute("data-dusuk", "hayir");
  await expect(page.getByTestId("uyarilar")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/sari-alanlar-masaustu.png` });
  // Düzeltince sarı kalkar
  await page.getByLabel("Abone / tesisat no").fill("AS-2026-0042 ");
  await expect(page.getByTestId("alan-aboneNo")).toHaveAttribute("data-dusuk", "hayir");

  await page.getByRole("button", { name: /Vazgeç, başka fatura seç/ }).click();
  await page.getByTestId("dosya-girdisi").setInputFiles({ name: "bilinmeyen.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a", "hex") });
  await expect(page.getByTestId("okunamadi")).toBeVisible({ timeout: 15000 });
  await expect(page.getByLabel("Tedarikçi")).toHaveValue("");
});

test("fatura mobil ekran görüntüleri", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sifirla(page);
  await page.goto("/faturalar");
  await page.waitForLoadState("networkidle");
  await ekranKaydet(page, { path: `${EKRAN}/yukleme-mobil.png` });
  await page.getByTestId("ornek-su").click();
  await expect(page.getByLabel("Tutar (₺)")).toHaveValue("18.640,90", { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/okuma-sonucu-mobil.png`, fullPage: true });
});
