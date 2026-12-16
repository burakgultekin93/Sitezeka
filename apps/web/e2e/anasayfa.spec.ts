import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";
import fs from "node:fs";

test("kök adres panele yönlenir", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/panel$/);
  await expect(page.getByRole("heading", { name: "Bugün yapılacaklar" })).toBeVisible();
  await expect(page.getByText("DEMO · sahte veri")).toBeVisible();
  await expect(page.getByText("Kalevar Demo Sitesi")).toBeVisible();
});

test("menüden gezinme", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  const menu = page.getByRole("navigation", { name: "Ana menü" });
  await menu.getByRole("button", { name: "Üyeler" }).click();
  await menu.getByRole("link", { name: "Taşınmaz listesi" }).click();
  await expect(page.getByRole("heading", { name: "Taşınmaz listesi (daireler)", exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Blok filtresi" }).getByRole("link", { name: "B Blok" }).click();
  await expect(page.getByRole("cell", { name: "B-12", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "A-1", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "B-12 bakiyesini aç" }).click();
  await expect(page).toHaveURL(/\/bakiye\/B-12$/);
  await expect(page.getByRole("heading", { name: /B-12/ })).toBeVisible();
  await page.getByRole("tab", { name: "Birleşik" }).click();
  await expect(page.getByText("Toplam güncel borç")).toBeVisible();
  await menu.getByRole("button", { name: "Tahsilat ve Kasa" }).click();
  await menu.getByRole("link", { name: "Banka", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Banka ekstresi" })).toBeVisible();
});

test("bakiye: B-3 ve B-7 toplam borcu hesap motoruyla aynı", async ({ page }) => {
  for (const [daire, tutar] of [["B-3", "18.241,33 ₺"], ["B-7", "4.589,78 ₺"]]) {
    await page.goto(`/bakiye/${daire}`);
    await page.getByRole("tab", { name: "Birleşik" }).click();
    await expect(page.getByRole("tabpanel", { name: "Birleşik" }).getByText(tutar, { exact: true })).toBeVisible();
  }
});

test("daireler: 48 daire listelenir", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler");
  await expect(page.getByText("48 daire.")).toBeVisible();
  await expect(page.getByRole("link", { name: /bakiyesini aç/ })).toHaveCount(48);
});

test("panel: 16 dairenin ödemesi gecikmiş görünür", async ({ page }) => {
  await page.goto("/panel");
  const kart = page.locator("div.min-w-0", { hasText: "dairenin ödemesi gecikmiş" });
  await expect(kart.locator("p").first()).toHaveText("16");
});

test("panel: grafik çubukları çizilir", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
  expect(await page.locator(".recharts-bar-rectangle").count()).toBeGreaterThanOrEqual(6);
});

test("mobilde menü açılır", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Menüyü aç" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Gider ve Faturalar" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Faturalar" }).click();
  await expect(page).toHaveURL(/\/faturalar$/);
});

test("ekran görüntüleri", async ({ page }) => {
  fs.mkdirSync("../../demo-ekran/g19", { recursive: true });
  const sayfalar = [
    ["panel", "/panel"],
    ["daireler", "/daireler"],
    ["bakiye-b3", "/bakiye/B-3"],
  ];
  for (const [boyut, w, h] of [["masaustu", 1440, 900], ["mobil", 390, 844]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const [ad, yol] of sayfalar) {
      await page.goto(yol);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(600);
      await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `../../demo-ekran/g19/${ad}-${boyut}.png`, fullPage: true });
    }
  }
});
