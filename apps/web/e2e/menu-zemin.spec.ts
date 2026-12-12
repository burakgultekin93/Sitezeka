import type { Page } from "@playwright/test";
import { expect, test } from "./yardimci/test";

// MENÜ-ZEMİN: menü yüzeyleri (sol menü açık/dar, mobil çekmece, üst menü şeridi ve açılır paneller) her genişlikte ve her temada
// OPAK arka plana sahip olmalı. Eski tarayıcıyı taklit için degrade bildirimi de geçersiz kılınır ("in oklab" tanımayan motor
// degradeyi tümden düşürür): düz renk yine de kalmalı, yoksa beyaz menü yazısı açık renkli sayfa üstünde kaybolur.
const GENISLIK = [700, 900, 1024, 1200, 1280];
const TEMALAR = ["deniz", "acik", "gece"];

async function hazirla(page: Page, w: number, tema: string, konum: "SOL" | "UST", dar: boolean) {
  await page.setViewportSize({ width: w, height: 760 });
  await page.addInitScript(([t, k, d]) => {
    window.localStorage.setItem("sz-tema", t);
    window.localStorage.setItem("sz-menu-konumu", k);
    window.localStorage.setItem("sz-menu-daraltilmis", d);
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = ".bg-gradient-to-b,.bg-gradient-to-r{--tw-gradient-position: to bottom in bilinmeyen-uzay !important}";
      document.head.appendChild(s);
    });
  }, [tema, konum, dar ? "1" : "0"]);
  await page.goto("/panel");
}
async function opak(page: Page, testid: string) {
  const el = page.getByTestId(testid).first();
  await expect(el).toBeVisible();
  const alfa = await el.evaluate((e) => {
    const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g) ?? [];
    return m.length > 3 ? Number(m[3]) : 1;
  });
  expect(alfa, `${testid}: arka plan şeffaf`).toBe(1);
}

for (const tema of TEMALAR) {
  for (const w of GENISLIK) {
    test(`Menü zemini opak: ${tema} ${w}px`, async ({ page }) => {
      // Sol menü: >=1024 yan menü (açık ve dar), altında çekmece.
      await hazirla(page, w, tema, "SOL", false);
      if (w >= 1024) {
        await opak(page, "yan-menu");
        await hazirla(page, w, tema, "SOL", true); // sonraki init betiği öncekini ezer
        await opak(page, "yan-menu");
        await page.getByTestId("menu-dar").locator("button").nth(1).click();
        await opak(page, "menu-acilir");
      } else {
        await page.getByRole("button", { name: /Menüyü aç/ }).click();
        await opak(page, "mobil-menu");
      }
      // Üst menü modu.
      await hazirla(page, w, tema, "UST", false);
      if (w >= 1024) {
        await opak(page, "ust-menu-seridi");
        await page.getByTestId("ust-menu-baslik-tahsilat").click();
        await opak(page, "ust-menu-panel");
      } else {
        await page.getByRole("button", { name: /Menüyü aç/ }).click();
        await opak(page, "mobil-menu");
      }
    });
  }
}
