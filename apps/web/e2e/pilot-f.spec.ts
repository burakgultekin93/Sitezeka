import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";
import { e2eSiteleriniSil } from "./yardimci/site-sil";

// PIL-F: kasa açılış bakiyesi formu, elle giriş ipuçları (pilot'ta "sahte" yok), arsa payı "eşit" uyarısı.
const EKRAN = "../../demo-ekran/pilot";
const PILOT = process.env.DEMO_MODE === "false";
const HESAP = `Açılış Deneme ${Date.now() % 100000}`;

test.afterAll(async () => { await e2eSiteleriniSil(); });

test("PIL-F kasa: açılış bakiyesi (sıfır/ileri tarih reddi, kayıt, bilgi, form gizlenir)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/kasa");
  await page.getByTestId("hesap-ac").click();
  await page.getByLabel("Hesap adı").fill(HESAP);
  await page.getByTestId("hesap-onayla").click();
  await expect(page.getByTestId("kasa-mesaj")).toContainText("hesabı eklendi");

  const karti = page.getByTestId("acilis-karti");
  await expect(karti).toBeVisible();
  await karti.getByLabel("Hesap").selectOption({ label: HESAP });

  await karti.getByLabel("Açılış tutarı (₺)").fill("0");
  await page.getByTestId("acilis-kaydet").click();
  await expect(karti.getByTestId("pencere-hata")).toContainText("Sıfırdan büyük");

  await karti.getByLabel("Açılış tutarı (₺)").fill("12.500,00");
  await karti.getByLabel("Açılış tarihi").fill("01.01.2099");
  await page.getByTestId("acilis-kaydet").click();
  await expect(karti.getByTestId("pencere-hata")).toContainText(/İleri tarihli|ileri/i);

  await karti.getByLabel("Açılış tarihi").fill("01.11.2026");
  await ekranKaydet(page, { path: `${EKRAN}/kasa-acilis-form-1440.png`, fullPage: true });
  await page.getByTestId("acilis-kaydet").click();
  await expect(page.getByTestId("kasa-mesaj")).toContainText("Açılış bakiyesi kaydedildi: 12.500,00 ₺");
  await expect(karti.locator(`[data-testid="acilis-bilgi"][data-kasa="${HESAP}"]`)).toContainText("Açılış: 12.500,00 ₺ (01.11.2026)");
  // bu hesap artık listede yok (form yalnız açılışı girilmemiş hesapları seçtirir)
  await expect(karti.getByLabel("Hesap").locator("option", { hasText: HESAP })).toHaveCount(0);
  await expect(page.locator(`[data-testid="kasa-kart"][data-ad="${HESAP}"]`)).toHaveAttribute("data-bakiye", "1250000");
});

test("PIL-F elle giriş: arsa payı ipucu; pilotta 'sahte' kelimesi yok", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/aktarim");
  const elle = page.getByTestId("elle-giris");
  await expect(elle).toBeVisible();
  await elle.getByRole("tab", { name: "Daire ve kişi" }).click().catch(() => {});
  const ipuclari = await elle.locator("input").evaluateAll((e) => e.map((x) => (x as HTMLInputElement).placeholder));
  const etiketler = await elle.locator("label").allInnerTexts();
  if (PILOT) {
    expect(ipuclari).toContain("Ad Soyad");
    expect(ipuclari).toContain("05xx xxx xx xx");
    expect(ipuclari).toContain("ör. 450/12000");
    expect((ipuclari.join(" ") + etiketler.join(" ")).toLowerCase()).not.toContain("sahte");
  } else {
    // demo sitede daire girişi kapalı; demo ipuçları kalır
    await expect(elle).toContainText("Demo sitesinde daire ve devir girişi kapalı");
  }
});

test("PIL-F kurulum: arsa payı 'eşit' seçiliyken uyarı, 'sonra'da yok", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/kurulum");
  await page.getByLabel("Site adı").fill(`E2E-Arsa Uyarı ${Date.now()}`);
  await page.getByLabel("İl", { exact: true }).fill("Ankara");
  await page.getByLabel("İlçe").fill("Çankaya");
  await page.getByRole("button", { name: /Devam/ }).click();
  await page.getByLabel("Kaç blok var?").fill("1");
  await page.getByLabel("Kat sayısı").fill("1");
  await page.getByLabel("Kat başına daire").fill("2");
  await page.getByRole("button", { name: /Devam/ }).click();
  const uyari = page.getByTestId("arsa-esit-uyari");
  await page.getByRole("radio", { name: /Eşit dağıt/ }).check();
  await expect(uyari).toContainText("Arsa payları eşit (1/N) atanacak; gerçek payları girecekseniz 'sonra' seçin.");
  await ekranKaydet(page, { path: `${EKRAN}/kurulum-arsa-uyari-1440.png` });
  await page.getByRole("radio", { name: /Sonra gireceğim/ }).check();
  await expect(uyari).toHaveCount(0);
});
