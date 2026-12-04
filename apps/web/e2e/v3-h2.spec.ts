import { expect, test } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/v3-kvkk";

test("V3-H2 giriş: aydınlatma bağlantısı metni açar", async ({ page }) => {
  await page.goto("/giris");
  await ekranKaydet(page, { path: `${EKRAN}/giris.png` });
  await page.getByTestId("giris-aydinlatma").click();
  await expect(page.getByTestId("kvkk-taslak")).toContainText("TASLAK — AVUKAT ONAYI BEKLİYOR");
  await expect(page.getByRole("heading", { name: /Aydınlatma Metni/i }).first()).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/aydinlatma.png`, fullPage: true });
  await page.getByTestId("yardim-ac").click();
  await expect(page.getByTestId("yardim-paneli")).toBeVisible();
});

test("V3-H2 sakin portalı: aydınlatma bağlantısı var, rıza kutusu işaretsiz", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/sakin/B-7");
  await expect(page.getByTestId("sakin-aydinlatma")).toBeVisible();
  await expect(page.getByTestId("sakin-altbilgi").getByRole("link", { name: "Aydınlatma metni" })).toBeVisible();
  await expect(page.getByTestId("riza-r1")).not.toBeChecked();
  await page.getByTestId("gizlilik-karti").scrollIntoViewIfNeeded();
  await ekranKaydet(page, { path: `${EKRAN}/sakin-gizlilik.png`, fullPage: true });
  await page.getByTestId("sakin-aydinlatma").click();
  await expect(page.getByTestId("kvkk-taslak")).toBeVisible();
});

test("V3-H2 Ayarlar > KVKK: metin listesi ve TASLAK başlığı", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/ayarlar/kvkk");
  await expect(page.getByTestId("kvkk-liste").getByRole("link")).toHaveCount(7);
  await expect(page.getByTestId("kvkk-taslak")).toContainText("TASLAK — AVUKAT ONAYI BEKLİYOR");
  await page.getByTestId("kvkk-liste").getByRole("link", { name: /başvuru bilgilendirmesi/i }).click();
  await expect(page.getByTestId("kvkk-metin").getByText("KVKK Başvurusu").first()).toBeVisible();
  await expect(page.getByTestId("kvkk-yazdir")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/ayarlar-kvkk.png` });
  await page.getByTestId("yardim-ac").click();
  await expect(page.getByTestId("yardim-paneli").getByRole("heading", { name: "KVKK", exact: true })).toBeVisible();
});
