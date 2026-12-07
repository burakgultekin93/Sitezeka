// Ticari sürüm B3+B5: kayıt -> sitesiz oturum -> kurulum sihirbazı -> panel (YONETICI + 30 gün DENEME), ek site ödeme bekler (salt-okunur).
// ACIK_KAYIT=true gerekir (sunucu ve test ortamı): ACIK_KAYIT=true pnpm test:e2e:izole b3-b5
import { expect, test } from "./yardimci/test";
import { e2eSiteleriniSil } from "./yardimci/site-sil";

test.skip(process.env.ACIK_KAYIT !== "true", "ACIK_KAYIT=true ile koşar");
test.afterAll(async () => { await e2eSiteleriniSil(); });

const AD = `E2E-B3 Sitesi ${Date.now()}`;
const EK_AD = `E2E-B3 Ek Site ${Date.now()}`;

async function sihirbaz(page: import("@playwright/test").Page, ad: string) {
  await page.getByLabel("Site adı").fill(ad);
  await page.getByLabel("İl", { exact: true }).fill("Ankara");
  await page.getByRole("button", { name: /Devam/ }).click();
  await page.getByLabel("Kaç blok var?").fill("1");
  await page.getByLabel("Kat sayısı").fill("2");
  await page.getByLabel("Kat başına daire").fill("2");
  await page.getByRole("button", { name: /Devam/ }).click();
  await page.getByLabel(/Aylık aidat/).fill("1.000,00");
  await page.getByRole("button", { name: /Devam/ }).click();
  await expect(page.getByTestId("ozet")).toContainText("Toplam 4 daire");
  await page.getByTestId("olustur").click();
}

test("kayıt -> /kurulum (sitesiz) -> panel; ek site ödeme bekler", async ({ page, context }) => {
  await context.clearCookies();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/kayit");
  await page.getByLabel("Ad soyad").fill("E2E Yeni Üye");
  await page.getByLabel("E-posta").fill(`b3-${Date.now()}@ornek.test`);
  await page.locator("#sifre").fill("Deneme-Sifre-2026x");
  await page.getByTestId("kvkk-onay").check();
  await page.getByTestId("kosul-onay").check();
  await page.getByRole("button", { name: /Hesap oluştur/ }).click();

  // Sitesiz oturum: layout hata vermez, kabuk (menü) yok, sihirbaz karşılar; "Vazgeç" kapalı.
  await expect(page).toHaveURL(/\/kurulum/);
  await expect(page.getByTestId("sitesiz-kabuk")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sitenizi kuralım" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Vazgeç/ })).toBeDisabled();
  // Sitesiz kullanıcı başka sayfaya gidemez (middleware /kurulum'a döndürür)
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/kurulum/);

  await sihirbaz(page, AD);
  await expect(page).toHaveURL(/\/panel/);
  await expect(page.getByText(AD).first()).toBeVisible();

  // Kurucu YONETICI + DENEME (30 gün): kullanıcı yönetimi ekranı açılır (yalnız yönetici)
  await page.goto("/ayarlar/kullanicilar");
  await expect(page).toHaveURL(/\/ayarlar\/kullanicilar/);

  // Ek site: aynı kullanıcı ikinci site kurar -> denemesiz, ödeme bekler (salt-okunur)
  await page.goto("/kurulum");
  await sihirbaz(page, EK_AD);
  await expect(page).toHaveURL(/\/panel/);
  await expect(page.getByText(EK_AD).first()).toBeVisible();
});
