import type { Page } from "@playwright/test";
import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// V3-D5: toplu QA düzeltmeleri. Yatay taşma (390px), ileri tarihli daire süzgeci + hydration, KVKK yer tutucuları, sakin boş durumu.
const EKRAN = "../../demo-ekran/v3-qa";

async function genislik(page: Page): Promise<number> {
  await page.waitForLoadState("networkidle");
  return page.evaluate(() => document.documentElement.scrollWidth);
}

async function goruntu(page: Page, adres: string, ad: string, hazir?: () => Promise<void>) {
  for (const [son, w, h] of [["", 1366, 900], ["-mobil", 390, 844]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(adres);
    await page.waitForLoadState("networkidle");
    if (hazir) await hazir();
    await ekranKaydet(page, { path: `${EKRAN}/${ad}${son}.png`, fullPage: true });
  }
}

test("V3-D5a 390px: dört sayfada sayfa yatay kaymaz", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ileri-tarihli");
  await expect(page.getByTestId("ileri-matris")).toBeVisible();
  expect(await genislik(page), "/ileri-tarihli").toBeLessThanOrEqual(390);
  // Matriste ilk sütun (daire) sabit: matris kabı sağa kaydırılınca daire hücresi yerinde kalır.
  const ilkHucre = page.locator('[data-testid="ileri-satir"] td').first();
  const once = (await ilkHucre.boundingBox())!.x;
  await page.getByTestId("ileri-matris").evaluate((t) => { t.parentElement!.scrollLeft = 300; });
  const sonra = (await ilkHucre.boundingBox())!.x;
  expect(Math.abs(sonra - once)).toBeLessThan(2);

  await page.goto("/talimat");
  await expect(page.getByTestId("talimat-listesi")).toBeVisible();
  expect(await genislik(page), "/talimat").toBeLessThanOrEqual(390);

  await page.getByTestId("talimat-ac").first().click();
  await expect(page.getByTestId("talimat-detay")).toBeVisible();
  expect(await genislik(page), "/talimat/[id]").toBeLessThanOrEqual(390);

  await page.goto("/tahsilat/bildirimler");
  await expect(page.getByTestId("bildirim-kart").first()).toBeVisible();
  expect(await genislik(page), "/tahsilat/bildirimler").toBeLessThanOrEqual(390);
  // Mobilde kartın iki bölümü alt alta
  const kart = page.getByTestId("bildirim-kart").first();
  const bolumler = kart.locator("> div");
  const a = (await bolumler.nth(0).boundingBox())!, b = (await bolumler.nth(1).boundingBox())!;
  expect(b.y).toBeGreaterThan(a.y + a.height - 1);
});

test("V3-D5b ileri tarihli: ?daire=B-7 süzer, özet kartları ve grafik var, hydration uyarısı yok", async ({ page }) => {
  const uyarilar: string[] = [];
  page.on("console", (m) => { if (/hydrat|did not match|didn't match/i.test(m.text())) uyarilar.push(m.text()); });
  page.on("pageerror", (e) => { if (/hydrat/i.test(e.message)) uyarilar.push(e.message); });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/ileri-tarihli");
  await expect(page.getByTestId("ileri-ozet")).toBeVisible();
  await expect(page.getByTestId("yakin-30")).toContainText("₺");
  await expect(page.getByTestId("kesin-toplam")).toContainText("₺");
  await expect(page.getByTestId("tahmin-toplam")).toContainText("₺");
  await expect(page.getByTestId("ileri-grafik")).toBeVisible();
  const hepsi = await page.getByTestId("ileri-satir").count();
  expect(hepsi).toBeGreaterThan(1);
  await page.waitForTimeout(1500);

  await page.goto("/ileri-tarihli?daire=B-7");
  await expect(page.getByTestId("filtre-daire")).toHaveValue("B-7");
  await expect(page.getByTestId("ileri-satir")).toHaveCount(1);
  await expect(page.locator('[data-testid="ileri-satir"]').first()).toHaveAttribute("data-daire", "B-7");
  await page.waitForTimeout(1500);
  // Süzgeç kutusundan da çalışır
  await page.goto("/ileri-tarihli");
  await page.getByTestId("filtre-daire").fill("b-7");
  await expect(page.getByTestId("ileri-satir")).toHaveCount(1);
  expect(uyarilar).toEqual([]);
});

test("V3-D5c KVKK: yer tutucu kalmaz, TASLAK şeridi ve okuma süresi var", async ({ page }) => {
  await page.goto("/ayarlar/kvkk");
  const metin = page.getByTestId("kvkk-metin");
  await expect(metin).toBeVisible();
  await expect(page.getByTestId("kvkk-taslak")).toContainText("TASLAK — AVUKAT ONAYI BEKLİYOR");
  await expect(page.getByTestId("kvkk-sure")).toContainText("dk");
  const t = await metin.innerText();
  expect(t).not.toMatch(/\{\{|\[site adi\]|\[surum\]|\[yururluk/);
  expect(t).toContain("Kalevar Demo Sitesi");
  for (const k of ["aydinlatma", "basvuru", "basvuru-yanit", "saklama-imha", "veri-isleme", "riza", "yonetici-aydinlatma"]) {
    await page.goto(`/ayarlar/kvkk?metin=${k}`);
    expect(await page.getByTestId("kvkk-metin").innerText(), k).not.toMatch(/\{\{/);
  }
});

test("V3-D5d ekran görüntüleri (EKRAN_KAYDET=1)", async ({ page }) => {
  test.setTimeout(240000);
  await goruntu(page, "/ileri-tarihli", "ileri-tarihli");
  await goruntu(page, "/ileri-tarihli?daire=B-7", "ileri-tarihli-B7");
  await goruntu(page, "/ayarlar/kvkk", "ayarlar-kvkk");
  await goruntu(page, "/sakin/B-7", "sakin-yaklasan");
  await goruntu(page, "/talimat", "talimat");
  await goruntu(page, "/tahsilat/bildirimler", "tahsilat-bildirimler");
  await goruntu(page, "/talimat", "talimat-detay", async () => { await page.getByTestId("talimat-ac").first().click(); await page.getByTestId("talimat-detay").waitFor(); await page.waitForLoadState("networkidle"); });
});
