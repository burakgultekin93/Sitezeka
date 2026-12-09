// PL-K2: platform kullanıcı yönetimi + destek modu + deneme sitesi silme (ekrana bağlı eylemler).
// Çalıştırma: OTURUM_GIZLI=e2e-platform-gizli-0123456789 PORT=3423 E2E_DB=e2e-plk2.db NEXT_DIST_DIR=.next-e2e-plk2 pnpm test:e2e:izole pl-k2
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { expect as temelExpect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";
import { e2eSiteleriniSil } from "./yardimci/site-sil";
import { platformYoneticiOlustur } from "../../../scripts/platform-yonetici";
import { totpUret } from "../src/lib/platform/totp";

const expect = temelExpect.configure({ timeout: 60_000 });
test.use({ navigationTimeout: 90_000 });
test.setTimeout(300_000);
test.skip(!process.env.OTURUM_GIZLI || process.env.OTURUM_GIZLI.length < 16, "OTURUM_GIZLI ile koşar");

const SIFRE = "Platform-E2E-Sifre-2026x";
const EPOSTA = "e2e-plk2@ornek.test";
const T = Date.now();
const SITE_A = `E2E-K2 Site A ${T}`, SITE_B = `E2E-K2 Site B ${T}`, SITE_C = `E2E-K2 Deneme ${T}`;
const TEL = `0555${String(T).slice(-7)}`;
const AD = "E2E Yeni Kişi (sahte)";
let totpSir = "", idA = "", idB = "", idC = "";
let p: PrismaClient;
const EKRAN = path.resolve(process.cwd(), "../../demo-ekran/platform");

test.beforeAll(async () => {
  const url = process.env.DATABASE_URL?.startsWith("file:") ? path.resolve(process.cwd(), "../../prisma", process.env.DATABASE_URL.slice(5)) : path.resolve(process.cwd(), "../../prisma/dev.db");
  p = new PrismaClient({ datasourceUrl: `file:${url}` });
  await p.platformYonetici.deleteMany({});
  await p.kullanici.deleteMany({ where: { girisEposta: { in: [EPOSTA, "e2e-k2-yonetici@ornek.test"] } } });
  totpSir = (await platformYoneticiOlustur(p, { eposta: EPOSTA, ad: "E2E Platform K2 (sahte)", sifre: SIFRE })).totpSir;
  const yon = await p.kullanici.create({ data: { ad: "E2E K2 Site Yönetici (sahte)", girisEposta: "e2e-k2-yonetici@ornek.test" } });
  idA = (await p.site.create({ data: { ad: SITE_A, il: "İzmir" } })).id;
  idB = (await p.site.create({ data: { ad: SITE_B, il: "Ankara" } })).id;
  await p.siteAyar.create({ data: { siteId: idB } });
  idC = (await p.site.create({ data: { ad: SITE_C } })).id;
  await p.kullaniciRol.create({ data: { kullaniciId: yon.id, siteId: idA, rol: "YONETICI" } });
  await p.kullaniciRol.create({ data: { kullaniciId: yon.id, siteId: idB, rol: "YONETICI" } });
});
test.afterAll(async () => { await e2eSiteleriniSil(); await p.$disconnect(); });

async function giris(page: import("@playwright/test").Page) {
  await page.goto("/platform/giris", { waitUntil: "networkidle" });
  await page.getByLabel("E-posta").fill(EPOSTA);
  await page.getByLabel("Şifre").fill(SIFRE);
  await page.getByLabel(/Doğrulama kodu/).fill(totpUret(totpSir));
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page).toHaveURL(/\/platform$/);
}

