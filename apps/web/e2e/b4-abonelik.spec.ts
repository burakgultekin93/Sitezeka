// Ticari sürüm B4/F2: deneme bandı (3 gün kala), /abonelik tutarları (48 daire: 864,00 ₺ aylık / 8.640,00 ₺ yıllık + %20 KDV), ödeme bildirimi, salt-okunurda ekran açık.
// Demo sitenin aboneliğini test süresince DENEME'ye çevirir (demo bugün 28.11.2026 sabit; bitiş 01.12.2026 = 3 gün kala) ve sonunda PILOT'a geri alır.
// Çalıştırma: pnpm test:e2e:izole b4-abonelik   (EKRAN_KAYDET=1 ile ekran görüntüleri docs/qa/abonelik/ altına yazılır)
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const dbYolu = process.env.DATABASE_URL?.startsWith("file:") ? path.resolve(process.cwd(), "../../prisma", process.env.DATABASE_URL.slice(5)) : path.resolve(process.cwd(), "../../prisma/dev.db");
const db = new PrismaClient({ datasourceUrl: `file:${dbYolu}` });
const EKRAN = path.resolve(process.cwd(), "../../docs/qa/abonelik");
let siteId = "";

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  const s = await db.site.findFirstOrThrow({ where: { ad: { startsWith: "Kalevar" } } });
  siteId = s.id;
  await db.odemeKaydi.deleteMany({ where: { siteId } });
  await db.abonelik.update({ where: { siteId }, data: { planKodu: "PROFESYONEL", durum: "DENEME", denemeBitis: new Date("2026-12-01T09:00:00.000Z"), donemBitis: null, donem: "AYLIK" } });
});
test.afterAll(async () => {
  await db.odemeKaydi.deleteMany({ where: { siteId } });
  await db.abonelik.update({ where: { siteId }, data: { planKodu: "PILOT", durum: "PILOT", denemeBitis: null, donemBitis: null, donem: "AYLIK" } });
  await db.$disconnect();
});

test("deneme bandı 3 gün kala görünür ve /abonelik'e götürür", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  const bant = page.getByTestId("abonelik-bandi");
  await expect(bant).toBeVisible();
  await expect(bant).toHaveAttribute("data-seviye", "3");
  await expect(bant).toContainText("3 gün sonra bitiyor");
  await ekranKaydet(page, { path: path.join(EKRAN, "bant-masaustu.png") });
  await page.getByTestId("abonelik-bandi-baglanti").click({ timeout: 90000 }); // next dev: istemci gezintisi soğuk derlemede yavaş olabilir
  await expect(page).toHaveURL(/\/abonelik$/, { timeout: 90000 });
});

test("/abonelik: durum, tutarlar (KDV ayrı), havale bilgisi, kod; 390px'te taşma yok", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto("/panel");
  await page.getByRole("button", { name: "Ayarlar" }).first().click({ timeout: 90000 }).catch(() => {}); // akordeon kapalıysa aç
  await page.getByRole("link", { name: "Abonelik", exact: true }).first().click({ timeout: 90000 });
  await expect(page).toHaveURL(/\/abonelik$/, { timeout: 90000 });
  await expect(page.getByTestId("abonelik-baslik")).toHaveText("Deneme sürümü");
  await expect(page.getByTestId("abonelik-satir")).toContainText("3 gün kaldı");
  await expect(page.getByTestId("abonelik-satir")).toContainText("01.12.2026");
  await expect(page.getByTestId("daire-sayisi")).toHaveText("48");
  await expect(page.getByTestId("tutar-aylik-haric")).toHaveText("864,00 ₺");
  await expect(page.getByTestId("tutar-yillik-haric")).toHaveText("8.640,00 ₺");
  await expect(page.getByTestId("ozet-haric")).toHaveText("864,00 ₺");
  await expect(page.getByTestId("ozet-kdv")).toHaveText("172,80 ₺");
  await expect(page.getByTestId("ozet-toplam")).toHaveText("1.036,80 ₺");
  await page.getByTestId("plan-yillik").check();
  await expect(page.getByTestId("ozet-kdv")).toHaveText("1.728,00 ₺");
  await expect(page.getByTestId("ozet-toplam")).toHaveText("10.368,00 ₺");
  await expect(page.getByTestId("odeme-bilgisi-yok")).toContainText("support@dokuyonetim.com"); // ODEME_ALICI/IBAN tanımsız
  await expect(page.getByTestId("aciklama-kodu")).toHaveText(/^DY-[A-Z0-9]{6}$/);
  await expect(page.getByText("yalnız indirim tutarı düşülür")).toBeVisible();
  await ekranKaydet(page, { path: path.join(EKRAN, "abonelik-masaustu.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/abonelik");
  await expect(page.getByTestId("ozet-toplam")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await ekranKaydet(page, { path: path.join(EKRAN, "abonelik-390.png"), fullPage: true });
});

test("ödemeyi yaptım: bildirim alındı durumu kalıcı; ikinci bildirim yok", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/abonelik");
  await page.getByTestId("plan-yillik").check();
  await page.getByTestId("odeme-gonder").click();
  await expect(page.getByTestId("odeme-hata")).toContainText("Havale tarihini girin");
  await page.getByLabel("Havale tarihi").fill("27.11.2026");
  await page.getByTestId("dekont-no").fill("DK-2026-001");
  await page.getByTestId("odeme-gonder").click();
  // next dev: action modülünün ilk derlemesi + tüm sayfaların yeniden doğrulanması yavaş olabilir
  await expect(page.getByTestId("odeme-bekliyor")).toContainText("Bildiriminiz alındı, kontrol ediliyor", { timeout: 90000 });
  await ekranKaydet(page, { path: path.join(EKRAN, "bildirim-alindi-390.png"), fullPage: true });
  const k = await db.odemeKaydi.findMany({ where: { siteId } });
  expect(k).toHaveLength(1);
  expect(k[0]).toMatchObject({ durum: "BEKLIYOR", tutarKurus: 1036800, kdvKurus: 172800, dekontNo: "DK-2026-001" });
  await page.reload();
  await expect(page.getByTestId("odeme-bekliyor")).toBeVisible();
  await expect(page.getByTestId("odeme-gonder")).toHaveCount(0);
});

test("salt-okunur hesapta band 'Ödeme yap' der ve /abonelik açık kalır", async ({ page }) => {
  test.setTimeout(180000);
  await db.abonelik.update({ where: { siteId }, data: { durum: "SURESI_DOLDU" } });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await expect(page.getByTestId("abonelik-bandi")).toContainText("Salt okunur mod");
  await expect(page.getByTestId("abonelik-bandi-baglanti")).toHaveText("Ödeme yap");
  await ekranKaydet(page, { path: path.join(EKRAN, "bant-salt-okunur.png") });
  await page.getByTestId("abonelik-bandi-baglanti").click({ timeout: 90000 });
  await expect(page).toHaveURL(/\/abonelik$/, { timeout: 90000 });
  await expect(page.getByTestId("abonelik-baslik")).toHaveText("Salt okunur mod");
  await expect(page.getByTestId("odeme-bekliyor")).toBeVisible();
});
