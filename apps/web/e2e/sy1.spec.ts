import { expect, test } from "./yardimci/test";
import type { Page } from "@playwright/test";
import ExcelJS from "exceljs";

// SY-1: sayaç tanımlama (sekme, toplu, ortak, düzenle, pasifleştir, Excel, ayar → menü). Sahte veri; demo site (48 bölüm, ISI sayaçlı).
test.describe.configure({ mode: "serial" });
const SERI = `SY1-${Math.floor(Math.random() * 90000 + 10000)}`;

async function demoYoneticiGirisi(page: Page) {
  await page.goto("/giris");
  await page.getByRole("button", { name: /Yönetici/ }).first().click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}
const menuSayac = (page: Page) => page.locator('nav[aria-label="Ana menü"] a[href="/sayac"]');

test("sayaçlar sekmesi: liste, toplu tanımla (atlama), ortak sayaç, düzenle, pasifleştir", async ({ page }) => {
  await demoYoneticiGirisi(page);
  await page.goto("/sayac?sekme=sayaclar");
  await expect(page.getByTestId("sayac-tanim-ekrani")).toBeVisible();
  await expect(page.getByTestId("sayac-satir").first()).toBeVisible();
  // toplu ISI: demo bölümlerin hepsinde ISI sayacı var → hepsi atlanır
  await page.getByTestId("toplu-uygula").click();
  await expect(page.getByTestId("tanim-bildirim")).toContainText("0 daire için");
  await expect(page.getByTestId("tanim-bildirim")).toContainText("atlandı");
  // toplu SU (B blok): eklenir
  await page.getByTestId("toplu-tur").selectOption("SU");
  await expect(page.getByTestId("toplu-birim")).toHaveValue("m³");
  await page.getByTestId("toplu-blok").selectOption({ index: 1 });
  await page.getByTestId("toplu-uygula").click();
  await expect(page.getByTestId("tanim-bildirim")).toContainText("su sayacı eklendi");
  // ortak sayaç
  await page.getByTestId("ortak-ekle-ac").click();
  await page.getByTestId("ekle-seri").fill(SERI);
  await page.getByTestId("ekle-kaydet").click();
  await expect(page.getByTestId("tanim-bildirim")).toContainText("Ortak sayaç eklendi");
  await page.getByPlaceholder(/ara/i).first().fill(SERI);
  const satir = page.getByTestId("sayac-satir").filter({ hasText: SERI });
  await expect(satir).toHaveCount(1);
  await expect(satir).toContainText("Ortak alan");
  // düzenle: seri no
  await satir.getByTestId("sayac-duzenle").click();
  await page.getByTestId("duzenle-seri").fill(`${SERI}-B`);
  await page.getByTestId("duzenle-kaydet").click();
  await expect(page.getByTestId("tanim-bildirim")).toContainText("güncellendi");
  // pasifleştir
  await page.getByPlaceholder(/ara/i).first().fill(`${SERI}-B`);
  const s2 = page.getByTestId("sayac-satir").filter({ hasText: `${SERI}-B` });
  await s2.getByTestId("sayac-aktiflik").click();
  await expect(page.getByTestId("tanim-bildirim")).toContainText("pasifleştirildi");
  await expect(page.getByTestId("sayac-satir").filter({ hasText: `${SERI}-B` })).toHaveAttribute("data-aktif", "0");
});

test("Excel: hatalı satır satır numarasıyla, hatasız dosya uygulanır", async ({ page }) => {
  await demoYoneticiGirisi(page);
  await page.goto("/sayac?sekme=sayaclar");
  await expect(page.getByTestId("sayac-tanim-ekrani")).toHaveAttribute("data-hazir", "1"); // hidrasyon bitmeden dosya seçilirse olay kaybolur
  const dosya = async (satirlar: (string | number)[][]) => {
    const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet("Sayaçlar");
    ws.addRow(["Bölüm", "Tür", "Birim", "Seri no", "Başlangıç okuma"]); satirlar.forEach((r) => ws.addRow(r));
    return { name: "sayaclar.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from(await wb.xlsx.writeBuffer()) };
  };
  await page.getByTestId("sayac-dosya").setInputFiles(await dosya([["Ortak", "Isı", "kWh", `${SERI}-X`, 0], ["Z-99", "Isı", "kWh", "", 0]]));
  await expect(page.getByTestId("excel-ozet")).toContainText("1 hatalı");
  await expect(page.getByTestId("excel-satir").filter({ hasText: "Z-99" })).toContainText("bulunamadı");
  await expect(page.getByTestId("excel-satir").filter({ hasText: "Z-99" })).toContainText("3"); // satır no
  await expect(page.getByTestId("excel-uygula")).toBeDisabled();
  await page.getByTestId("sayac-dosya").setInputFiles(await dosya([["Ortak", "Isı", "kWh", `${SERI}-X`, "12,5"]]));
  await expect(page.getByTestId("excel-ozet")).toContainText("1 eklenecek");
  await page.getByTestId("excel-uygula").click();
  await expect(page.getByTestId("tanim-bildirim")).toContainText("1 sayaç eklendi");
  await page.getByPlaceholder(/ara/i).first().fill(`${SERI}-X`);
  await expect(page.getByTestId("sayac-satir").filter({ hasText: `${SERI}-X` })).toContainText("12,500");
  await expect(page.getByTestId("sablon-indir")).toHaveAttribute("href", "/api/sayac/sablon");
  const yanit = await page.request.get("/api/sayac/sablon");
  expect(yanit.status()).toBe(200);
  expect(yanit.headers()["content-type"]).toContain("spreadsheetml");
});

test("ayar kapalıyken menüde sayaç yok; adresle açılıp tekrar açılır; okuma ekranı çalışır", async ({ page }) => {
  await demoYoneticiGirisi(page);
  await page.goto("/borclandir");
  await expect(menuSayac(page)).toHaveCount(1);
  await page.goto("/sayac"); // tanımlı sayaç var: okumalar sekmesi (mevcut davranış)
  await expect(page.getByTestId("sayac-ekrani")).toBeVisible();
  await expect(page.getByTestId("okuma-ozet")).toBeVisible();
  // "Sayaç kullanmıyoruz"
  await page.goto("/sayac?sekme=sayaclar");
  await page.getByTestId("sayac-kullanmiyoruz").click();
  await expect(page.getByTestId("sayac-kullanim-karti")).toBeVisible();
  await expect(page.getByTestId("sayac-kullanim-anahtar")).toHaveText("Aç");
  await page.goto("/borclandir");
  await expect(menuSayac(page)).toHaveCount(0);
  // Ayarlar'dan aç
  await page.goto("/ayarlar/tahsilat");
  await expect(page.getByTestId("sayac-kullanim-anahtar")).toHaveText("Aç");
  await page.getByTestId("sayac-kullanim-anahtar").click();
  await expect(page.getByTestId("sayac-kullanim-anahtar")).toHaveText("Kapat");
  await page.goto("/borclandir");
  await expect(menuSayac(page)).toHaveCount(1);
});
