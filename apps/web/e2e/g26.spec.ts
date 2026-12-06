import type { Page } from "@playwright/test";
import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/g26";
test.describe.configure({ mode: "serial" });

async function sifirla(page: Page) {
  await page.goto("/takvim");
  await page.getByRole("button", { name: "Demo verisini sıfırla" }).click();
  await expect(page.getByRole("status").filter({ hasText: /sıfırlandı|yoktu/ })).toBeVisible();
}
const panelSayi = async (page: Page) => {
  await page.goto("/panel");
  return (await page.getByRole("link", { name: /yükümlülük bu ay eksik/ }).locator("xpath=ancestor::*[contains(@class,'p-4')][1]").locator("p").first().textContent())?.trim();
};

const ozetSayi = async (page: Page) => Number(((await page.getByTestId("eksik-ozet").textContent()) ?? "").match(/(\d+) eksik/)?.[1]);

test("takvim: demo verisinde Kasım 2026 tam 4 eksik (Bakım 3, Fatura 1)", async ({ page }) => {
  await sifirla(page);
  await expect(page.getByTestId("eksik-ozet")).toHaveText("Kasım 2026: 4 eksik");
  await expect(page.getByLabel("Kategoriye göre eksikler")).toContainText("Bakım 3");
  await expect(page.getByLabel("Kategoriye göre eksikler")).toContainText("Fatura 1");
});

test("takvim: N eksik -> yapıldı -> N-1 (panel N-1) -> sıfırla -> N", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sifirla(page);
  const n = await ozetSayi(page);
  expect(n).toBeGreaterThanOrEqual(3);
  await expect(page.getByTestId("eksik-listesi").getByTestId("eksik-kart")).toHaveCount(n);
  expect(await panelSayi(page)).toBe(String(n));
  await page.goto("/takvim");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/eksik-listesi-masaustu.png`, fullPage: true });

  await page.getByRole("button", { name: /Yapıldı olarak işaretle: Asansör bakımı/ }).click();
  await page.getByLabel(/Belge adı/).fill("asansor-bakim-kasim.pdf");
  await page.getByLabel(/^Not/).fill("Firma geldi");
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.getByTestId("eksik-ozet")).toHaveText(`Kasım 2026: ${n - 1} eksik`);
  await expect(page.getByTestId("eksik-listesi").getByTestId("eksik-kart")).toHaveCount(n - 1);
  expect(await panelSayi(page)).toBe(String(n - 1));

  await page.goto("/takvim");
  await page.getByRole("button", { name: "Demo verisini sıfırla" }).click();
  await expect(page.getByTestId("eksik-ozet")).toHaveText(`Kasım 2026: ${n} eksik`);
  expect(await panelSayi(page)).toBe(String(n));
});

test("takvim: ay gezinme, yükümlülükler sekmesi, şablondan ekle", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sifirla(page);
  await page.getByTestId("ay-izgara").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("ay-baslik")).toHaveText("Kasım 2026");
  await ekranKaydet(page, { path: `${EKRAN}/ay-gorunumu-masaustu.png` });
  await page.getByRole("button", { name: "Sonraki ay" }).click();
  await expect(page.getByTestId("ay-baslik")).toHaveText("Aralık 2026");
  await page.getByRole("button", { name: "Önceki ay" }).click();
  await page.getByRole("button", { name: "Önceki ay" }).click();
  await expect(page.getByTestId("ay-baslik")).toHaveText("Ekim 2026");

  await page.getByRole("tab", { name: "Yükümlülükler" }).click();
  await expect(page.getByTestId("yukumluluk-tablosu")).toContainText("Asansör bakımı");
  await expect(page.getByTestId("yukumluluk-tablosu").getByText("mevzuat kaynağını kontrol edin").first()).toBeVisible();
  const once = await page.getByTestId("yukumluluk-tablosu").locator("tbody tr").count();
  await page.getByTestId("sablon-ac").click();
  await page.getByLabel(/Yangın söndürme tüpleri/).check();
  await page.getByTestId("sablon-ekle").click();
  await expect(page.getByTestId("yukumluluk-tablosu").locator("tbody tr")).toHaveCount(once + 1);
  await ekranKaydet(page, { path: `${EKRAN}/yukumlulukler-masaustu.png` });
  await sifirla(page);
  await page.getByRole("tab", { name: "Yükümlülükler" }).click();
  await expect(page.getByTestId("yukumluluk-tablosu").locator("tbody tr")).toHaveCount(once);
});

test("takvim mobil ekran görüntüleri", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sifirla(page);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/takvim-mobil.png`, fullPage: true });
});
