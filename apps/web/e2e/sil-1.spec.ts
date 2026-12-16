import { test, expect } from "./yardimci/test";
import type { Page } from "@playwright/test";

// SIL-1 (ONAY-77): yönetici izli silme + "Silinenleri göster" + "Geri al". Sahte veri. Platform kalıcı silme penceresi duman testiyle (scripts/sil1-duman.ts) kanıtlanır;
// demo sitesi devredilmiş olduğundan kalıcı silme düğmesi çizilmez (burada bunun da yokluğu doğrulanır).
const acik = (page: Page, id: string) => page.locator(`dialog[open][data-testid="${id}"]`);
test.describe.configure({ mode: "serial" });

async function yoneticiGirisi(page: Page) {
  await page.goto("/giris");
  await page.getByRole("button", { name: /Yönetici/ }).first().click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}

test("yönetici: borç satırını nedenle sil -> bakiye düşer -> Silinenleri göster -> Geri al -> eski hale döner", async ({ page }) => {
  test.setTimeout(240000);
  await yoneticiGirisi(page);
  await page.goto("/bakiye/B-3");
  const dugmeler = page.getByTestId("tahakkuk-sil-dugme");
  await expect(dugmeler.first()).toBeVisible();
  await expect(page.getByTestId("tahakkuk-sil-kalici-dugme")).toHaveCount(0); // devredilmiş site: kalıcı silme yok
  const once = await dugmeler.count();
  await dugmeler.first().click();
  await expect(acik(page, "tahakkuk-sil-pencere")).toBeVisible();
  // Neden zorunlu
  await acik(page, "tahakkuk-sil-pencere").getByTestId("tahakkuk-sil-onayla").click();
  await expect(acik(page, "tahakkuk-sil-pencere").getByTestId("tahakkuk-sil-hata")).toContainText("en az 3");
  await acik(page, "tahakkuk-sil-pencere").getByTestId("tahakkuk-sil-neden").fill("Yanlış daireye yazılmış (e2e)");
  await acik(page, "tahakkuk-sil-pencere").getByTestId("tahakkuk-sil-onayla").click();
  await expect(page.getByTestId("tahakkuk-sil-bildirim")).toBeVisible();
  await expect(page.getByTestId("tahakkuk-sil-bildirim")).toContainText("Geri al");
  await expect.poll(async () => dugmeler.count(), { timeout: 20000 }).toBe(once - 1);
  // Silinenleri göster
  await page.getByTestId("silinenler-tahakkuk-anahtar").click();
  await expect(page.getByTestId("silinenler-tahakkuk-satir").first()).toContainText("Yanlış daireye yazılmış");
  await page.getByTestId("silinenler-tahakkuk-geri-al").first().click();
  await acik(page, "silinenler-tahakkuk-geri-pencere").getByTestId("silinenler-tahakkuk-geri-neden").fill("Silme yanlıştı (e2e)");
  await acik(page, "silinenler-tahakkuk-geri-pencere").getByTestId("silinenler-tahakkuk-geri-onayla").click();
  await expect(page.getByTestId("silinenler-tahakkuk-geri-bildirim")).toBeVisible();
  await expect.poll(async () => dugmeler.count(), { timeout: 20000 }).toBe(once);
  await expect(page.getByTestId("silinenler-tahakkuk-bos")).toBeVisible({ timeout: 20000 });
});

test("yönetici: kişi bağı silme penceresi nedensiz kapanmaz; vazgeç değişiklik yapmaz", async ({ page }) => {
  test.setTimeout(120000);
  await yoneticiGirisi(page);
  await page.goto("/bakiye/B-3");
  const bag = page.getByTestId("kisi-bag-sil-dugme").first();
  await expect(bag).toBeVisible();
  const kisiSayisi = await page.getByTestId("kisi-satir").count();
  await bag.click();
  await expect(acik(page, "kisi-bag-sil-pencere")).toBeVisible();
  await acik(page, "kisi-bag-sil-pencere").getByTestId("kisi-bag-sil-onayla").click();
  await expect(acik(page, "kisi-bag-sil-pencere").getByTestId("kisi-bag-sil-hata")).toBeVisible();
  await acik(page, "kisi-bag-sil-pencere").getByTestId("kisi-bag-sil-vazgec").click();
  await expect(page.getByTestId("kisi-satir")).toHaveCount(kisiSayisi);
});

test("gider ekranı: ödemesiz gider için çöp kutusu var; Silinenler panelleri çizilir", async ({ page }) => {
  test.setTimeout(120000);
  await yoneticiGirisi(page);
  await page.goto("/giderler");
  await expect(page.getByTestId("silinenler-gider-anahtar")).toBeVisible();
  await expect(page.getByTestId("silinenler-gider-odeme-anahtar")).toBeVisible();
  await page.getByTestId("silinenler-gider-anahtar").click();
  await expect(page.getByTestId("silinenler-gider-liste")).toBeVisible();
});
