// Ticari sürüm B6+F3: platform yönetici girişi (e-posta+şifre+TOTP) ve paneli. Yetkisiz herkes 404.
// Çalıştırma: OTURUM_GIZLI=e2e-platform-gizli-0123456789 pnpm test:e2e:izole f3-platform   (OTURUM_GIZLI olmadan platform girişi kapalıdır -> atlanır)
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { expect as temelExpect, test } from "./yardimci/test";
import { e2eSiteleriniSil } from "./yardimci/site-sil";
import { platformYoneticiOlustur } from "../../../scripts/platform-yonetici";
import { totpUret } from "../src/lib/platform/totp";

// next dev soğuk derlemesi (platform sayfaları ilk yetkili ziyarette derlenir) için uzun zaman aşımları.
const expect = temelExpect.configure({ timeout: 60_000 });
test.use({ navigationTimeout: 90_000 });
test.setTimeout(240_000);
test.skip(!process.env.OTURUM_GIZLI || process.env.OTURUM_GIZLI.length < 16, "OTURUM_GIZLI ile koşar");

const SIFRE = "Platform-E2E-Sifre-2026x";
const EPOSTA = "e2e-platform@ornek.test";
const SITE_AD = `E2E-F3 Platform Sitesi ${Date.now()}`;
let totpSir = "";
let siteId = "";
let p: PrismaClient;

test.beforeAll(async () => {
  const url = process.env.DATABASE_URL?.startsWith("file:") ? path.resolve(process.cwd(), "../../prisma", process.env.DATABASE_URL.slice(5)) : path.resolve(process.cwd(), "../../prisma/dev.db");
  p = new PrismaClient({ datasourceUrl: `file:${url}` });
  await p.platformYonetici.deleteMany({}); // taze izole DB; önceki koşudan kalan yönetici varsa temizle
  await p.kullanici.deleteMany({ where: { girisEposta: { in: [EPOSTA, "e2e-f3-yonetici@ornek.test"] } } });
  totpSir = (await platformYoneticiOlustur(p, { eposta: EPOSTA, ad: "E2E Platform (sahte)", sifre: SIFRE })).totpSir;
  const yon = await p.kullanici.create({ data: { ad: "E2E Site Yönetici (sahte)", girisEposta: "e2e-f3-yonetici@ornek.test" } });
  const site = await p.site.create({ data: { ad: SITE_AD, il: "İzmir", ilce: "Karşıyaka" } });
  siteId = site.id;
  const a = await p.abonelik.create({ data: { siteId, planKodu: "PROFESYONEL", durum: "DENEME", denemeBitis: new Date(Date.now() + 10 * 86_400_000), daireSayisiFiyatlanan: 3 } });
  const blok = await p.blok.create({ data: { siteId, ad: "A" } });
  await p.daire.createMany({ data: [1, 2, 3].map((n) => ({ siteId, blokId: blok.id, no: String(n), m2: 0, kisiSayisi: 1, arsaPayi: 1, arsaPayiPayda: 3 })) });
  await p.kullaniciRol.create({ data: { kullaniciId: yon.id, siteId, rol: "YONETICI" } });
  await p.odemeKaydi.create({ data: { siteId, abonelikId: a.id, tutarKurus: 60000, dekontNo: "E2E-DK-1" } });
});
test.afterAll(async () => {
  await e2eSiteleriniSil();
  await p.$disconnect();
});

async function girisYap(page: import("@playwright/test").Page, kod = totpUret(totpSir)) {
  await page.goto("/platform/giris", { waitUntil: "networkidle" }); // hidrasyon bitmeden gönderilirse form GET ile gider (yük altında kararsızlık)
  await page.getByLabel("E-posta").fill(EPOSTA);
  await page.getByLabel("Şifre").fill(SIFRE);
  await page.getByLabel(/Doğrulama kodu/).fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
}

