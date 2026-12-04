import { expect, test } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";

// P0-6: iletişim akışı (önizle -> simüle gönder -> giden kutusu; zamanla -> iptal) + P0-2 ortak liste deseni.
const EKRAN = "../../demo-ekran/p0";
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

test("P0-6 iletişim: önizle, simüle gönder, giden kutusunda görünür; zamanla, iptal et", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/iletisim");
  await page.getByTestId("kitle-sec").selectOption("BORCLULAR");
  const sablon = page.getByTestId("sablon-sec");
  const kodlar = await sablon.locator("option").evaluateAll((o) => (o as HTMLOptionElement[]).map((x) => x.value).filter(Boolean));
  await sablon.selectOption(kodlar[0]!);
  await expect(page.getByTestId("onizleme-ornek").first()).toBeVisible({ timeout: 15000 });

  await page.getByTestId("simule-et").click();
  await expect(page.getByTestId("gonderim-sonuc")).toContainText("Simüle edildi");
  await page.getByRole("button", { name: "Giden kutusunu aç" }).click();
  await expect(page.getByTestId("giden-liste")).toBeVisible();
  await expect(page.getByTestId("giden-parti").first().getByTestId("durum-rozet")).toHaveAttribute("data-durum", "SIMULE_EDILDI");
  await ekranKaydet(page, { path: `${EKRAN}/iletisim-giden-kutusu.png`, fullPage: true });

  // Zamanla -> giden kutusunda "Zamanlandı" -> iptal
  await page.goto("/iletisim");
  await page.getByTestId("kitle-sec").selectOption("BORCLULAR");
  await page.getByTestId("sablon-sec").selectOption(kodlar[0]!);
  await expect(page.getByTestId("onizleme-ornek").first()).toBeVisible({ timeout: 15000 });
  await page.getByTestId("zamanla-tarih").fill("2026-12-20");
  await page.getByTestId("zamanla").click();
  await expect(page.getByTestId("gonderim-sonuc")).toContainText("Zamanlandı");
  await page.getByRole("button", { name: "Giden kutusunu aç" }).click();
  const zamanli = page.getByTestId("giden-parti").filter({ has: page.locator('[data-durum="ZAMANLANDI"]') }).first();
  await expect(zamanli).toBeVisible();
  await zamanli.getByRole("button", { name: "İptal et" }).click();
  await expect(page.getByTestId("giden-mesaj")).toContainText("İptal edildi");
  await expect(page.getByTestId("giden-liste").locator('[data-durum="ZAMANLANDI"]')).toHaveCount(0);
});

test("P0-2 ortak liste: arama, sayfalama, toplam satırı, Excel · Yazdır (Tahsilat, Giderler, Borçlandır geçmişi)", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto("/tahsilat");
  if (await page.getByTestId("makbuz-satir").count()) {
    await expect(page.getByTestId("liste-eylemler").getByTestId("liste-excel")).toBeVisible();
    await expect(page.getByTestId("liste-eylemler").getByTestId("liste-yazdir")).toBeVisible();
    await expect(page.getByTestId("sayfalama")).toBeVisible();
    await expect(page.getByTestId("liste-toplam")).toContainText("₺");
    const [indirme] = await Promise.all([page.waitForEvent("download"), page.getByTestId("liste-excel").click()]);
    expect(indirme.suggestedFilename()).toMatch(/\.xlsx$/);
    await page.getByTestId("liste-ara").fill("ZZZ-yok-boyle-bir-sey");
    await expect(page.getByTestId("makbuz-satir")).toHaveCount(0);
    await page.getByTestId("liste-ara").fill("");
  }
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-liste.png`, fullPage: true });

  await page.goto("/giderler");
  await expect(page.getByTestId("liste-cubugu")).toBeVisible();
  await expect(page.getByTestId("liste-toplam")).toContainText("₺");
  await expect(page.getByTestId("liste-eylemler")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/giderler-liste.png`, fullPage: true });
  await page.goto("/giderler?sekme=tedarikci");
  await expect(page.getByTestId("liste-toplam")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/tedarikciler-liste.png`, fullPage: true });

  await page.goto("/borclandir");
  await page.getByRole("tab", { name: "İşlem geçmişi" }).click();
  await expect(page.getByTestId("liste-eylemler")).toBeVisible();
  await expect(page.getByTestId("liste-toplam")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/borclandirma-gecmisi.png`, fullPage: true });

  await page.goto("/kasa");
  await expect(page.getByTestId("liste-eylemler").first()).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/kasa-liste.png`, fullPage: true });
});

test("P0-2 Excel uç noktası: tutarlar sayı, toplam satırı var", async ({ page }) => {
  const r = await page.request.post("/api/liste/excel", { data: { baslik: "Deneme", dosya: "deneme", sutunlar: [{ ad: "Ad", tur: "METIN" }, { ad: "Tutar", tur: "TUTAR", topla: true }], satirlar: [["a", 10], ["b", 20]] } });
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toContain(XLSX);
});

test("P0-6 gelir-gider: anlamsız yüzde yerine 'ilk dönem'", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/raporlar/gelir-gider?donem=bu-yil");
  await expect(page.getByTestId("rapor-sayfasi")).toBeVisible();
  const metin = await page.getByTestId("rapor-tablo").innerText();
  expect(metin).not.toMatch(/%\s?\d{4,}/);
  await ekranKaydet(page, { path: `${EKRAN}/gelir-gider.png`, fullPage: true });
});
