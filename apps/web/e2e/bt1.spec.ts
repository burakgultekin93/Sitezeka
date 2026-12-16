import { test, expect } from "./yardimci/test";

// BT-1: demo sitesi varsayılan birim adı "Daire" ve bölüm türü KONUT: metinler değişmez, Tür sütunu görünür.
test("bt1: daireler listesinde Tür sütunu ve varsayılan 'Daire' etiketi", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler");
  await expect(page.getByRole("heading", { name: "Daireler" })).toBeVisible();
  await expect(page.getByText("48 daire.")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Tür" })).toBeVisible();
  await expect(page.getByTestId("bolum-turu")).toHaveCount(48);
  await expect(page.getByTestId("bolum-turu").first()).toHaveText("Konut");
});

test("bt1: bakiye detayında geri bağlantısı ve panelde varsayılan etiketler", async ({ page }) => {
  await page.goto("/bakiye/A-1");
  await expect(page.getByRole("link", { name: /Daireler/ }).first()).toBeVisible();
  await page.goto("/panel");
  await expect(page.locator("div.min-w-0", { hasText: "dairenin ödemesi gecikmiş" }).first()).toBeVisible();
});
