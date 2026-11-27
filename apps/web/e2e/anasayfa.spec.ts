import { test, expect } from "@playwright/test";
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
  await menu.getByRole("link", { name: "Daireler" }).click();
  await expect(page.getByRole("heading", { name: "Daireler", exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Blok filtresi" }).getByRole("link", { name: "B Blok" }).click();
  await expect(page.getByRole("cell", { name: "B-12", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "A-1", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "B-12 bakiyesini aç" }).click();
  await expect(page).toHaveURL(/\/bakiye\/B-12$/);
  await expect(page.getByRole("heading", { name: /B-12/ })).toBeVisible();
  await page.getByRole("tab", { name: "Birleşik" }).click();
  await expect(page.getByText("Toplam güncel borç")).toBeVisible();
  await menu.getByRole("link", { name: "Banka" }).click();
  await expect(page.getByText("Çok yakında")).toBeVisible();
});

test("mobilde menü açılır", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Menüyü aç" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Faturalar" }).click();
  await expect(page).toHaveURL(/\/faturalar$/);
});

test("ekran görüntüleri", async ({ page }) => {
  fs.mkdirSync("../../demo-ekran/g13", { recursive: true });
  const sayfalar = [
    ["panel", "/panel"],
    ["daireler", "/daireler"],
    ["bakiye-b12", "/bakiye/B-12"],
  ];
  for (const [boyut, w, h] of [["masaustu", 1440, 900], ["mobil", 390, 844]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const [ad, yol] of sayfalar) {
      await page.goto(yol);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(600);
      await page.screenshot({ path: `../../demo-ekran/g13/${ad}-${boyut}.png`, fullPage: true });
    }
  }
});
