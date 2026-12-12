import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/p0";

test("P0-3 Ctrl+K: B-7 yazınca daire sayfası açılır; sonuçlar gruplu, kişisel veri yok", async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto("/panel");
  await page.getByTestId("komut-ac").hover(); // hidrasyon bekler: Ctrl+K dinleyicisi bağlanmadan basılan tuş kaybolur
  await page.keyboard.press("Control+K");
  await expect(page.getByTestId("komut-girdi")).toBeFocused();
  await page.getByTestId("komut-girdi").fill("B-7");
  await expect(page.getByTestId("komut-grup-daire")).toContainText("Daire B-7");
  await expect(page.getByTestId("komut-grup-ai")).toContainText("AI'a sor: B-7");
  await ekranKaydet(page, { path: `${EKRAN}/komut-cubugu.png` });
  await expect(page.getByLabel("Aranıyor")).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/bakiye\/B-7/);
});

test("P0-3 komut çubuğu: 'tahsilat' -> Tahsilat sayfası; ok tuşları; AI'a sor soruyu taşır; telefon görünmez", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/panel");
  await page.getByTestId("komut-ac").click();
  await page.getByTestId("komut-girdi").fill("tahsilat");
  await expect(page.getByTestId("komut-grup-islem")).toContainText("Tahsilat gir");
  await expect(page.getByLabel("Aranıyor")).toBeHidden(); // yazıdan sonra sonuç yenilenene dek Enter bilerek yok sayılır (eski sonuca gitmesin); bekle
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/tahsilat$/);

  // Kişi araması: sonuç metninde telefon / TCKN deseni yok
  await page.keyboard.press("Control+K");
  await page.getByTestId("komut-girdi").fill("a");
  await expect(page.getByTestId("komut-grup-kisi")).toContainText(/Malik|Kiracı/);
  const metin = await page.getByTestId("komut-sonuclar").innerText();
  expect(metin).not.toMatch(/\b0?5\d{2}[ ]?\d{3}[ ]?\d{2}[ ]?\d{2}\b|\b\d{11}\b/);

  // Ok tuşları: ikinci sonuca inip Enter
  await page.getByTestId("komut-girdi").fill("rapor mizan");
  await expect(page.getByTestId("komut-grup-islem")).toContainText("Rapor: Mizan");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByTestId("komut-sonuc").nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowUp");
  await expect(page.getByLabel("Aranıyor")).toBeHidden(); // yazıdan sonra sonuç yenilenene dek Enter bilerek yok sayılır (eski sonuca gitmesin); bekle
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/raporlar\/mizan/);

  // AI'a sor
  await page.keyboard.press("Control+K");
  await page.getByTestId("komut-girdi").fill("bu ay kim borçlu");
  await expect(page.getByTestId("komut-grup-ai")).toContainText("AI'a sor: bu ay kim borçlu");
  await page.getByTestId("komut-grup-ai").getByTestId("komut-sonuc").click();
  await expect(page).toHaveURL(/\/asistan/);
  await expect(page.getByTestId("asistan-cevap")).toBeVisible({ timeout: 20000 });
  await expect(page.getByText("bu ay kim borçlu").first()).toBeVisible();
});