test("yetkisiz herkes 404; giriş sayfası açık", async ({ page, request }) => {
  for (const yol of ["/platform", "/platform/siteler", "/platform/odemeler", `/platform/siteler/${siteId}`]) {
    const r = await request.get(yol);
    expect(r.status(), yol).toBe(404);
  }
  // /api/platform/cikis kasıtlı olarak oturumsuz 303 -> /platform/giris (e6dc853); diğer platform yolları 404.
  const cikis = await request.post("/api/platform/cikis", { maxRedirects: 0 });
  expect(cikis.status()).toBe(303);
  expect(cikis.headers()["location"] ?? "").toContain("/platform/giris");
  // Soğuk derleme ısıtma: giriş uç noktası ilk kez derlenirken UI testi zaman aşımına düşmesin (yük altında kararsızlık).
  const isit = await request.post("/api/platform/giris", { data: { eposta: "isit@ornek.test", sifre: "x", kod: "000000" }, timeout: 150_000 });
  expect([401, 429]).toContain(isit.status());
  const g = await page.goto("/platform/giris");
  expect(g?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Platform girişi" })).toBeVisible();
});

test("hatalı TOTP genel hata verir; doğru kodla giriş + özet + çıkış", async ({ page, context }) => {
  await context.clearCookies();
  await girisYap(page, "000000");
  await expect(page.getByTestId("platform-giris-hata")).toHaveText("Giriş bilgileri hatalı.");
  await girisYap(page);
  await expect(page).toHaveURL(/\/platform$/);
  await expect(page.getByRole("heading", { name: "Özet" })).toBeVisible();
  expect(Number(await page.getByTestId("ozet-toplam").innerText())).toBeGreaterThanOrEqual(2);
  await expect(page.getByTestId("ozet-bekleyen")).toHaveText("1");
  // site oturum çerezinden bağımsız: yalnız sz_platform
  const adlar = (await context.cookies()).map((c) => c.name);
  expect(adlar).toContain("sz_platform"); expect(adlar).not.toContain("sz_oturum");
  const c = (await context.cookies()).find((x) => x.name === "sz_platform")!;
  expect(c.httpOnly).toBe(true);
  await page.getByTestId("platform-cikis").click();
  await expect(page).toHaveURL(/\/platform\/giris/);
  expect((await page.request.get("/platform")).status()).toBe(404);
});

test("site listesi, detay, uzat/askıya al/aç (neden zorunlu), ödeme reddet + onayla", async ({ page, context }) => {
  await context.clearCookies();
  await page.setViewportSize({ width: 1280, height: 900 });
  await girisYap(page);
  await expect(page).toHaveURL(/\/platform$/);

  // Liste
  await page.goto("/platform/siteler");
  const satir = page.getByTestId("site-satiri").filter({ hasText: SITE_AD });
  await expect(satir).toContainText("İzmir / Karşıyaka");
  await expect(satir).toContainText("e2e-f3-yonetici@ornek.test");
  await expect(satir).toContainText("Deneme");
  await expect(satir).toContainText("ödeme bekliyor");
  await satir.getByRole("link", { name: SITE_AD }).click();

  // Detay
  await expect(page.getByTestId("site-baslik")).toContainText(SITE_AD);
  await expect(page.getByTestId("oneri")).toContainText("600,00");
  // Neden zorunlu
  await page.getByTestId("uzat-gun").fill("7");
  await page.getByTestId("uzat").click();
  await expect(page.getByTestId("platform-eylem-sonuc")).toContainText("Neden yazmak zorunlu");
  await page.getByTestId("uzat-neden").fill("E2E uzatma");
  await page.getByTestId("uzat").click();
  await expect(page.getByTestId("platform-eylem-sonuc")).toContainText("Deneme uzatıldı");
  await expect(page.getByTestId("gecmis")).toContainText("Deneme uzatıldı — +7 gün · E2E uzatma");

  // Askıya al / yeniden aç
  await page.getByTestId("aski-neden").fill("E2E askı");
  await page.getByTestId("askiya-al").click();
  await expect(page.getByTestId("site-baslik")).toContainText("Askıda");
  await page.getByTestId("aski-neden").fill("E2E aç");
  await page.getByTestId("yeniden-ac").click();
  await expect(page.getByTestId("site-baslik")).toContainText("Deneme");

  // Ödeme: önce reddetmeyi dene (nedensiz -> hata)
  await page.goto("/platform/odemeler");
  const kart = page.getByTestId("odeme-karti").filter({ hasText: SITE_AD });
  await expect(kart.getByTestId("odeme-tutar")).toContainText("600,00");
  await expect(kart.getByTestId("odeme-oneri")).toContainText("Aylık 600,00");
  await kart.getByTestId("odeme-reddet").click();
  await expect(kart.getByTestId("platform-eylem-sonuc")).toContainText("Neden");
  // Onayla (aylık)
  await kart.getByTestId("odeme-onayla").click();
  await expect(page.getByTestId("odeme-karti").filter({ hasText: SITE_AD })).toHaveCount(0);
  await page.goto(`/platform/siteler/${siteId}`);
  await expect(page.getByTestId("site-baslik")).toContainText("Aktif");
  await expect(page.getByTestId("abonelik-donem-bitis")).not.toHaveText("—");
  await expect(page.getByTestId("gecmis")).toContainText("Ödeme onaylandı");
  const dbOdeme = await p.odemeKaydi.findFirstOrThrow({ where: { siteId } });
  expect(dbOdeme.durum).toBe("ONAYLANDI");
  const izler = await p.platformIzi.findMany({ where: { hedefSiteId: siteId }, select: { eylem: true } });
  expect(izler.map((i) => i.eylem).sort()).toEqual(["ASKIYA_AL", "DENEME_UZAT", "ODEME_ONAY", "YENIDEN_AC"]);
});

test("mobilde site listesi kart olarak okunur", async ({ page, context }) => {
  await context.clearCookies();
  await page.setViewportSize({ width: 390, height: 844 });
  await girisYap(page);
  await expect(page).toHaveURL(/\/platform$/);
  await page.goto("/platform/siteler");
  await expect(page.getByTestId("site-tablosu")).toBeHidden();
  const kart = page.locator("div.md\\:hidden a", { hasText: SITE_AD });
  await expect(kart).toBeVisible();
  await expect(kart).toContainText("3 daire");
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(tasma, "yatay taşma yok").toBe(false);
});

test("B7 özel yetkiler: onay penceresi, site adı, faturalanan daire (yan yana), indirim -> tutar önerisi", async ({ page, context }) => {
  await context.clearCookies();
  await page.setViewportSize({ width: 1280, height: 900 });
  await girisYap(page);
  await expect(page).toHaveURL(/\/platform$/);
  await page.goto(`/platform/siteler/${siteId}`);
  const bolum = page.getByTestId("ozel-yetkiler");
  await expect(bolum).toBeVisible();
  const onayla = async () => { await expect(page.getByTestId("ozel-onay-pencere")).toBeVisible(); await page.getByTestId("ozel-onay-evet").click(); };

  // Ad: önce nedensiz (onay penceresi açılır, sunucu reddeder), sonra vazgeç, sonra onayla
  const yeniAd = `${SITE_AD} Yeni`;
  await page.getByTestId("ad-yeni").fill(yeniAd);
  await page.getByTestId("ad-degistir").click();
  await expect(page.getByTestId("ozel-onay-ozet")).toContainText(yeniAd);
  await onayla();
  await expect(page.getByTestId("ozel-sonuc")).toContainText("Neden yazmak zorunlu");
  await page.getByTestId("ad-neden").fill("E2E ad düzeltme");
  await page.getByTestId("ad-degistir").click();
  await page.getByTestId("ozel-onay-vazgec").click();
  expect((await p.site.findUniqueOrThrow({ where: { id: siteId } })).ad, "vazgeçince değişmez").toBe(SITE_AD);
  await page.getByTestId("ad-degistir").click();
  await onayla();
  await expect(page.getByTestId("site-baslik")).toContainText(yeniAd);

  // Faturalanan daire: gerçek 3, faturalanan 50 yan yana; gerçek daire kayıtları değişmez; öneri 50 x 18 = 900 TL
  await page.getByTestId("fatura-sayi").fill("50");
  await page.getByTestId("fatura-neden").fill("E2E toplu anlaşma");
  await page.getByTestId("fatura-ayarla").click();
  await onayla();
  await expect(page.getByTestId("daire-yanyana")).toContainText("Gerçek: 3");
  await expect(page.getByTestId("daire-yanyana")).toContainText("Faturalanan: 50");
  await expect(page.getByTestId("fatura-daire")).toContainText("3 / 50");
  await expect(page.getByTestId("oneri")).toContainText("Aylık 900,00");
  expect(await p.daire.count({ where: { siteId } })).toBe(3);

  // İndirim %10 -> 810 TL; kaldır -> 900 TL
  await page.getByTestId("indirim-deger").fill("10");
  await page.getByTestId("indirim-aciklama").fill("E2E anlaşma indirimi");
  await page.getByTestId("indirim-neden").fill("E2E indirim");
  await page.getByTestId("indirim-tanimla").click();
  await onayla();
  await expect(page.getByTestId("indirim-aktif")).toContainText("%10");
  await expect(page.getByTestId("oneri")).toContainText("Aylık 810,00");
  await page.getByTestId("indirim-kaldir-neden").fill("E2E bitti");
  await page.getByTestId("indirim-kaldir").click();
  await onayla();
  await expect(page.getByTestId("oneri")).toContainText("Aylık 900,00");

  const izler = (await p.platformIzi.findMany({ where: { hedefSiteId: siteId }, select: { eylem: true } })).map((i) => i.eylem);
  for (const e of ["SITE_AD_DEGISTIR", "FATURA_DAIRE_AYARLA", "INDIRIM_TANIMLA", "INDIRIM_KALDIR"]) expect(izler).toContain(e);
  expect(await p.denetimIzi.count({ where: { siteId, kullanici: "Platform yönetimi", tablo: { in: ["Site", "SiteIndirim", "Abonelik"] } } })).toBeGreaterThanOrEqual(4);
  expect(await p.siteIndirim.count({ where: { siteId } }), "indirim silinmedi, pasifleşti").toBe(1);

  // Fiyatlar sayfası açılır, özel yetkiler bölümü var
  await page.goto("/platform/fiyatlar");
  await expect(page.getByRole("heading", { name: "Özel yetkiler" })).toBeVisible();
  await expect(page.getByTestId("fiyat-satiri").first()).toBeVisible();
});