test("kullanıcı oluştur, taşı, geçici şifre, destek modu, deneme sitesi sil", async ({ page, context }) => {
  await context.clearCookies();
  await page.setViewportSize({ width: 1440, height: 900 });
  await giris(page);
  await expect(page.getByText("Doku Yönetim")).toBeVisible();

  // 1) Kullanıcı oluştur
  await page.goto("/platform/kullanicilar");
  await page.getByTestId("yeni-kullanici").click();
  await page.getByTestId("yk-ad").fill(AD);
  await page.getByTestId("yk-telefon").fill(TEL);
  await page.getByTestId("yk-site").selectOption(idA);
  await page.getByTestId("yk-rol").selectOption("KULLANICI");
  const sifre1 = await page.getByTestId("yk-sifre").inputValue();
  expect(sifre1.length).toBeGreaterThanOrEqual(8);
  await page.getByTestId("eylem-onay").click();
  await expect(page.getByTestId("paylas-karti")).toBeVisible();
  await expect(page.getByTestId("paylas-metin")).toContainText(sifre1);
  expect(await page.getByTestId("paylas-whatsapp").getAttribute("href")).toMatch(/^https:\/\/wa\.me\/\?text=/);
  await page.getByTestId("paylas-kapat").click();
  await expect(page.getByTestId("paylas-karti")).toHaveCount(0);

  // Arama + süzgeç
  await page.goto(`/platform/kullanicilar?ara=${encodeURIComponent(TEL)}`);
  await expect(page.getByTestId("kullanici-sayisi")).toHaveText("(1)");
  await ekranKaydet(page, { path: path.join(EKRAN, "kullanicilar-1440.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await ekranKaydet(page, { path: path.join(EKRAN, "kullanicilar-390.png"), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/platform/kullanicilar?site=${idB}`);
  await expect(page.getByText(AD)).toHaveCount(0);

  // Üst arama: siteler + kullanıcılar
  await page.getByTestId("platform-arama").fill(TEL);
  await page.getByTestId("platform-arama").press("Enter");
  await expect(page).toHaveURL(/\/platform\/ara/);
  await expect(page.getByTestId("arama-kullanicilar")).toContainText(AD);

  // 2) Detay -> başka siteye taşı
  await page.getByTestId("arama-kullanicilar").getByRole("link", { name: AD }).click();
  await expect(page.getByTestId("kullanici-baslik")).toContainText(AD);
  await expect(page.getByTestId("rol-satiri")).toContainText(SITE_A);
  await ekranKaydet(page, { path: path.join(EKRAN, "kullanici-detay-1440.png"), fullPage: true });
  await page.getByTestId("rol-tasi").click();
  await page.getByTestId("hedef-site").selectOption(idB);
  await page.getByTestId("eylem-neden").fill("E2E taşıma");
  await page.getByTestId("eylem-onay").click();
  await expect(page.getByTestId("eylem-mesaj")).toContainText("taşındı");
  await expect(page.getByTestId("rol-satiri")).toContainText(SITE_B);
  await expect(page.getByTestId("rol-satiri")).not.toContainText(SITE_A);
  await page.setViewportSize({ width: 390, height: 844 });
  await ekranKaydet(page, { path: path.join(EKRAN, "kullanici-detay-390.png"), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });

  // 3) Geçici şifre
  await page.getByTestId("sifre-ver").click();
  const sifre2 = await page.getByTestId("gecici-sifre").inputValue();
  await page.getByTestId("eylem-onay").click();
  await expect(page.getByTestId("paylas-metin")).toContainText(sifre2);
  await expect(page.getByTestId("sifre-durum")).toContainText("Geçici");
  await expect(page.getByTestId("iz-listesi")).toContainText("E2E taşıma");
  await page.getByTestId("paylas-kapat").click();

  // 4) Destek modu
  await page.goto(`/platform/siteler/${idB}`);
  await page.getByTestId("destek-girisi").click();
  await expect(page).toHaveURL(/\/panel/);
  await expect(page.getByTestId("destek-seridi")).toContainText("Platform destek modu");
  await expect(page.getByTestId("destek-seridi")).toContainText(SITE_B);
  await ekranKaydet(page, { path: path.join(EKRAN, "destek-seridi-1440.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await ekranKaydet(page, { path: path.join(EKRAN, "destek-seridi-390.png") });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByTestId("destek-cik").click();
  await expect(page).toHaveURL(/\/platform$/);
  await page.goto("/panel");
  await expect(page.getByTestId("destek-seridi")).toHaveCount(0);

  // 5) Deneme sitesi: işaretle, yanlış adla reddedilir, doğru adla silinir
  await page.goto(`/platform/siteler/${idC}`);
  await expect(page.getByTestId("tehlike-bolgesi")).toHaveCount(0);
  await page.getByTestId("deneme-anahtar").click();
  await expect(page.getByTestId("tehlike-bolgesi")).toBeVisible();
  await page.getByTestId("deneme-sil-ad").fill("Yanlış ad");
  await expect(page.getByTestId("deneme-sil-dugme")).toBeDisabled();
  expect(await p.site.count({ where: { id: idC } })).toBe(1);
  await page.getByTestId("deneme-sil-ad").fill(SITE_C);
  await page.getByTestId("deneme-sil-dugme").click();
  await expect(page).toHaveURL(/\/platform\/siteler$/); // silinince site sayfası kalmaz; listeye döner
  await expect(page.getByText(SITE_C)).toHaveCount(0);
  expect(await p.site.count({ where: { id: idC } })).toBe(0);

  // 6) Pilot site deneme olarak işaretlenemez
  await p.site.update({ where: { id: idA }, data: { pilot: true } });
  await page.goto(`/platform/siteler/${idA}`);
  await expect(page.getByTestId("deneme-anahtar")).toBeDisabled();
});
