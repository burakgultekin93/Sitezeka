import { test, expect } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/g32";

test("asistan: ana soru -> 4 satır tablo -> 4 taslak -> kaydet -> listede; desteklenmeyen soru reddedilir", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/asistan");
  await expect(page.getByRole("heading", { name: "AI Asistan" })).toBeVisible();
  const onceki = await page.getByTestId("kayitli-taslak").count();

  await page.getByRole("button", { name: /B blokta 3 aydan fazla borcu olanları/ }).first().click();
  // düşünme izi adım adım belirir
  await expect(page.getByTestId("dusunme-izi").locator("li").first()).toContainText("hesap motorundan");
  await expect(page.getByTestId("asistan-tablo")).toBeVisible({ timeout: 10000 });
  const tablo = page.getByTestId("asistan-tablo");
  for (const k of ["B-3", "B-7", "B-11", "B-14"]) await expect(tablo).toContainText(k);
  await expect(page.getByTestId("asistan-tablo-satir")).toHaveCount(4);
  await expect(page.getByTestId("asistan-tablo-toplam")).toContainText("32.227,79 ₺");
  await expect(page.getByTestId("filtre-satiri")).toContainText("Sorguladım:");
  await expect(page.getByTestId("kaynak-rozetleri")).toContainText("hesap motoru · 28.11.2026");
  await expect(page.getByTestId("taslak-karti")).toHaveCount(4);
  await expect(page.getByTestId("taslak-karti").first()).toContainText("TASLAK — YÖNETİCİ ONAYI BEKLİYOR (gönderilmedi)");
  await expect(page.getByRole("button", { name: /^Gönder/ })).toHaveCount(0);
  await expect(page.getByText("Gönderim pilot aşamasında").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/sonuc-masaustu.png`, fullPage: true });
  await page.getByTestId("taslaklar").scrollIntoViewIfNeeded();
  await ekranKaydet(page.getByTestId("taslaklar"), { path: `${EKRAN}/taslaklar-masaustu.png` });

  // ton: resmi
  await page.getByRole("button", { name: "Resmi" }).click();
  await expect(page.getByRole("button", { name: "Resmi" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("taslak-karti")).toHaveCount(4);

  // birini kaydet
  await page.getByTestId("taslak-karti").first().getByRole("button", { name: "Taslak olarak kaydet" }).click();
  await expect(page.getByTestId("taslak-karti").first().getByTestId("kaydedildi-rozeti")).toBeVisible();
  await expect(page.getByTestId("kayitli-taslak")).toHaveCount(onceki + 1);

  // desteklenmeyen
  await page.getByLabel("Ne öğrenmek veya hazırlatmak istersiniz?").fill("Tüm borçlulara SMS gönder");
  await page.getByRole("button", { name: "Sor" }).click();
  const yeni = page.getByTestId("asistan-tur").first();
  await expect(yeni.getByTestId("oneri-cipleri-cevap")).toBeVisible({ timeout: 10000 });
  await expect(yeni).toContainText("Bunu henüz yapamıyorum");
  await expect(yeni.getByTestId("taslak-karti")).toHaveCount(0);
});

test("asistan mobil + panel kısayolu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/panel");
  await page.getByRole("link", { name: /AI Asistana sor/ }).click();
  await expect(page).toHaveURL(/\/asistan/);
  await page.getByRole("button", { name: /B blokta 3 aydan fazla borcu olanları/ }).first().click();
  await expect(page.getByTestId("taslak-karti")).toHaveCount(4, { timeout: 10000 });
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/mobil.png`, fullPage: true });
});
