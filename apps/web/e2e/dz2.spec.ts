import type { Page } from "@playwright/test";
import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// DZ-2: tahsilat/gider listelerinde kart geçişleri (daire kodu -> daire kartı, kişi adı -> kişi kartı, tedarikçi -> cari ekstresi,
// "N daireye dağıtıldı" -> daire payları -> daire kartı) ve kişi/daire kartı Tahsilat sekmesinde ✏️ Düzenle + 🗑 Sil simgeleri. 1440 + 390.
test.describe.configure({ mode: "serial" });
const EKRAN = "../../demo-ekran/dz2";
const tasmaYok = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

async function giris(page: Page, ad: RegExp) {
  await page.goto("/giris");
  await page.getByRole("button", { name: ad }).first().click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}
async function dokunma(l: ReturnType<Page["getByTestId"]>) {
  const k = (await l.first().boundingBox())!;
  expect(k.height).toBeGreaterThanOrEqual(43.5);
}

test("tahsilat: daire kodu -> daire kartı; kişi adı -> kişi kartı; kişi kartı Tahsilat sekmesinde Düzenle + Sil", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await giris(page, /Yönetici/);
  await page.goto("/tahsilat");
  const satir = page.locator('[data-testid="makbuz-satir"][data-durum="AKTIF"]', { has: page.getByTestId("makbuz-kisi-baglanti") }).first();
  await expect(satir).toBeVisible({ timeout: 30000 });
  const daire = (await satir.getAttribute("data-daire"))!;
  await dokunma(satir.getByTestId("makbuz-daire-baglanti"));
  await dokunma(satir.getByTestId("makbuz-kisi-baglanti"));
  await dokunma(satir.getByTestId("makbuz-kisi-karti"));
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-liste-1440.png` });

  // daire kodu -> daire kartı
  await satir.getByTestId("makbuz-daire-baglanti").click();
  const dk = page.getByTestId("daire-karti");
  await expect(dk).toBeVisible({ timeout: 30000 });
  await expect(page).toHaveURL(/kartDaire=/);
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-daire-karti-1440.png` });
  await page.keyboard.press("Escape");
  await expect(dk).toBeHidden();

  // kişi adı -> kişi kartı
  await satir.getByTestId("makbuz-kisi-baglanti").click();
  const kk = page.getByTestId("kisi-karti");
  await expect(kk).toBeVisible({ timeout: 30000 });
  await expect(page).toHaveURL(/kisi=/);
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-kisi-karti-1440.png` });

  // kişi kartı Tahsilat sekmesi: makbuz satırlarında ✏️ ve 🗑
  await kk.getByRole("tab", { name: /Tahsilat/ }).click();
  const liste = kk.getByTestId("daire-makbuzlari");
  await expect(liste).toBeVisible({ timeout: 30000 });
  const ms = liste.getByTestId("daire-makbuz").first();
  await expect(ms.getByTestId("kart-makbuz-duzenle-dugme")).toBeVisible({ timeout: 30000 });
  await expect(ms.getByTestId("kart-makbuz-sil-dugme")).toBeVisible();
  await dokunma(ms.getByTestId("kart-makbuz-duzenle-dugme"));
  await dokunma(ms.getByTestId("kart-makbuz-sil-dugme"));
  await ekranKaydet(page, { path: `${EKRAN}/kisi-karti-tahsilat-sekmesi-1440.png` });
  await ms.getByTestId("kart-makbuz-duzenle-dugme").click();
  await expect(page.locator('dialog[open][data-testid="kart-makbuz-duzenle-pencere"]').getByTestId("tahsilat-duzenle-form")).toBeVisible();
  await page.keyboard.press("Escape");
  expect(daire.length).toBeGreaterThan(0);
});

test("daire kartı Tahsilat sekmesinde de Düzenle + Sil simgeleri var", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tahsilat");
  const satir = page.locator('[data-testid="makbuz-satir"][data-durum="AKTIF"]').first();
  await expect(satir).toBeVisible({ timeout: 30000 });
  const daire = (await satir.getAttribute("data-daire"))!;
  await page.goto(`/bakiye?daire=${encodeURIComponent(daire)}&ds=tahsilat`);
  const dk = page.getByTestId("daire-karti");
  await expect(dk).toBeVisible({ timeout: 30000 });
  const ms = dk.getByTestId("daire-makbuz").first();
  await expect(ms.getByTestId("kart-makbuz-duzenle-dugme")).toBeVisible({ timeout: 30000 });
  await expect(ms.getByTestId("kart-makbuz-sil-dugme")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/daire-karti-tahsilat-sekmesi-1440.png` });
});

test("giderler: tedarikçi adı -> cari ekstresi; 'N daireye dağıtıldı' -> daire payları -> daire kartı", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/giderler?sekme=liste");
  const ted = page.getByTestId("tedarikci-ekstre-baglanti").first();
  await expect(ted).toBeVisible({ timeout: 30000 });
  await dokunma(ted);
  await page.getByPlaceholder(/ara/i).first().fill("FTR-2026-0001");
  await expect(page.getByTestId("gider-satir")).toHaveCount(1, { timeout: 30000 });
  const dag = page.locator('[data-testid="gider-satir"]', { has: page.getByTestId("dagitim-baglanti") }).first().getByTestId("dagitim-baglanti");
  await expect(dag).toBeVisible();
  await expect(dag).toContainText(/\d+ daireye dağıtıldı/);
  await dokunma(dag);
  await ekranKaydet(page, { path: `${EKRAN}/gider-liste-1440.png`, fullPage: true });

  await dag.click();
  const pen = page.locator('dialog[open][data-testid="dagitim-pencere"]');
  await expect(pen).toBeVisible();
  await expect(pen.getByTestId("dagitim-satir").first()).toBeVisible({ timeout: 30000 });
  await ekranKaydet(page, { path: `${EKRAN}/gider-dagitim-listesi-1440.png` });
  const kod = (await pen.getByTestId("dagitim-satir").first().getAttribute("data-daire"))!;
  await pen.getByTestId("dagitim-daire-baglanti").first().click();
  await expect(page.getByTestId("daire-karti")).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId("daire-karti")).toContainText(kod);
  await page.keyboard.press("Escape");

  // tedarikçi -> cari ekstresi
  const href = await ted.getAttribute("href");
  await ted.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`), { timeout: 30000 });
  await ekranKaydet(page, { path: `${EKRAN}/tedarikci-ekstre-1440.png` });

  // Ödenecekler sekmesi de aynı bağlantıları taşır
  await page.goto("/giderler");
  await expect(page.getByTestId("odenecek-satir").first()).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId("odenecek-satir").first().getByTestId("tedarikci-ekstre-baglanti")).toBeVisible();
});

test("mobil 390: tahsilat ve giderler listelerinde taşma yok, bağlantılar >=44px", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tahsilat");
  const mb = page.getByTestId("makbuz-daire-baglanti-mobil").first();
  await expect(mb).toBeVisible({ timeout: 30000 });
  await dokunma(mb);
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-liste-390.png` });
  await mb.click();
  await expect(page.getByTestId("daire-karti")).toBeVisible({ timeout: 30000 });
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-daire-karti-390.png` });
  await page.goto("/giderler?sekme=liste");
  await expect(page.getByTestId("tedarikci-ekstre-baglanti").first()).toBeVisible({ timeout: 30000 });
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/gider-liste-390.png` });
});
