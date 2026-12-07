import path from "node:path";
import { ekranKaydet } from "./yardimci/ekran";
import { expect, test } from "./yardimci/test";
import ExcelJS from "exceljs";
import { e2eSiteleriniSil } from "./yardimci/site-sil";

const AD = `E2E-Aktarım Sitesi ${Date.now()}`;
const ORNEK = path.resolve(__dirname, "ornek/daireler.xlsx");
const EKRAN = "../../demo-ekran/v206";

test.afterAll(async () => { await e2eSiteleriniSil(); });

test("V2-06 Excel aktarım: şablon -> yükle -> eşleştir -> hata -> atla -> uygula -> geri al", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  // Demo sitede daire aktarımı kapalı (demo verisi korunur)
  await page.goto("/aktarim");
  await expect(page.getByTestId("demo-uyari")).toContainText("Demo sitesine aktarım kapalı");
  await expect(page.getByTestId("tur-DAIRE_MALIK")).toBeDisabled();
  await expect(page.getByTestId("tur-BANKA")).toBeEnabled();
  await ekranKaydet(page, { path: `${EKRAN}/demo-kapali.png` });

  // Kurulum sihirbazıyla yeni test sitesi
  await page.goto("/kurulum");
  await page.getByLabel("Site adı").fill(AD);
  await page.getByLabel("İl", { exact: true }).fill("Ankara");
  await page.getByLabel("İlçe").fill("Çankaya");
  await page.getByRole("button", { name: /Devam/ }).click();
  await page.getByLabel("Kaç blok var?").fill("1");
  await page.getByLabel("Kat sayısı").fill("1");
  await page.getByLabel("Kat başına daire").fill("2");
  await page.getByRole("button", { name: /Devam/ }).click();
  await page.getByRole("button", { name: /Devam/ }).click();
  await page.getByTestId("olustur").click();
  // Ürün kararı (B5): demo dışı (ACIK_KAYIT=true) modda yeni site sonrası /panel; demoda /baslarken.
  if (process.env.ACIK_KAYIT === "true") {
    await expect(page).toHaveURL(/\/panel/);
    await page.goto("/baslarken");
  }
  await expect(page).toHaveURL(/\/baslarken/);
  await page.getByTestId("baslarken-excel").click();
  await expect(page).toHaveURL(/\/aktarim/);
  await expect(page.getByTestId("demo-uyari")).toHaveCount(0);

  // Adım 1: şablon indir (200, xlsx)
  await page.getByTestId("tur-DAIRE_MALIK").check({ force: true });
  await page.getByTestId("sablon-indir").waitFor();
  const yanit = await request.get("/api/aktarim/sablon?tur=DAIRE_MALIK");
  expect(yanit.status()).toBe(200);
  expect(yanit.headers()["content-type"]).toContain("spreadsheetml");
  await page.getByTestId("yonetimcell").check();
  await expect(page.getByText("sütunlar doğrulanmadı")).toBeVisible();
  await page.getByTestId("yonetimcell").uncheck();
  await ekranKaydet(page, { path: `${EKRAN}/adim1.png` });
  await page.getByTestId("adim1-devam").click();

  // Örnek dosya: 4 satır, 3. satırda bilerek hatalı m² (dosyada 4. satır) + TCKN sütunu
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Veri");
  ws.addRow(["Blok", "Daire No", "Malik Adı", "Arsa Payı", "m²", "TC Kimlik No"]);
  ws.addRow(["C Blok", "1", "Örnek Malik Bir", 100, 85, "00000000000"]);
  ws.addRow(["C Blok", "2", "Örnek Malik İki", 100, 90, "00000000000"]);
  ws.addRow(["C Blok", "3", "Örnek Malik Üç", 100, "yaklaşık 80", "00000000000"]);
  ws.addRow(["C Blok", "4", "Örnek Malik Dört", 100, 95, "00000000000"]);
  await wb.xlsx.writeFile(ORNEK);

  // Adım 2-3: yükle, eşleştirme
  await page.getByTestId("dosya-girdi").setInputFiles(ORNEK);
  await expect(page.getByTestId("esleme-daire")).toBeVisible({ timeout: 45000 });
  await expect(page.getByTestId("esleme-daire")).toContainText("Otomatik");
  await expect(page.getByTestId("esleme-m2")).toContainText("Otomatik");
  await expect(page.getByTestId("kvkk-rozet")).toContainText("Bu sütun alınmayacak (KVKK)");
  await ekranKaydet(page, { path: `${EKRAN}/adim3-eslestirme.png`, fullPage: true });
  await page.getByTestId("adim3-devam").click();

  // Adım 4: hata görünür, tümü-ya-hiç => onay kapalı
  await expect(page.getByTestId("hata-satiri")).toContainText("m² sayı olmalı");
  await expect(page.getByTestId("hata-satiri")).toContainText("4");
  await expect(page.getByTestId("ozet-hatali")).toContainText("1");
  await expect(page.getByTestId("adim4-devam")).toBeDisabled();
  await ekranKaydet(page, { path: `${EKRAN}/adim4-hata.png`, fullPage: true });

  // Hatalı satırları atla -> 3 daire eklenecek
  await page.getByTestId("hatali-atla").check();
  await expect(page.getByTestId("ozet-eklenecek")).toContainText("3");
  await expect(page.getByTestId("adim4-devam")).toBeEnabled();
  await ekranKaydet(page, { path: `${EKRAN}/adim4-atla.png`, fullPage: true });

  // Onay penceresi (KVKK kutusu zorunlu) -> uygula
  await page.getByTestId("adim4-devam").click();
  await expect(page.getByTestId("aktar-onayla")).toBeDisabled();
  await page.getByTestId("dayanak").check();
  await ekranKaydet(page, { path: `${EKRAN}/onay.png` });
  await page.getByTestId("aktar-onayla").click();
  await expect(page.getByTestId("sonuc-baslik")).toHaveText("3 daire eklendi");
  await ekranKaydet(page, { path: `${EKRAN}/sonuc.png`, fullPage: true });

  // Geçmiş: uygulandı
  await expect(page.getByTestId("gecmis-satir").first()).toHaveAttribute("data-durum", "UYGULANDI");
  await expect(page.getByTestId("gecmis-satir").first()).toContainText("3 daire");

  // Geri al: gerekçe zorunlu
  await page.getByTestId("sonuc-geri-al").click();
  await page.getByTestId("aktarim-geri-al-onayla").click();
  await expect(page.getByTestId("aktarim-geri-al-hata")).toContainText("gerekçe");
  await page.locator("#aktarim-gerekce").fill("Deneme aktarımı");
  await page.getByTestId("aktarim-geri-al-onayla").click();
  await expect(page.getByTestId("sonuc-baslik")).toHaveText("Aktarım geri alındı");
  await expect(page.getByTestId("gecmis-satir").first()).toHaveAttribute("data-durum", "GERI_ALINDI");
  await ekranKaydet(page, { path: `${EKRAN}/geri-alindi.png`, fullPage: true });

  // Mobil/tablet görünüm
  await page.setViewportSize({ width: 820, height: 1000 });
  await ekranKaydet(page, { path: `${EKRAN}/tablet.png`, fullPage: true });
});
