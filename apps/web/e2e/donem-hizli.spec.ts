import { expect, test } from "@playwright/test";

// 2026-12-01 mizan "ay seçimi" çökmesi: hızlı art arda dönem tıklaması tek sunucu isteğine iner ve ekran son seçime gelir.
test("rapor dönem seçici: 12 hızlı tıklama tek istek, ekran son seçimi gösterir", async ({ page }) => {
  await page.goto("/raporlar/mizan");
  await expect(page.getByTestId("donem-secici")).toBeVisible();
  const istekler: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/raporlar/mizan?donem=")) istekler.push(r.url()); });
  const kodlar = ["gecen-ay", "son-6-ay", "bu-yil", "bu-ay"];
  for (let i = 0; i < 12; i++) await page.getByTestId(`donem-${kodlar[i % 4]}`).click({ delay: 0 });
  // 12. tık "bu-yil" değil "bu-ay" (i=11 -> 11 % 4 = 3): zaten açık olan dönem, istek gitmez. Bir tık daha: bu-yil.
  await page.getByTestId("donem-bu-yil").click();
  await expect(page).toHaveURL(/donem=bu-yil/);
  await expect(page.getByTestId("rapor-toplam")).toBeVisible();
  await expect(page.getByTestId("donem-bu-yil")).toHaveAttribute("aria-current", "page");
  expect(istekler.length).toBe(1);
});

test("rapor dönem seçici: art arda normal geçişler her seferinde ekrana yansır", async ({ page }) => {
  await page.goto("/raporlar/tahsilat");
  for (const k of ["gecen-ay", "bu-yil", "son-6-ay", "bu-ay", "gecen-ay"]) {
    await page.getByTestId(`donem-${k}`).click();
    await expect(page).toHaveURL(new RegExp(`donem=${k}`));
    await expect(page.getByTestId(`donem-${k}`)).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("donem-yukleniyor")).toHaveCount(0);
  }
});
