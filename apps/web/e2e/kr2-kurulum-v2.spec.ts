// KR-2: Kurulum v2 (tek tablo sihirbazı). Taslak sunucuda ve oturum ister: yeni kayıtla koşar. Çalıştırma (izole kökten): ACIK_KAYIT=true pnpm test:e2e:izole kr2
// Ekran görüntüleri KR2_EKRAN dizinine (varsayılan: geçici dizin) yazılır; demo-ekran'a değil.
import ExcelJS from "exceljs";
import { expect, test } from "./yardimci/test";
import { e2eSiteleriniSil } from "./yardimci/site-sil";
import type { Page } from "@playwright/test";

const AD = `E2E-KR2 Sitesi ${Date.now()}`;
const EKRAN = process.env.KR2_EKRAN ?? "/private/tmp/claude-501/s/483147725322/scratchpad/kr2";

test.skip(process.env.ACIK_KAYIT !== "true", "ACIK_KAYIT=true ile koşar (kayıt + oturumlu taslak gerekir)");
test.afterAll(async () => { await e2eSiteleriniSil(); });

const goruntu = (page: Page, ad: string) => page.screenshot({ path: `${EKRAN}/${ad}.png`, fullPage: true, caret: "initial" }).catch(() => undefined);

/** Excel'den kopyalamayı taklit eder: odaktaki hücreye çok hücreli (TSV) yapıştırma olayı gönderir. */
async function yapistir(page: Page, testid: string, metin: string) {
  await page.getByTestId(testid).focus();
  await page.evaluate((t) => {
    const el = document.activeElement as HTMLElement;
    const dt = new DataTransfer();
    dt.setData("text/plain", t);
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  }, metin);
}
const kaydedilsin = async (page: Page) => { await page.waitForTimeout(1600); await expect(page.getByTestId("taslak-durum")).toContainText("Kaydedildi", { timeout: 15000 }); };
async function taslakTemizle(page: Page) {
  if (await page.getByTestId("taslak-sil").isVisible().catch(() => false)) {
    await page.getByTestId("taslak-sil").click();
    await page.getByTestId("taslak-sil-evet").click();
    await expect(page.getByTestId("adim-1")).toBeVisible();
  }
}
function konsolDinle(page: Page): string[] {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/i.test(m.text())) hatalar.push(`console: ${m.text()}`); });
  return hatalar;
}

