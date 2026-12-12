import { test, expect } from "./yardimci/test";
import type { Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

// KS-1: simge kısayol çubuğu (kişi kartı, daire kartı, daire/bakiye/cari satırı). İzole DB ile koşun: pnpm test:e2e:izole ks1
const EKRAN = resolve(__dirname, "../../../demo-ekran/ks1");
mkdirSync(EKRAN, { recursive: true });

async function borcluDaire(page: Page) {
  await page.goto("/daireler?bakiye=BORCLU");
  const ilk = page.getByTestId("daire-satir").first();
  await expect(ilk).toBeVisible();
  return (await ilk.getAttribute("data-daire"))!;
}
const tasmaYok = async (page: Page, genislik: number) => {
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(w, "sayfa yatay taşmamalı").toBeLessThanOrEqual(genislik);
};
const barSigar = async (page: Page, testid: string, genislik: number) => {
  // Panel açılış animasyonu bitene dek bekle (kayma sırasında x geçicidir).
  await expect.poll(async () => { const k = await page.getByTestId(testid).boundingBox(); return !!k && k.x >= 0 && k.x + k.width <= genislik; }, { message: `${testid} 0..${genislik}px içine sığmalı` }).toBe(true);
};

test("ks1: daire kartı kısayolları: ipucu, Tahsilat gir, Cari, Eski malikler, Kişi kartı; kişi kartı kısayolları", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await borcluDaire(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  const bar = kart.getByTestId("kisayol-cubugu-daire");
  await expect(bar).toBeVisible();
  // KART-2: kartta en çok 3 simge + "⋯ Diğer"; Tahsilat/Borç dökümü/Cari sekme ya da alt çubuk (çift yol yok).
  for (const ad of ["Kişi kartı"]) {
    const d = bar.getByRole("button", { name: new RegExp(ad.split(" ").slice(0, 2).join(" "), "i") });
    await expect(d).toBeVisible();
    await expect(d).toHaveAttribute("title", ad);
    const kutu = await d.boundingBox();
    expect(kutu!.width).toBeGreaterThanOrEqual(40);
    expect(kutu!.height).toBeGreaterThanOrEqual(40);
  }
  expect(await bar.locator("a,button").count()).toBeLessThanOrEqual(4);
  await expect(bar.getByTestId("kisayol-tahsilat")).toHaveCount(0);
  await expect(bar.getByTestId("kisayol-borc")).toHaveCount(0);
  await expect(bar.getByTestId("kisayol-cari")).toHaveCount(0);
  await expect(kart.getByTestId("kart-hizli-tahsilat")).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/daire-karti-1440.png`, caret: "initial" });

  await kart.getByTestId("kart-hizli-tahsilat").click();
  await expect(kart.getByTestId("kart-sekme-tahsilat")).toBeVisible();
  await kart.getByRole("tab", { name: "Cari hesap" }).click();
  await expect(kart.getByTestId("kart-sekme-cari")).toBeVisible();
  await kart.getByRole("tab", { name: "Borç dökümü" }).click();
  await expect(kart.getByTestId("kart-sekme-borc")).toBeVisible();
  await bar.getByTestId("kisayol-diger").click();
  await expect(bar.getByTestId("kisayol-hareketler")).toHaveAttribute("href", /\/bakiye\//);
  await bar.getByTestId("kisayol-eski-kisiler").click();
  await expect(kart.getByTestId("kart-sekme-kisiler")).toBeVisible();
  await expect(kart.getByTestId("kisi-gecmis-bolumu")).toBeInViewport();

  await bar.getByTestId("kisayol-kisi").click();
  const kisiKart = page.getByTestId("kisi-karti");
  await expect(kisiKart.getByTestId("kisayol-cubugu-kisi")).toBeVisible();
  await page.waitForURL(/kisi=/);
  await page.screenshot({ path: `${EKRAN}/kisi-karti-1440.png`, caret: "initial" });
  const kb = kisiKart.getByTestId("kisayol-cubugu-kisi");
  await expect(kb.getByTestId("kisayol-tahsilat")).toHaveCount(0);
  await kisiKart.getByTestId("kisi-hizli-tahsilat").click();
  await expect(kisiKart.getByTestId("kisi-sekme-tahsilat")).toBeVisible();
  await kisiKart.getByRole("tab", { name: "Cari" }).click();
  await expect(kisiKart.getByTestId("kisi-sekme-cari")).toBeVisible();
  // tek dairede doğrudan açılır: eski malikler -> daire kartı, Kişiler sekmesi, geçmiş bölümü
  await kb.getByTestId("kisayol-diger").click();
  await kb.getByTestId("kisayol-eski-kisiler").click();
  await expect(page.getByTestId("daire-karti").getByTestId("kart-sekme-kisiler")).toBeVisible();
  await expect(page.getByTestId("kisi-gecmis-bolumu")).toBeVisible();
});

test("ks1: daireler listesi satır kısayolları (çift düğme yok) ve cari/bakiye listesi", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await borcluDaire(page);
  const satir = page.getByTestId("daire-satir").first();
  const bar = satir.getByTestId("kisayol-cubugu-satir");
  await expect(bar).toBeVisible();
  expect(await bar.locator("a,button").count()).toBeLessThanOrEqual(7);
  await expect(satir.getByTestId("eylem-tahsilat")).toHaveCount(1);
  await expect(bar.getByTestId("eylem-hareketler")).toHaveAttribute("title", "Hesap hareketleri");
  await page.screenshot({ path: `${EKRAN}/daireler-listesi-1440.png`, caret: "initial" });
  await satir.getByTestId("eylem-tahsilat").click();
  await expect(page.getByTestId("panel-tahsilat")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("panel-tahsilat")).toBeHidden();
  await satir.getByTestId("eylem-eski-kisiler").click();
  await expect(page).toHaveURL(new RegExp(`daire=${kod}.*ds=gecmis|ds=gecmis.*daire=${kod}`));
  await expect(page.getByTestId("kisi-gecmis-bolumu")).toBeVisible();

  await page.goto("/cari");
  const cs = page.getByTestId("cari-satir").first();
  await expect(cs).toBeVisible();
  await expect(cs.getByTestId("kisayol-cubugu-satir")).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/cari-listesi-1440.png`, caret: "initial" });
  await page.goto("/bakiye");
  await expect(page.getByTestId("bakiye-satir").first().getByTestId("kisayol-cubugu-satir")).toBeVisible();
  await page.getByTestId("bakiye-satir").first().getByTestId("bakiye-kisayol-tahsilat").click();
  await expect(page.getByTestId("kart-sekme-tahsilat")).toBeVisible();
});

test("ks1: 390px mobilde kartlarda kısayollar sığar, taşma yok", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const kod = await borcluDaire(page);
  await tasmaYok(page, 390);
  await page.screenshot({ path: `${EKRAN}/daireler-listesi-390.png`, caret: "initial" });
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await expect(kart.getByTestId("kisayol-cubugu-daire")).toBeVisible();
  await barSigar(page, "kisayol-cubugu-daire", 390);
  await tasmaYok(page, 390);
  await page.screenshot({ path: `${EKRAN}/daire-karti-390.png`, caret: "initial" });
  await kart.getByTestId("kisayol-kisi").click();
  await expect(page.getByTestId("kisayol-cubugu-kisi")).toBeVisible();
  await barSigar(page, "kisayol-cubugu-kisi", 390);
  await tasmaYok(page, 390);
  await page.screenshot({ path: `${EKRAN}/kisi-karti-390.png`, caret: "initial" });
  await page.goto("/cari");
  await expect(page.getByTestId("cari-satir").first()).toBeVisible();
  await tasmaYok(page, 390);
  await page.screenshot({ path: `${EKRAN}/cari-listesi-390.png`, caret: "initial" });
});
