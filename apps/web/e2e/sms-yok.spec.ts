import { expect, test } from "./yardimci/test";
import type { Page } from "@playwright/test";

// SMS-0: SMS_AKTIF kapalı (varsayılan). Kullanıcı geçici şifreyle eklenir, giriş bilgisi paylaşma kartından iletilir;
// kişi şifreyle girer ve /hesap/sifre'de şifresini değiştirmeye zorlanır. Sahte veri.
test.describe.configure({ mode: "serial" });
const SON = String(Math.floor(Math.random() * 90) + 10);
const TELEFON = `0555 000 07 ${SON}`;
const AD = `Sahte Smssiz Personel ${Math.floor(Math.random() * 9000 + 1000)}`;
const GECICI = "Gecici-Sms0-2026x";

async function demoYoneticiGirisi(page: Page) {
  await page.goto("/giris");
  await page.getByRole("button", { name: /Yönetici/ }).first().click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}

test("kullanıcı ekle: şifresiz reddedilir, şifreyle eklenir, paylaş kartı bir kez görünür", async ({ page }) => {
  await demoYoneticiGirisi(page);
  await page.goto("/ayarlar/kullanicilar");
  await page.getByTestId("kullanici-ekle").click();
  await expect(page.getByTestId("sms-yok-not")).toContainText("SMS henüz bağlı değil");
  await page.getByTestId("ku-ad").fill(AD);
  await page.getByTestId("ku-telefon").fill(TELEFON);
  await page.getByTestId("ku-kaydet").click();
  await expect(page.getByTestId("ku-hata")).toContainText("en az 8");
  await page.getByTestId("ku-gecici-sifre").fill("sadeceharfler");
  await page.getByTestId("ku-kaydet").click();
  await expect(page.getByTestId("ku-hata")).toContainText("rakam");
  await page.getByTestId("ku-giris-eposta").fill("gecersiz-eposta");
  await page.getByTestId("ku-gecici-sifre").fill(GECICI);
  await page.getByTestId("ku-kaydet").click();
  await expect(page.getByTestId("ku-hata")).toContainText("Giriş e-postası geçersiz");
  await page.getByTestId("ku-giris-eposta").fill("");
  await page.getByTestId("ku-kaydet").click();
  const kart = page.getByTestId("paylas-karti");
  await expect(kart).toBeVisible();
  await expect(page.getByTestId("davet-sonuc")).toHaveCount(0);
  await expect(page.getByTestId("paylas-metin")).toContainText(GECICI);
  await expect(page.getByTestId("paylas-metin")).toContainText(TELEFON);
  await expect(page.getByTestId("paylas-metin")).toContainText("/giris?yol=sifre");
  const wa = await page.getByTestId("paylas-whatsapp").getAttribute("href");
  expect(wa).toMatch(/^https:\/\/wa\.me\/\?text=/);
  expect(decodeURIComponent(wa!)).toContain(GECICI);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => undefined);
  await page.getByTestId("paylas-kopyala").click();
  await expect(page.getByTestId("paylas-kopyala")).toContainText("Kopyalandı");
  const pano = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
  if (pano !== null) expect(pano).toContain(GECICI);
  await page.getByTestId("paylas-kapat").click();
  await expect(page.getByTestId("paylas-karti")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(GECICI);
});

test("kişi /giris şifre sekmesinden girer, /hesap/sifre'de şifre değiştirmeye zorlanır", async ({ page }) => {
  await page.context().clearCookies();
  await page.goto("/giris?yol=sifre");
  await expect(page.getByTestId("eposta-giris-formu")).toBeVisible();
  await page.locator("#g-eposta").fill(TELEFON);
  await page.locator("#g-sifre").fill(GECICI);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/hesap\/sifre/);
  await expect(page.getByTestId("sifre-aciklama")).toContainText("geçici");
});
