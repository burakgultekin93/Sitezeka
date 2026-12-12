import { expect, test } from "./yardimci/test";

const SS = "../../docs/qa/yonetim-plani";
const sahtePdf = { name: "sahte-yonetim-plani.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% sahte test dosyası, kişisel veri yok\n%%EOF\n") };
const tasma = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("yönetim planı: yükle, alanları işaretle, kaydet, öneriler; Uygula ve Yoksay kalıcı (390px taşma yok)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  // demo sitede örnek plan sürümü hazır: panel hatırlatma kartı çıkmaz; sayfa menüden bulunur
  await page.goto("/panel");
  await expect(page.getByTestId("plan-yukle-karti")).toHaveCount(0);
  await page.goto("/ayarlar/yonetim-plani");
  await expect(page.getByTestId("gelistirme-rozeti")).toContainText("Geliştirme aşamasında");
  // hazır sürüm henüz kontrol edilmemiş: "Şimdi kontrol et" -> kartlar
  await page.getByTestId("kontrol-et").click();
  await expect(page.getByTestId("oneri-ozet")).toBeVisible();

  // 1) yükleme: yanlış tür anlaşılır hata, doğru dosya kabul
  await page.getByTestId("plan-dosya").setInputFiles({ name: "plan.txt", mimeType: "text/plain", buffer: Buffer.from("merhaba") });
  await expect(page.getByTestId("yukleme-hata")).toContainText("PDF, Word");
  await page.getByTestId("plan-dosya").setInputFiles({ name: "buyuk.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(8 * 1024 * 1024 + 10, 1) });
  await expect(page.getByTestId("yukleme-hata")).toContainText("çok büyük");
  await page.getByTestId("plan-dosya").setInputFiles(sahtePdf);
  await expect(page.getByTestId("plan-belge")).toContainText("Yönetim planı");

  // 2) alanlar: gecikme %10 (değer), çağrı süresi "Planda yok", toplantı ayı "Emin değilim"
  const alan = (k: string) => page.locator(`[data-testid="alan"][data-alan="${k}"]`);
  await expect(page.getByTestId("form-yardim")).toContainText("Planda yok");
  await alan("gecikmeOrani").getByLabel("Aylık oran").fill("10");
  await alan("gecikmeYontemi").getByLabel("Hesap yöntemi").selectOption("TAM_AY");
  await alan("cagriSuresiGun").getByTestId("isaret-yok").click();
  await expect(alan("cagriSuresiGun")).toHaveAttribute("data-mod", "yok");
  // HATA-YP1: ay seçimi dize ("12") gider; sunucu kabul etmeli
  await alan("olaganToplantiAyi").getByLabel("Hangi ay").selectOption("12");
  await alan("olaganToplantiAyi").getByLabel("Kaç yılda bir").fill("2");
  await page.screenshot({ path: `${SS}/masaustu-form.png`, fullPage: true });

  // 3) kaydet -> kartlar
  await page.getByTestId("plan-kaydet").click();
  await expect(page.getByTestId("plan-mesaj")).toContainText("Sürüm 2 kaydedildi");
  const kartlar = page.getByTestId("oneri-karti");
  await expect.poll(() => kartlar.count()).toBeGreaterThanOrEqual(2);
  await expect(page.locator('[data-testid="oneri-karti"][data-risk="YUKSEK"]').first()).toBeVisible();
  await expect(page.getByTestId("oneri-ozet")).toBeVisible();
  await expect(page.getByTestId("dogrulanmadi").first()).toBeVisible();
  await expect(kartlar.first()).toContainText("Taslaktır, avukatınıza danışın");
  await page.getByTestId("oneri-ozet").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SS}/masaustu-kartlar.png`, fullPage: true });

  // Uygula: onay penceresi (eski -> yeni), ilk uygulanabilir kart
  const uygulanan = page.locator('[data-testid="oneri-karti"]:has([data-testid="uygula"])').first();
  const uygulananKural = await uygulanan.getAttribute("data-kural");
  await uygulanan.getByTestId("uygula").click();
  await expect(page.getByTestId("uygula-pencere")).toBeVisible();
  await expect(page.getByTestId("mevcut-deger")).not.toBeEmpty();
  await expect(page.getByTestId("yeni-deger")).not.toBeEmpty();
  const dayanak = page.getByTestId("dayanak");
  if (await dayanak.count()) { await expect(page.getByTestId("uygula-onayla")).toBeDisabled(); await dayanak.fill("Kurul kararı"); }
  await page.getByTestId("uygula-onayla").click();
  await expect(page.getByTestId("uygula-pencere")).not.toBeVisible();
  await expect(page.locator(`[data-kural="${uygulananKural}"]`)).toHaveAttribute("data-karar", "UYGULANDI");

  // Yoksay: başka bir bekleyen kart, gerekçeli
  const bekleyen = page.locator('[data-testid="oneri-karti"][data-karar="BEKLIYOR"]').first();
  const yoksayKural = await bekleyen.getAttribute("data-kural");
  await bekleyen.getByTestId("yoksay").click();
  await page.getByTestId("gerekce").fill("Kurul farklı karar aldı");
  await page.getByTestId("yoksay-onayla").click();
  await expect(page.locator(`[data-kural="${yoksayKural}"]`)).toHaveAttribute("data-karar", "YOKSAYILDI");
  await expect(page.locator(`[data-kural="${yoksayKural}"]`).getByTestId("yoksay")).toHaveCount(0);

  // yeniden yüklemede kararlar kalıcı, karar rozeti var
  await page.reload();
  await expect(page.locator(`[data-kural="${uygulananKural}"]`).getByTestId("karar-rozeti")).toContainText("Uygulandı");
  await expect(page.locator(`[data-kural="${yoksayKural}"]`).getByTestId("karar-rozeti")).toContainText("Yoksayıldı");
  await expect(page.getByTestId("surum-satir")).toHaveCount(2);

  // 390px: taşma yok
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ayarlar/yonetim-plani");
  await expect(page.getByTestId("oneri-listesi")).toBeVisible();
  expect(await tasma(page)).toBe(true);
  await page.getByTestId("oneri-ozet").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SS}/mobil-kartlar.png`, fullPage: true });
  await page.getByTestId("diger-alanlar").click();
  expect(await tasma(page)).toBe(true);
});
