import { expect, test } from "./yardimci/test";

// GD-1: gider grup / alt grup ağacı + fatura türü = alt grup.
test("gider kaydı: ana grup -> alt grup, arama, kendi alt grubunu ekle, yeniden adlandır, pasifleştir (390px)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/giderler?sekme=kayit");
  const ana = page.getByTestId("ana-grup");
  const alt = page.getByTestId("alt-grup");
  await expect(ana.locator("option")).toContainText(["Personel", "Genel masraflar", "Enerji ve abonelik", "Bakım ve onarım", "Hizmet alımı", "Sigorta ve vergi", "Danışmanlık ve hukuk", "Malzeme", "Diğer"]);
  await ana.selectOption({ label: "Bakım ve onarım" });
  await expect(alt.locator("option")).toContainText(["Asansör bakımı", "Jeneratör", "Hidrofor/pompa", "Yangın sistemi", "Boya/badana", "Tesisat", "Çatı/cephe"]);
  // arama: yazınca ilgili ana + alt grup seçilir
  await page.getByTestId("grup-ara").fill("kıdem");
  await expect(ana.locator("option:checked")).toHaveText("Personel");
  await expect(alt.locator("option:checked")).toHaveText("Kıdem tazminatı");
  await page.getByTestId("grup-ara").fill("");

  // kendi alt grubunu ekle -> hemen seçili
  const ad = `E2E Alt ${Date.now()}`;
  await page.getByTestId("yeni-grup").click();
  await page.getByLabel("Grup adı").fill(ad);
  await page.getByTestId("grup-kaydet").click();
  await expect(page.getByTestId("grup-pencere")).not.toBeVisible();
  await expect(alt.locator("option:checked")).toHaveText(ad);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // gider bu alt gruba yazılır
  await page.getByLabel("Tutar (₺)").fill("321,00");
  await page.getByLabel("Belge no (isteğe bağlı)").fill(`GD1-${Date.now()}`);
  await page.locator("#g-acik").fill("GD1 deneme gideri");
  await page.getByTestId("gider-kaydet").click();
  await expect(page.getByTestId("gider-mesaj")).toContainText("Gider kaydedildi");

  // yeniden adlandır + pasifleştir; pasif alt grup listeden kalkar, eski kayıt görünür kalır
  await page.goto("/giderler?sekme=kayit");
  await page.getByTestId("ana-grup").selectOption({ label: "Bakım ve onarım" });
  await page.getByTestId("yeni-grup").click();
  const satir = page.getByTestId("grup-satir").filter({ hasText: ad });
  await expect(satir).toHaveCount(1);
  await satir.getByTestId("grup-adlandir").click();
  const yeniAd = `${ad} (yeni ad)`;
  await page.getByTestId("grup-ad-giris").fill(yeniAd);
  await page.getByTestId("grup-ad-kaydet").click();
  const yeniSatir = page.getByTestId("grup-satir").filter({ hasText: yeniAd });
  await expect(yeniSatir).toHaveCount(1);
  await yeniSatir.getByTestId("grup-durum").click();
  await expect(page.getByTestId("grup-satir").filter({ hasText: yeniAd })).toHaveAttribute("data-aktif", "0");
  await page.getByRole("button", { name: "Kapat" }).click();
  await expect(page.getByTestId("alt-grup").locator("option", { hasText: yeniAd })).toHaveCount(0);

  // ödenecekler: eski kayıt (pasif alt grup) görünür; ana grup süzgeci çalışır
  await page.goto("/giderler");
  await expect(page.getByTestId("odenecek-satir").filter({ hasText: yeniAd })).toHaveCount(1);
  const filtre = page.getByTestId("grup-filtre");
  await filtre.selectOption({ label: "Bakım ve onarım (tümü)" });
  await expect(page.getByTestId("odenecek-satir").filter({ hasText: yeniAd })).toHaveCount(1);
  await filtre.selectOption({ label: "Maaş" });
  await expect(page.getByTestId("odenecek-satir").filter({ hasText: yeniAd })).toHaveCount(0);
});

test("yeni ana grup ilk alt grubuyla açılır; aynı ad anlaşılır hata verir", async ({ page }) => {
  await page.goto("/giderler?sekme=kayit");
  const ad = `E2E Ana ${Date.now()}`;
  await page.getByTestId("yeni-grup").click();
  await page.getByLabel("Grup adı").fill(ad);
  await page.getByLabel("Nereye eklensin?").selectOption("__yeni");
  await page.getByLabel("İlk alt grup adı").fill(`${ad} alt`);
  await page.getByTestId("grup-kaydet").click();
  await expect(page.getByTestId("grup-pencere")).not.toBeVisible();
  await expect(page.getByTestId("ana-grup").locator("option:checked")).toHaveText(ad);
  await expect(page.getByTestId("alt-grup").locator("option:checked")).toHaveText(`${ad} alt`);
  await page.getByTestId("yeni-grup").click();
  await page.getByLabel("Grup adı").fill(ad);
  await page.getByLabel("Nereye eklensin?").selectOption("__yeni");
  await page.getByLabel("İlk alt grup adı").fill("Başka alt");
  await page.getByTestId("grup-kaydet").click();
  await expect(page.getByTestId("grup-hata")).toContainText("zaten var");
});

test("fatura: tür = gider alt grubu (iki seviyeli liste); eski elektrik OCR değeri Elektrik (ortak alan) alt grubuna eşlenir", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/faturalar");
  await page.getByTestId("ornek-elektrik-ortak-alan").click();
  const alan = page.getByTestId("alan-faturaTuru");
  await expect(alan).toBeVisible({ timeout: 15000 });
  await expect(alan.getByTestId("ana-grup").locator("option:checked")).toHaveText("Enerji ve abonelik");
  await expect(alan.getByTestId("alt-grup").locator("option:checked")).toHaveText("Elektrik (ortak alan)");
  await alan.getByTestId("ana-grup").selectOption({ label: "Bakım ve onarım" });
  await expect(alan.getByTestId("alt-grup").locator("option:checked")).toHaveText("Asansör bakımı");
  await expect(alan.getByTestId("alt-grup").locator("option", { hasText: "Jeneratör" })).toHaveCount(1);
});
