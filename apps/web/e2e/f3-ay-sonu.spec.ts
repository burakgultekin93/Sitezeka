import { expect, test } from "@playwright/test";

// F-3 AI ay sonu paketi. Kasım 2026 demo verisi: 200 eşleşmeyen banka hareketi, 1 eksik fatura, 3 ödeme bildirimi, 1 taslak talimat.
// Paket üretimi para kaydı oluşturmaz; yalnız indirme DenetimIzi'ne yazılır.
test("F-3: panelden başla, kontrol listesi sayıları ve Çöz bağlantıları", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await page.getByTestId("ay-sonu-baslat").click();
  await expect(page).toHaveURL(/\/ay-sonu/);
  await expect(page.getByTestId("ay-sonu-donem")).toHaveValue("2026-11");
  const sayi = (anahtar: string) => page.locator(`[data-testid="kontrol-satir"][data-anahtar="${anahtar}"] [data-testid="kontrol-sayi"]`);
  await expect(page.getByTestId("kontrol-satir")).toHaveCount(5);
  await expect(sayi("bankaBekleyen")).toHaveText("200");
  await expect(sayi("eksikFatura")).toHaveText("1");
  await expect(sayi("bildirimBekleyen")).toHaveText("3");
  await expect(sayi("taslakTalimat")).toHaveText("1");
  await expect(page.getByTestId("kontrol-coz").first()).toBeVisible();
  await expect(page.locator('[data-anahtar="bildirimBekleyen"] [data-testid="kontrol-coz"]')).toHaveAttribute("href", "/tahsilat/bildirimler");
  await expect(page.getByTestId("kontrol-ozet")).toContainText("yine de");
});

test("F-3: önizleme, demo açıklaması, rakamlı düzenleme reddi, indirme onayı", async ({ page, context }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/ay-sonu?donem=2026-11");
  // Eksik varken devam engellenmez
  await page.getByTestId("adim-ileri").click();
  await expect(page.getByTestId("adim-onizleme")).toBeVisible();
  await expect(page.getByTestId("mizan-denge")).toContainText("toplam alacak");
  await page.getByRole("tab", { name: "Borçlu listesi" }).click();
  await expect(page.getByTestId("borclu-satir").first()).toContainText(/^[A-C]-\d+/); // daire kodlu, isimsiz
  await page.getByTestId("adim-ileri").click();

  // Adım 3: AI notu, demo şablonu, renkli yer tutucular
  await expect(page.getByTestId("ai-notu")).toContainText("yapay zekâ ile taslak hazırlanmıştır");
  await expect(page.getByTestId("demo-rozet")).toBeVisible();
  await expect(page.getByTestId("yer-tutucu").first()).toBeVisible();
  await expect(page.getByTestId("aciklama-metni")).toContainText(/₺|TL/);

  // Rakamlı düzenleme sunucuda reddedilir
  await page.getByTestId("aciklama-duzelt").click();
  const alan = page.getByTestId("aciklama-alan");
  const metin = await alan.inputValue();
  await alan.fill(`${metin}\n\nBu ay 12345 TL toplandı.`);
  await page.getByTestId("aciklama-kaydet").click();
  await expect(page.getByTestId("aciklama-hata")).toContainText("Rakam yazılamaz");
  await expect(page.getByTestId("aciklama-duzenle")).toBeVisible(); // düzenleme açık kalır, metin sessizce değiştirilmedi
  // Düzeltilmiş (rakamsız) metin kabul edilir
  await alan.fill(metin);
  await page.getByTestId("aciklama-kaydet").click();
  await expect(page.getByTestId("duzenlendi-rozet")).toBeVisible();

  // Adım 4: eksik uyarısı var ama indirme engellenmez; onay penceresi olmadan indirme yok
  await page.getByTestId("aciklama-onayla").click();
  await expect(page.getByTestId("indir-uyari")).toContainText("eksik");
  await page.getByTestId("paketi-indir").click();
  const pencere = page.getByTestId("indir-pencere");
  await expect(pencere).toContainText("taslak");
  await expect(page.getByTestId("indir-onayla")).toBeDisabled();
  await page.getByTestId("indir-okudum").check();
  // Paket route'u ilk istekte (next dev) soğuk derlenebilir: sekme önce boş açılır, içerik gelince blob'a yönlenir.
  // Bu yüzden sabit 20 sn yerine uzun zaman aşımıyla önce yeni sekmenin içeriğini, sonra ana sayfadaki "tamam" iletisini bekleriz.
  const [yeni] = await Promise.all([context.waitForEvent("page", { timeout: 30000 }), page.getByTestId("indir-onayla").click()]);
  await expect(yeni.locator("body")).toContainText("TASLAK", { timeout: 90000 });
  await expect(yeni.locator("body")).toContainText("yapay zekâ");
  await expect(page.getByTestId("indir-tamam")).toBeVisible({ timeout: 30000 });
});
