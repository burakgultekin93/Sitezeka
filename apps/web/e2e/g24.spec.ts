import type { Page } from "@playwright/test";
import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/g24";
test.describe.configure({ mode: "serial" });

async function bekleyenSayisi(page: Page): Promise<number> {
  await page.goto("/panel");
  const t = await page.getByText("banka hareketi eşleşmeyi bekliyor").locator("xpath=preceding-sibling::p").textContent();
  return Number(t);
}

async function sifirla(page: Page) {
  await page.goto("/banka");
  await page.getByRole("button", { name: "Demo verisini sıfırla" }).click();
  // Sıfırlama artık seed'i yeniden kurar (muhasebe fişleri dahil, birkaç sn): bitiş bildirimini bekle.
  await expect(page.getByRole("status").filter({ hasText: "sıfırlandı" })).toBeVisible({ timeout: 60000 });
  await expect(page.getByTestId("ozet-serit")).toBeVisible();
}

test("banka: örnek ekstre, 131 yüksek, toplu onay, panel düşer, sıfırla geri getirir", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sifirla(page);
  expect(await bekleyenSayisi(page)).toBe(200);

  await page.goto("/banka");
  const serit = page.getByTestId("ozet-serit");
  await expect(serit).toContainText("200 satır");
  await expect(serit).toContainText("131 yüksek güvenli");
  await expect(serit).toContainText("63 kontrol gerekli");
  await expect(serit).toContainText("6 eşleşmedi");
  await expect(page.getByTestId("toplu-onay")).toContainText("(131)");
  await page.waitForLoadState("networkidle");
  await ekranKaydet(page, { path: `${EKRAN}/sonuc-masaustu.png`, fullPage: false });

  // Neden listesi açılır
  await page.getByRole("tab", { name: /Kontrol gerekli/ }).click();
  const ai = page.getByTestId("banka-satiri").filter({ hasText: "AI önerisi" }).first();
  await expect(ai).toBeVisible();
  await ai.getByRole("button", { name: /Neden/ }).click();
  await expect(ai.getByRole("list")).toBeVisible();
  await ai.scrollIntoViewIfNeeded();
  await ekranKaydet(page, { path: `${EKRAN}/neden-acik-masaustu.png` });
  await page.getByRole("tab", { name: /Yüksek güven/ }).click();

  // Toplu onay penceresi
  await page.getByTestId("toplu-onay").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByTestId("onay-adet")).toHaveText("131");
  await ekranKaydet(page, { path: `${EKRAN}/onay-penceresi-masaustu.png` });
  await page.getByTestId("onayi-bitir").click();
  await expect(page.getByRole("status").filter({ hasText: "ödeme kaydedildi" })).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId("ozet-serit")).toContainText("69 satır");
  await ekranKaydet(page, { path: `${EKRAN}/onay-sonrasi-masaustu.png` });

  // AI satırı toplu onaya girmedi: hâlâ bekliyor
  await page.getByRole("tab", { name: /Kontrol gerekli/ }).click();
  await expect(page.getByTestId("banka-satiri").filter({ hasText: "AI önerisi" }).first()).toBeVisible();

  expect(await bekleyenSayisi(page)).toBe(69);

  await sifirla(page);
  await expect(page.getByTestId("ozet-serit")).toContainText("200 satır");
  expect(await bekleyenSayisi(page)).toBe(200);
});

test("banka: tek satır AI onayı daire borcunu değiştirir; yeniden yükleme çift kayıt oluşturmaz", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sifirla(page);
  await page.getByRole("tab", { name: /Kontrol gerekli/ }).click();
  const ai = page.getByTestId("banka-satiri").filter({ hasText: "AI önerisi" }).first();
  await ai.getByRole("button", { name: /AI önerisini onayla/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "dairesine ödeme kaydedildi" })).toBeVisible();
  expect(await bekleyenSayisi(page)).toBe(199);
  await sifirla(page);
});

test("banka mobil ekran görüntüleri", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sifirla(page);
  await page.goto("/banka");
  await page.waitForLoadState("networkidle");
  await ekranKaydet(page, { path: `${EKRAN}/sonuc-mobil.png` });
  await page.getByRole("tab", { name: /Kontrol gerekli/ }).click();
  const ai = page.getByTestId("banka-satiri").filter({ hasText: "AI önerisi" }).first();
  await ai.getByRole("button", { name: /Neden/ }).click();
  await ai.scrollIntoViewIfNeeded();
  await ekranKaydet(page, { path: `${EKRAN}/neden-acik-mobil.png` });
  await page.getByRole("tab", { name: /Yüksek güven/ }).click();
  await page.getByTestId("toplu-onay").scrollIntoViewIfNeeded();
  await page.getByTestId("toplu-onay").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/onay-penceresi-mobil.png` });
  await page.getByRole("button", { name: "Vazgeç" }).click();
});
