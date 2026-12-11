import { expect, test } from "./yardimci/test";

// P1-7 Hukuk tamamlayıcıları. Demo verisi: icra dosyaları B-3, B-14, A-8.
test("P1-7 bilgi bankası: arama 'gecikme' -> madde, hukuk notu ve danışın kutusu", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/hukuk");
  await page.getByTestId("hukuk-kart-bilgi").click();
  await expect(page).toHaveURL(/\/hukuk\/bilgi-bankasi$/);
  await expect(page.getByTestId("bilgi-taslak")).toContainText("genel bilgilendirme amaçlıdır");
  await page.getByTestId("bilgi-ara").fill("gecikme");
  await page.getByTestId("bilgi-ara-dugme").click();
  await expect(page.getByTestId("bilgi-kart").first()).toBeVisible();
  await expect(page.locator('[data-testid="bilgi-kart"][data-slug="gecikme-tazminati"]')).toBeVisible();
  await expect(page.getByTestId("bilgi-durum").first()).toHaveText("Kaynağı kontrol edin");
  await page.locator('[data-testid="bilgi-kart"][data-slug="gecikme-tazminati"]').getByTestId("bilgi-madde-baglanti").click();
  await expect(page).toHaveURL(/\/hukuk\/bilgi-bankasi\/gecikme-tazminati$/);
  await expect(page.getByTestId("bilgi-taslak")).toBeVisible();
  await expect(page.getByTestId("madde-metin")).toContainText("%5");
  await expect(page.getByTestId("danisma-kutusu")).toBeVisible();
  await expect(page.getByTestId("danisma-kutusu")).toHaveAttribute("data-seviye", /DANIS|AVUKAT_ZORUNLU/);
  await expect(page.getByTestId("bilgi-durum")).toHaveAttribute("data-durum", "DOGRULANMADI");
});

test("P1-7 icra dosyaları: 3 dosya, avukat filtresi, kalan borç", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/hukuk/icra-dosyalari");
  await expect(page.getByTestId("icra-satir")).toHaveCount(3);
  for (const d of ["B-3", "B-14", "A-8"]) await expect(page.locator(`[data-testid="icra-satir"][data-daire="${d}"]`)).toBeVisible();
  await expect(page.getByTestId("icra-kalan-toplam")).toContainText("₺");
  const avukatSecenekleri = await page.getByTestId("icra-avukat-filtre").locator("option").allTextContents();
  const gercek = avukatSecenekleri.filter((a) => !["Tümü", "Atanmadı"].includes(a));
  expect(gercek.length).toBeGreaterThan(0);
  // Seed'de dosyası olmayan avukat da var; dosyası olan (ilk satırdaki) avukatı seç.
  const ilkSatir = (await page.getByTestId("icra-satir").first().textContent()) ?? "";
  const secilen = gercek.find((a) => ilkSatir.includes(a)) ?? gercek[0]!;
  await page.getByTestId("icra-avukat-filtre").selectOption({ label: secilen });
  await page.getByTestId("icra-filtrele").click();
  await expect(page).toHaveURL(/avukat=/);
  await expect(page.getByTestId("icra-satir").first()).toBeVisible(); // count() beklemez; gezinme tamamlanınca say
  const n = await page.getByTestId("icra-satir").count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThanOrEqual(3);
  await expect(page.getByTestId("icra-satir").first()).toContainText(secilen);
  await page.getByRole("link", { name: "Temizle" }).click();
  await expect(page.getByTestId("icra-satir")).toHaveCount(3);
});

test("P1-7 adres etiketi: 3 daire seçilir, yazdır önizlemesi açılır", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/hukuk/adres-etiketi");
  for (const d of ["A-1", "A-2", "B-3"]) await page.getByTestId(`etiket-daire-${d}`).check();
  await expect(page.getByTestId("etiket-secili-adet")).toHaveText("3");
  await page.getByTestId("etiket-onizle").click();
  await expect(page.getByTestId("etiket-onizleme")).toBeVisible();
  await expect(page.getByTestId("etiket-adet")).toHaveText("3");
  await expect(page.getByTestId("etiket-sayfa")).toHaveCount(1);
  await expect(page.getByTestId("etiket")).toHaveCount(3);
  await expect(page.getByTestId("etiket-onizleme")).not.toContainText(/TR\d{24}|\b\d{11}\b|₺/); // telefon/TCKN/borç basılmaz
  await expect(page.getByTestId("etiket-yazdir")).toBeEnabled();
});

test("P1-7 daireler listesinden toplu seçim etiket ekranına gider", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/daireler");
  const kutular = page.getByTestId("daire-sec");
  await kutular.nth(0).check();
  await kutular.nth(1).check();
  await page.getByTestId("islemler").click();
  await page.getByTestId("toplu-etiket").click();
  await expect(page).toHaveURL(/\/hukuk\/adres-etiketi\?daireler=/);
  await expect(page.getByTestId("etiket-onizleme")).toBeVisible();
});
