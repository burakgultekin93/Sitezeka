import { expect, test } from "./yardimci/test";
import type { Page } from "@playwright/test";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { e2eSiteleriniSil } from "./yardimci/site-sil";

// SK-1: noktalı blok adı ("1. Blok") sakin bağlantısını bozmaz; middleware noktalı yolları atlamaz; yönetici "sakin gözüyle bak" önizlemesi
// salt okunurdur, yalnız kendi sitesinin bölümlerini açar. Sahte veri; E2E- önekli site test sonunda silinir.
test.describe.configure({ mode: "serial" });
const TELEFON = "0555 000 31 01";
let dbUrl = "";
const prisma = () => new PrismaClient({ datasourceUrl: dbUrl });

test.beforeAll(async () => {
  dbUrl = `file:${process.env.DATABASE_URL?.startsWith("file:") ? path.resolve(process.cwd(), "../../prisma", process.env.DATABASE_URL.slice(5)) : path.resolve(process.cwd(), "../../prisma/dev.db")}`;
  await e2eSiteleriniSil();
  const db = prisma();
  try {
    const s1 = await db.site.create({ data: { ad: "E2E-SK1 Sahte İşyeri Sitesi", birimAdi: "İşyeri" } });
    await db.siteAyar.create({ data: { siteId: s1.id } });
    const b1 = await db.blok.create({ data: { siteId: s1.id, ad: "1. Blok" } });
    const kalem = await db.kalem.create({ data: { siteId: s1.id, kod: "AIDAT", ad: "Aidat" } });
    const d: Record<string, string> = {};
    for (const no of ["1", "2", "3", "4"]) d[no] = (await db.daire.create({ data: { siteId: s1.id, blokId: b1.id, no, m2: 40, arsaPayi: 1, arsaPayiPayda: 4, tur: "ISYERI" } })).id;
    await db.tahakkuk.create({ data: { siteId: s1.id, daireId: d["4"]!, kalemId: kalem.id, donem: "2026-10", tutarKurus: 123_400, vade: new Date("2026-10-01T00:00:00Z") } });
    await db.odeme.create({ data: { siteId: s1.id, daireId: d["4"]!, tutarKurus: 40_000, tarih: new Date("2026-10-15T00:00:00Z") } });
    const s2 = await db.site.create({ data: { ad: "E2E-SK1 Başka Site" } });
    await db.siteAyar.create({ data: { siteId: s2.id } });
    const bz = await db.blok.create({ data: { siteId: s2.id, ad: "Z Blok" } });
    await db.daire.create({ data: { siteId: s2.id, blokId: bz.id, no: "9", m2: 40, arsaPayi: 1, arsaPayiPayda: 1 } });
    const yon = await db.kullanici.create({ data: { telefon: "05550003101", ad: "E2E Sahte Yönetici" } });
    await db.kullaniciRol.create({ data: { kullaniciId: yon.id, siteId: s1.id, rol: "YONETICI" } });
  } finally { await db.$disconnect(); }
});
test.afterAll(async () => { await e2eSiteleriniSil(); });

async function girisYap(page: Page) {
  await page.context().clearCookies();
  await page.goto("/giris");
  await page.locator("#telefon").fill(TELEFON);
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}

test("bakiye sayfasından 'Sakin gözüyle bak': şerit, borç ve ödeme görünür, yazma kapalı", async ({ page }) => {
  await girisYap(page);
  await page.goto("/bakiye/1-4");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("1-4");
  await page.getByTestId("sakin-onizleme").click();
  await page.waitForURL(/\/sakin\/1-4\?onizleme=1/);
  await expect(page.getByTestId("onizleme-seridi")).toContainText("Önizleme — sakin bu ekranı görür");
  await expect(page.getByTestId("guncel-borc")).toContainText("926,06"); // 1.234,00 - 400,00 = 834,00 + gecikme bedeli (demo bugünü 2026-11-28)
  await expect(page.getByTestId("borc-karti")).toBeVisible();
  await expect(page.locator("main")).toContainText("400,00");
  await expect(page.getByTestId("odeme-bildir-kapali")).toBeDisabled();
  await expect(page.getByRole("button", { name: /^Ödedim, bildir$/ })).toHaveCount(0);
  await expect(page.getByTestId("riza-r1")).toBeDisabled();
  await expect(page.getByTestId("okudum")).toBeDisabled();
  // alt sayfalarda şerit ve önizleme sürer
  await page.getByTestId("gezinme-ekstre").click();
  await expect(page).toHaveURL(/\/ekstre\?onizleme=1/);
  await expect(page.getByTestId("onizleme-seridi")).toBeVisible();
  await page.goBack();
  await page.getByTestId("gezinme-belgeler").click();
  await expect(page).toHaveURL(/\/belgeler\?onizleme=1/);
  await expect(page.getByTestId("onizleme-seridi")).toBeVisible();
});

test("noktalı eski bağlantı (/sakin/1.-4) 500 vermez, middleware çalışır (CSP başlığı), aynı bölüm açılır", async ({ page }) => {
  await girisYap(page);
  const r = await page.goto("/sakin/1.-4");
  expect(r!.status()).toBeLessThan(500);
  expect(r!.headers()["content-security-policy"] ?? "").toContain("nonce-"); // matcher artık noktalı yolu atlamıyor
  await expect(page.getByTestId("borc-karti")).toBeVisible();
  await expect(page.getByTestId("onizleme-seridi")).toHaveCount(0); // ?onizleme yoksa normal görünüm
});

test("başka sitenin bölümü açılmaz; oturumsuz erişim 500 değil", async ({ page, browser }) => {
  await girisYap(page);
  const r = await page.goto("/sakin/Z-9?onizleme=1");
  expect(r!.status()).toBeLessThan(500); // akışlı yanıtta durum 200 kalabilir; içerik "bulunamadı"
  await expect(page.getByRole("heading", { name: /bulunamadı/ })).toBeVisible();
  await expect(page.getByTestId("borc-karti")).toHaveCount(0);
  await expect(page.getByTestId("onizleme-seridi")).toHaveCount(0);
  await page.goto("/bakiye/Z-9");
  await expect(page.getByTestId("guncel-borc")).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("Z-9 ·");
  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  const r3 = await p2.goto("/sakin/1.-4");
  expect(r3!.status()).toBeLessThan(500);
  expect(r3!.headers()["content-security-policy"] ?? "").toContain("nonce-");
  await ctx.close();
});