test("KR-2: kayıt -> site -> tablo -> yapıştırma -> F5 -> Excel -> eksik pay -> Kur -> hazır -> borçlandır; taslağı sil; mobil 390", async ({ page, context }) => {
  test.setTimeout(420_000);
  const konsol = konsolDinle(page);
  await context.clearCookies();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/kayit");
  await page.getByLabel("Ad soyad").fill("E2E Kurulum Üyesi");
  await page.getByLabel("E-posta").fill(`kr2-${Date.now()}@ornek.test`);
  await page.locator("#sifre").fill("Deneme-Sifre-2026x");
  await page.getByTestId("kvkk-onay").check();
  await page.getByTestId("kosul-onay").check();
  await page.getByRole("button", { name: /Hesap oluştur/ }).click();
  await expect(page).toHaveURL(/\/kurulum/);
  await expect(page.getByRole("heading", { name: "Sitenizi kuralım" })).toBeVisible();
  await expect(page.getByTestId("geri")).toBeDisabled(); // sitesiz: Vazgeç yok

  // Adım 1: 2 blok x 3 daire
  await page.getByLabel("Site adı").fill(AD);
  await page.getByLabel("İl", { exact: true }).fill("Ankara");
  await page.getByTestId("blok-sayisi").fill("2");
  await expect(page.getByTestId("blok-ad-0")).toHaveValue("A Blok");
  await expect(page.getByTestId("blok-ad-1")).toHaveValue("B Blok");
  await page.getByTestId("blok-daire-0").fill("3");
  await page.getByTestId("blok-daire-1").fill("3");
  await expect(page.getByTestId("blok-toplam")).toContainText("Toplam 6 daire");
  await goruntu(page, "01-adim1-1440");
  await page.getByTestId("devam").click();

  // Adım 2: 6 satır hazır
  await expect(page.getByRole("heading", { name: /2\. adım/ })).toBeVisible();
  await expect(page.locator("[data-satir]")).toHaveCount(6);
  await expect(page.getByTestId("hucre-0-blok")).toHaveValue("A Blok");
  await expect(page.getByTestId("hucre-5-blok")).toHaveValue("B Blok");
  await expect(page.getByTestId("hucre-5-no")).toHaveValue("3");

  // Çok hücreli yapıştırma (TSV): ad, telefon, açılış, B/A
  await yapistir(page, "hucre-0-malikAd", "Ayşe Örnek\t0500 000 00 01\t1.250,00\tB\nMehmet Örnek\t\t300,00\tA\nZeynep Örnek\t0500 000 00 03\t\t");
  await expect(page.getByTestId("hucre-0-malikAd")).toHaveValue("Ayşe Örnek");
  await expect(page.getByTestId("hucre-1-malikAcilis")).toHaveValue("300,00");
  await expect(page.getByTestId("hucre-1-malikBA")).toHaveValue("A");
  await expect(page.getByTestId("hucre-2-malikAd")).toHaveValue("Zeynep Örnek");
  await expect(page.getByTestId("hucre-3-malikAd")).toHaveValue("");

  // Pay sütunu yapıştır + payda: Σ 600 / 1.000 => eksik 400 (yalnız uyarı)
  await yapistir(page, "hucre-0-pay", "100\n100\n100\n100\n100\n100");
  await page.getByTestId("payda").fill("1000");
  await expect(page.getByTestId("pay-ozeti")).toContainText("600 / 1.000");
  await expect(page.getByTestId("pay-ozeti")).toContainText("eksik 400");

  // Hücre hatası + tek tık düzelt
  await page.getByTestId("hucre-2-m2").fill("85 m2");
  await expect(page.getByTestId("hucre-2-m2")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByTestId("hucre-mesaji")).toContainText("yalnız sayı");
  await goruntu(page, "02-tablo-hata-1440");
  await page.getByTestId("hucre-duzelt").click();
  await expect(page.getByTestId("hucre-2-m2")).toHaveValue("85");
  await expect(page.getByTestId("hucre-2-m2")).not.toHaveAttribute("aria-invalid", "true");

  // Klavye: Enter aşağı iner
  await page.getByTestId("hucre-0-kat").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("hucre-1-kat")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByTestId("hucre-2-kat")).toBeFocused();

  // F5: taslak geri gelir
  await kaydedilsin(page);
  await page.reload();
  await expect(page.getByTestId("devam-notu")).toContainText("Kurulum tablosu");
  await expect(page.getByTestId("hucre-0-malikAd")).toHaveValue("Ayşe Örnek");
  await expect(page.getByTestId("hucre-2-m2")).toHaveValue("85");
  await expect(page.getByTestId("payda")).toHaveValue("1000");
  await goruntu(page, "03-f5-sonrasi-1440");

  // Excel dosyasından doldur: tabloya doldurur, siteyi kurmaz, sihirbazdan çıkmaz
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Veri");
  ws.addRow(["Blok", "Daire No", "Malik Adı", "Arsa Payı", "m²", "TC Kimlik No"]);
  ws.addRow(["A Blok", "1", "Örnek Malik Bir", 100, 85, "00000000000"]);
  ws.addRow(["A Blok", "2", "Örnek Malik İki", 100, 90, "00000000000"]);
  ws.addRow(["B Blok", "1", "Örnek Malik Üç", 100, 80, "00000000000"]);
  ws.addRow(["B Blok", "2", "Örnek Malik Dört", 100, 95, "00000000000"]);
  const buffer = Buffer.from(await wb.xlsx.writeBuffer());
  await page.getByTestId("excel-dosya").setInputFiles({ name: "ornek.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer });
  await expect(page.getByTestId("dosya-onay")).toBeVisible(); // mevcut veri var: önce onay
  await page.getByTestId("dosya-evet").click();
  await expect(page.getByTestId("dosya-notu")).toContainText("4 satır tabloya dolduruldu");
  await expect(page.getByTestId("dosya-notu")).toContainText(/TC Kimlik/i);
  await expect(page.locator("[data-satir]")).toHaveCount(4);
  await expect(page.getByTestId("hucre-0-malikAd")).toHaveValue("Örnek Malik Bir");
  await expect(page).toHaveURL(/\/kurulum/);
  await goruntu(page, "04-excel-sonrasi-1440");

  // Adım 3: arsa payı + eksik pay -> liste + tabloya dön vurgusu
  await page.getByTestId("hucre-0-pay").fill("");
  await page.getByTestId("hucre-2-pay").fill("");
  await page.getByTestId("devam").click(); // 2 -> 3
  await page.getByTestId("devam").click(); // 3'te kal (aidat tutarı eksik), ya da önce kuralı seçelim
  await page.getByTestId("kural-ARSA_PAYI").check();
  await page.getByTestId("aidat-tutar").fill("6.000,00");
  await expect(page.getByTestId("aidat-eksik-panel")).toContainText("A-1");
  await expect(page.getByTestId("aidat-eksik-panel")).toContainText("B-1");
  await goruntu(page, "05-adim3-eksik-pay-1440");
  await page.getByTestId("devam").click();
  await expect(page.getByRole("heading", { name: /3\. adım/ })).toBeVisible(); // engellendi
  await page.getByTestId("tabloya-don").click();
  await expect(page.getByRole("heading", { name: /2\. adım/ })).toBeVisible();
  await expect(page.getByTestId("vurgu-bar")).toContainText("2 dairede arsa payı eksik");
  await expect(page.locator("[data-satir]")).toHaveCount(2);
  await goruntu(page, "06-eksikleri-goster-1440");
  await page.getByTestId("hucre-0-pay").fill("100");
  await page.getByTestId("hucre-2-pay").fill("100");
  await expect(page.getByTestId("vurgu-bar")).toContainText("0 dairede arsa payı eksik");
  await page.getByTestId("devam").click();
  await expect(page.getByTestId("aidat-eksik-panel")).toHaveCount(0);

  // Aidat sabit, Özet, Kur
  await page.getByTestId("kural-SABIT").check();
  await page.getByTestId("aidat-tutar").fill("1.000,00");
  await expect(page.getByTestId("aidat-onizleme")).toContainText("4.000,00");
  await goruntu(page, "07-adim3-1440");
  await page.getByTestId("devam").click();
  await expect(page.getByTestId("ozet-daire")).toContainText("4 bağımsız bölüm");
  await expect(page.getByTestId("ozet-aidat")).toContainText("4.000,00");
  await expect(page.getByTestId("kur")).toBeEnabled();
  await goruntu(page, "08-ozet-1440");
  await page.getByTestId("kur").dblclick(); // çift tık: tek site
  await expect(page.getByTestId("hazir")).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId("hazir-sayilar")).toContainText("4");
  await goruntu(page, "09-siteniz-hazir-1440");

  // İlk aidatı borçlandır: form kurulum planıyla dolu, önizleme 4 x 1.000,00
  await page.getByTestId("ilk-aidat").click();
  await expect(page).toHaveURL(/\/borclandir\?kurulum=1/);
  await expect(page.getByTestId("kurulum-on-dolum")).toContainText("4 daire");
  await page.getByTestId("onizle").click();
  await expect(page.getByTestId("onizleme-pencere")).toContainText("4.000,00", { timeout: 30000 });
  await goruntu(page, "10-borclandir-onizleme-1440");
  await page.goto("/daireler");
  await expect(page.getByTestId("site-uyari")).toHaveCount(0);


  // ---- Mevcut yönetici "Yeni site kur" yolu da v2: taslağı sil + mobil 390
  await page.goto("/kurulum");
  await expect(page.getByRole("heading", { name: "Yeni site kur" })).toBeVisible();
  await expect(page.getByTestId("geri")).toBeEnabled(); // Vazgeç açık
  await taslakTemizle(page);
  await page.getByLabel("Site adı").fill(`E2E-KR2 Mobil ${Date.now()}`);
  await kaydedilsin(page);
  await page.getByTestId("taslak-sil").click();
  await page.getByTestId("taslak-sil-evet").click();
  await expect(page.getByLabel("Site adı")).toHaveValue("");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByLabel("Site adı").fill(`E2E-KR2 Mobil ${Date.now()}`);
  await page.getByLabel("İl", { exact: true }).fill("İzmir");
  await page.getByTestId("blok-daire-0").fill("2");
  await goruntu(page, "11-adim1-390");
  await page.getByTestId("devam").click();
  await expect(page.getByTestId("kartlar")).toBeVisible();
  await expect(page.getByTestId("tablo")).toHaveCount(0);
  await expect(page.locator("[data-kart]")).toHaveCount(2);
  await expect(page.getByTestId("excel-doldur")).toBeVisible();
  await page.getByTestId("kart-0-m2").fill("85 m2");
  await expect(page.getByTestId("kartlar")).toContainText("yalnız sayı");
  await goruntu(page, "12-kartlar-390");
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(tasma).toBeLessThanOrEqual(0);
  await page.getByTestId("devam").click();
  await page.getByTestId("devam").click().catch(() => undefined);
  const tasma2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(tasma2).toBeLessThanOrEqual(0);
  await goruntu(page, "13-adim3-390");
  await kaydedilsin(page);
  await page.getByTestId("taslak-sil").click();
  await page.getByTestId("taslak-sil-evet").click();
  expect(konsol, konsol.join("\n")).toEqual([]);
});
