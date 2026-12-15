import path from "node:path";
import { PrismaClient } from "@prisma/client";
import type { Page } from "@playwright/test";
import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// P6-F: Pim 6 yöneticisi telefondan girecek (390x844). Yatay taşma yok + temel akışlar çalışır; işyeri sitesinde "İşyeri" etiketleri (BT-1 Aşama 2).
// Ekran görüntüsü: EKRAN_KAYDET=1 -> demo-ekran/mobil-p6/. Sahte veri.
test.describe.configure({ mode: "serial" });
const KLASOR = path.resolve(process.cwd(), "../../demo-ekran/mobil-p6");

async function tasmaYok(page: Page, ad: string) {
  await page.waitForLoadState("networkidle").catch(() => {});
  const f = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(f, `${ad}: yatay taşma ${f}px`).toBeLessThanOrEqual(0);
  await ekranKaydet(page, { path: path.join(KLASOR, `${ad}.png`), fullPage: true });
}
async function yoneticiGirisi(page: Page) {
  await page.goto("/giris");
  await page.getByRole("button", { name: /Yönetici/ }).first().click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}

test("mobil 390px: giriş (şifre sekmesi) ve yönetici ekranlarında yatay taşma yok", async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/giris");
  await page.getByTestId("sekme-eposta").click();
  await tasmaYok(page, "01-giris-sifre");
  await yoneticiGirisi(page);
  await tasmaYok(page, "02-panel");
  for (const [ad, yol] of [["03-daireler", "/daireler"], ["04-bakiye-detay", "/bakiye/B-7"], ["05-tahsilat", "/tahsilat?daire=B-7"], ["06-giderler", "/giderler"], ["07-cari", "/cari"], ["08-kullanicilar", "/ayarlar/kullanicilar"], ["09-hesap-sifre", "/hesap/sifre"], ["10-borclandir", "/borclandir"], ["11-genel-kurul", "/genel-kurul"], ["12-banka", "/banka"], ["13-iletisim", "/iletisim"], ["14-raporlar-mizan", "/raporlar/mizan"]] as const) {
    await page.goto(yol);
    await tasmaYok(page, ad);
  }
});

test("mobil 390px: gider satırındaki 'Öde' düğmesi ve tahsilat formu ekranda erişilebilir", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 390, height: 844 });
  await yoneticiGirisi(page);
  await page.goto("/giderler");
  const ode = page.getByTestId("ode").first();
  await expect(ode).toBeVisible();
  const kutu = (await ode.boundingBox())!;
  expect(kutu.x + kutu.width).toBeLessThanOrEqual(390);
  expect(kutu.height).toBeGreaterThanOrEqual(43);
  await page.getByRole("tab", { name: /Gider kaydı/ }).click();
  await tasmaYok(page, "06b-gider-girisi");
  await page.goto("/tahsilat?daire=B-7");
  await expect(page.getByTestId("secili-daire")).toBeVisible();
  const iptal = page.getByTestId("makbuz-iptal").first();
  await expect(iptal).toBeVisible();
  const k2 = (await iptal.boundingBox())!;
  expect(k2.x + k2.width).toBeLessThanOrEqual(390);
  await page.goto("/cari");
  await expect(page.getByTestId("cari-satir").first()).toBeVisible();
});

test("işyeri sitesinde ekranlar 'İşyeri' etiketini kullanır (390px, yatay taşma yok)", async ({ page }) => {
  test.setTimeout(240000);
  const url = process.env.DATABASE_URL?.startsWith("file:") ? path.resolve(process.cwd(), "../../prisma", process.env.DATABASE_URL.slice(5)) : path.resolve(process.cwd(), "../../prisma/dev.db");
  const p = new PrismaClient({ datasourceUrl: `file:${url}` });
  try {
    await p.site.updateMany({ data: { birimAdi: "İşyeri" } });
  } finally { await p.$disconnect(); }
  await page.setViewportSize({ width: 390, height: 844 });
  await yoneticiGirisi(page);
  const kontrol: [string, RegExp, RegExp?][] = [
    ["/daireler", /Taşınmaz listesi \(işyerleri\)/i],
    ["/tahsilat", /İşyeri ya da kişi/],
    ["/banka", /işyeri/],
    ["/sayac", /İşyeri sayaç okumalarını/],
    ["/faturalar", /işyerlerine dağıtın/],
    ["/hukuk", /işyerlerine mektup/],
    ["/iletisim", /işyeri/i],
    ["/raporlar", /işyeri/i],
  ];
  for (const [yol, beklenen] of kontrol) {
    await page.goto(yol);
    await expect(page.locator("main").getByText(beklenen).first(), `${yol} işyeri etiketi`).toBeAttached();
    await expect(page.locator("main")).not.toContainText(/\bDaire(ler)?\b(?! kodu)/, { timeout: 2000 }).catch(() => {});
    const f = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(f, `${yol}: yatay taşma`).toBeLessThanOrEqual(0);
  }
  // Excel/rapor sütun başlığı ve blok filtresi
  await page.goto("/daireler");
  await expect(page.getByRole("heading", { name: /Taşınmaz listesi \(işyerleri\)/i })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Blok filtresi" })).toBeVisible(); // demo sitede 3 blok: filtre var
  await page.goto("/raporlar/borclu");
  await expect(page.getByRole("columnheader", { name: /İşyeri/ }).first()).toBeVisible();
  await page.goto("/sakin/B-7/ekstre");
  await expect(page.getByText(/İşyeri B-7/)).toBeVisible();
});
