import { expect, test } from "./yardimci/test";
import type { Page } from "@playwright/test";

// SG-1: şifreyle giriş. Yönetici personeli geçici şifreyle ekler -> personel telefon+şifreyle girer -> /hesap/sifre'ye zorlanır
// (yönetici ekranları açılmaz) -> şifresini değiştirir -> e-posta + yeni şifreyle normal girer. Sahte veri; her koşuda farklı kimlik.
test.describe.configure({ mode: "serial" });
const SON = String(Math.floor(Math.random() * 90) + 10);
const TELEFON = `0555 000 08 ${SON}`;
const AD = `Sahte Sifre Personel ${Math.floor(Math.random() * 9000 + 1000)}`;
const EPOSTA = `sifre-${Date.now()}@ornek.test`;
const GECICI = "Gecici-Sifre-8x";
const YENI = "Yeni-Sifrem-2026";

async function demoYoneticiGirisi(page: Page) {
  await page.goto("/giris");
  await page.getByRole("button", { name: /Yönetici/ }).first().click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}
async function sifreIleGiris(page: Page, kimlik: string, sifre: string) {
  await page.goto("/giris");
  await page.getByTestId("sekme-eposta").click();
  await page.locator("#g-eposta").fill(kimlik);
  await page.locator("#g-sifre").fill(sifre);
  await page.getByRole("button", { name: "Giriş yap" }).click();
}

test("yönetici personeli giriş e-postası + geçici şifreyle ekler", async ({ page }) => {
  await demoYoneticiGirisi(page);
  await page.goto("/ayarlar/kullanicilar");
  await page.getByTestId("kullanici-ekle").click();
  await page.getByTestId("ku-ad").fill(AD);
  await page.getByTestId("ku-telefon").fill(TELEFON);
  await page.getByTestId("ku-giris-eposta").fill(EPOSTA);
  // kısa geçici şifre reddedilir
  await page.getByTestId("ku-gecici-sifre").fill("kisa1");
  await page.getByTestId("ku-kaydet").click();
  await expect(page.getByTestId("ku-hata")).toContainText("en az 8");
  await page.getByTestId("ku-gecici-sifre").fill(GECICI);
  await page.getByTestId("ku-kaydet").click();
  await expect(page.getByTestId("davet-sonuc")).toBeVisible();
  await page.getByRole("button", { name: "Tamam" }).click();
  const satir = page.locator(`[data-testid="kullanici-satir"][data-ad="${AD}"]`);
  await satir.click();
  await expect(page.getByTestId("sifre-durum")).toContainText("ilk girişte değiştirecek");
  await expect(page.getByTestId("sifre-durum")).not.toContainText(GECICI);
});

test("geçici şifreyle girer: yönetici ekranları yerine /hesap/sifre; değiştirince normal giriş", async ({ page }) => {
  await page.context().clearCookies();
  // yanlış şifre: genel mesaj
  await sifreIleGiris(page, TELEFON, "yanlis-sifre-1");
  await expect(page.getByTestId("eposta-giris-hata")).toContainText("E-posta veya şifre hatalı");
  // doğru geçici şifre, telefonla
  await sifreIleGiris(page, TELEFON, GECICI);
  await page.waitForURL(/\/hesap\/sifre/);
  await expect(page.getByTestId("sifre-aciklama")).toContainText("geçici");
  // yönetici ekranı açılmaz: geri yönlendirir
  await page.goto("/panel");
  await page.waitForURL(/\/hesap\/sifre/);
  // doğrulamalar
  await page.getByTestId("sf-mevcut").fill(GECICI);
  await page.getByTestId("sf-yeni").fill("kisa1");
  await page.getByTestId("sf-tekrar").fill("kisa1");
  await page.getByTestId("sifre-kaydet").click();
  await expect(page.getByTestId("sifre-hata")).toContainText("en az 8");
  await page.getByTestId("sf-yeni").fill(YENI);
  await page.getByTestId("sf-tekrar").fill(YENI + "x");
  await page.getByTestId("sifre-kaydet").click();
  await expect(page.getByTestId("sifre-hata")).toContainText("aynı değil");
  await page.getByTestId("sf-mevcut").fill("yanlis-sifre-1");
  await page.getByTestId("sf-tekrar").fill(YENI);
  await page.getByTestId("sifre-kaydet").click();
  await expect(page.getByTestId("sifre-hata")).toContainText("Mevcut şifre hatalı");
  await page.getByTestId("sf-mevcut").fill(GECICI);
  await page.getByTestId("sifre-kaydet").click();
  await page.waitForURL(/\/panel/);
  await page.goto("/ayarlar/kullanicilar");
  expect(new URL(page.url()).pathname).not.toBe("/hesap/sifre");
});

test("değişiklikten sonra e-posta + yeni şifreyle girer; eski şifre geçmez", async ({ page }) => {
  await page.context().clearCookies();
  await sifreIleGiris(page, EPOSTA, GECICI);
  await expect(page.getByTestId("eposta-giris-hata")).toContainText("E-posta veya şifre hatalı");
  await sifreIleGiris(page, EPOSTA.toUpperCase(), YENI);
  await page.waitForURL(/\/panel/);
  expect(new URL(page.url()).pathname).not.toBe("/hesap/sifre");
  // menüden şifre sayfasına gidilebilir (zorunlu değil)
  await page.goto("/hesap/sifre");
  await expect(page.getByTestId("sifre-aciklama")).toContainText("Mevcut şifrenizi");
});
