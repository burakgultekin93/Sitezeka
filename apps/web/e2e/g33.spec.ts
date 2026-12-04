import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/g33";

test("sakin portalı: B-7 borcu, ödeme bildirimi bakiyeyi değiştirmez, başka daire görünmez", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sakin");
  await expect(page.getByRole("heading", { name: "Dairenizi seçin" })).toBeVisible();
  await expect(page.getByText("gerçek girişte telefonunuza tek kullanımlık kod gelir")).toBeVisible();
  await expect(page.getByText("DEMO · sahte veri")).toBeVisible();
  await page.getByRole("link", { name: "B Blok" }).click();
  await ekranKaydet(page, { path: `${EKRAN}/mobil-giris.png` });
  await page.getByRole("link", { name: "B-7", exact: true }).click();

  await expect(page.getByTestId("guncel-borc")).toContainText("4.589,78 ₺");
  await expect(page.getByRole("link", { name: /Yönetici|Daireler|Bakiye/ })).toHaveCount(0);
  await ekranKaydet(page, { path: `${EKRAN}/mobil-ozet.png` });

  await page.getByText("Nasıl öderim?").click();
  await expect(page.getByText("daire kodunuzu yazın")).toBeVisible();

  await page.getByRole("button", { name: "Ödedim, bildir" }).click();
  await page.getByLabel(/Ödediğiniz tutar/).fill("1.000,00");
  await page.getByRole("button", { name: "Bildirimi gönder" }).click();
  await expect(page.getByTestId("bildirim-mesaj")).toContainText("Bildiriminiz yöneticiye iletildi; onaylanınca bakiyenize yansır.");
  await page.reload();
  await expect(page.getByTestId("guncel-borc")).toContainText("4.589,78 ₺");

  const govde = await page.locator("body").innerText();
  expect(govde).not.toMatch(/\bB-3\b/);
  expect(govde).not.toMatch(/\b[A-C]-(?!7\b)\d{1,3}\b/);

  await page.getByTestId("nereye-gitti").locator("summary").click();
  await page.getByTestId("site-ozeti").locator("summary").click();
  await page.getByTestId("nereye-gitti").scrollIntoViewIfNeeded();
  await expect(page.getByTestId("nereye-gitti")).toContainText("arsa payı");
  await ekranKaydet(page.getByTestId("nereye-gitti"), { path: `${EKRAN}/mobil-nereye-gitti.png` });
  await ekranKaydet(page.getByTestId("site-ozeti"), { path: `${EKRAN}/mobil-site-ozeti.png` });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/masaustu.png`, fullPage: true });
});

test("yönetici: daireler tablosunda 'Sakin gözüyle' ve panelde bildirim kartı", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler");
  await expect(page.getByRole("link", { name: /B-7 dairesini sakin gözüyle/ })).toHaveAttribute("target", "_blank");
  await page.goto("/panel");
  await expect(page.getByTestId("odeme-bildirimleri")).toContainText("Onay bekleyen ödeme bildirimi");
});
