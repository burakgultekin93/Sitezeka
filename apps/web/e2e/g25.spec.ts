import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/g25";

test.describe.configure({ mode: "serial" });

test("bakiye B-7: kalem kartları, döküm ve mahsup satırları", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/bakiye/B-7");
  await expect(page.getByText("En eski vade").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Dönem dökümü" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Mahsup satırları" }).getByText(/Ödeme \d\d\.\d\d\.\d{4}/).first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/bakiye-b7-kalem-masaustu.png`, fullPage: true });
  await page.getByRole("tab", { name: "Birleşik" }).click();
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/bakiye-b7-birlesik-masaustu.png`, fullPage: true });
  // Görünüm tercihi yenilemede korunur
  await page.reload();
  await expect(page.getByText("Toplam güncel borç")).toBeVisible();
  await page.getByRole("tab", { name: "Kalem bazlı" }).click();
});

test("bakiye B-7 mobil ekran görüntüleri", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/bakiye/B-7");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/bakiye-b7-kalem-mobil.png`, fullPage: true });
  await page.getByRole("tab", { name: "Birleşik" }).click();
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/bakiye-b7-birlesik-mobil.png`, fullPage: true });
  await page.getByRole("tab", { name: "Kalem bazlı" }).click();
});

test("ayarlar: önizleme değişir, kaydedince bakiye güncellenir, ayar geri alınır", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/bakiye/B-7");
  await page.getByRole("tab", { name: "Birleşik" }).click();
  const eskiToplam = (await page.getByText(/^[\d.]+,\d\d ₺$/).first().textContent())!;
  await page.getByRole("tab", { name: "Kalem bazlı" }).click();

  await page.goto("/ayarlar/tahsilat");
  const sonra = page.getByTestId("onizleme-sonra");
  await expect(sonra).toBeVisible();
  const ilk = await sonra.textContent();
  await expect(page.getByText("Kayıtlı ayarla aynı.")).toBeVisible();

  // Gecikme yöntemi TAM_AY: uyarı + önizleme değişir
  await page.getByLabel(/Tam ay/).check();
  await expect(page.getByRole("alert").getByText("Yalnızca yönetim planı veya kurul kararı dayanağı varsa kullanın.")).toBeVisible();
  await expect(page.getByText(/Madde numaralarını kaynağından kontrol edin/)).toBeVisible();
  await expect(sonra).not.toHaveText(ilk!);
  const yeni = (await sonra.textContent())!;
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/ayarlar-onizleme-masaustu.png`, fullPage: true });

  // Onay kutusu olmadan kaydedilemez
  const kaydetDugme = page.getByRole("button", { name: "Ayarı kaydet" });
  await expect(kaydetDugme).toBeDisabled();
  await page.getByLabel(/Bu ayar tüm dairelerin/).check();
  await kaydetDugme.click();
  await expect(page.getByRole("status")).toContainText("Ayar kaydedildi");

  await page.goto("/bakiye/B-7");
  await page.getByRole("tab", { name: "Birleşik" }).click();
  await expect(page.getByText(yeni, { exact: true }).first()).toBeVisible();
  expect(yeni).not.toBe(eskiToplam);
  await page.getByRole("tab", { name: "Kalem bazlı" }).click();

  // Varsayılana geri al
  await page.goto("/ayarlar/tahsilat");
  await page.getByLabel(/Gün bazlı/).check();
  await page.getByLabel(/Bu ayar tüm dairelerin/).check();
  await page.getByRole("button", { name: "Ayarı kaydet" }).click();
  await expect(page.getByRole("status")).toContainText("Ayar kaydedildi");
  await page.goto("/bakiye/B-7");
  await page.getByRole("tab", { name: "Birleşik" }).click();
  await expect(page.getByText(eskiToplam, { exact: true }).first()).toBeVisible();
  await page.getByRole("tab", { name: "Kalem bazlı" }).click();
});

test("ayarlar: kalem sırası önizlemesi ve mobil ekran", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ayarlar/tahsilat");
  const sonra = page.getByTestId("onizleme-sonra");
  await expect(sonra).toBeVisible();
  await page.getByLabel(/Kalem sırasına göre/).check();
  await page.getByRole("button", { name: "Yakıt kalemini yukarı taşı" }).click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(600);
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/ayarlar-onizleme-mobil.png`, fullPage: true });
  // kaydedilmedi: sayfadan çıkınca ayar değişmez
});
