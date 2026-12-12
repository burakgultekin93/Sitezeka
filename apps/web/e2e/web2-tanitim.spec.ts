// WEB-2 + F1: tanıtım sitesi, fiyat hesaplayıcı, kayıt ve e-posta girişi. ACIK_KAYIT=true ve KOK_ALAN_ADI=dokuyonetim.com ile koşar:
//   ACIK_KAYIT=true KOK_ALAN_ADI=dokuyonetim.com E2E_DB=e2e-web.db PORT=3106 NEXT_DIST_DIR=.next-e2e-web pnpm test:e2e:izole web2
import http from "node:http";
import { test, expect } from "./yardimci/test";

test.skip(process.env.ACIK_KAYIT !== "true" || !process.env.KOK_ALAN_ADI, "ACIK_KAYIT=true ve KOK_ALAN_ADI ile koşar");

const SIFRE = "Deneme-Sifre-2026x"; // sahte
const PORT = Number(process.env.PORT ?? 3000);
const benzersiz = () => `web2-${Date.now()}-${Math.floor(Math.random() * 1e6)}@ornek.test`;

function hostIle(host: string, yol: string): Promise<{ durum: number; basliklar: http.IncomingHttpHeaders; govde: string }> {
  return new Promise((coz, red) => {
    const r = http.request({ host: "localhost", port: PORT, path: yol, headers: { host } }, (y) => {
      let g = ""; y.on("data", (c) => (g += c)); y.on("end", () => coz({ durum: y.statusCode ?? 0, basliklar: y.headers, govde: g }));
    });
    r.on("error", red); r.end();
  });
}

test("kök alan: / karşılama sayfası, aranabilir; app alanı noindex ve eski davranış", async () => {
  const k = await hostIle("dokuyonetim.com", "/");
  expect(k.durum).toBe(200);
  expect(k.govde).toContain("Ay sonu, artık bir");
  expect(String(k.basliklar["x-robots-tag"])).toContain("index, follow");
  const www = await hostIle("www.dokuyonetim.com", "/");
  expect(www.durum).toBe(200);
  const rb = await hostIle("dokuyonetim.com", "/robots.txt");
  expect(rb.govde).toMatch(/Allow: \//);
  const diger = await hostIle("dokuyonetim.com", "/panel");
  expect([307, 404]).toContain(diger.durum); // UYGULAMA_URL yoksa 404, varsa uygulama alanına yönlenir
  const app = await hostIle("localhost", "/giris");
  expect(String(app.basliklar["x-robots-tag"])).toContain("noindex");
  const rbApp = await hostIle("localhost", "/robots.txt");
  expect(rbApp.govde).toMatch(/Disallow: \//);
  expect(String((await hostIle("localhost", "/")).basliklar["x-robots-tag"])).toContain("noindex");
});

test("tanıtım sayfası: bölümler, SSS akordeon, CTA bağlantıları, taşma yok (390px)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tanitim");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ay sonu, artık bir dert değil.");
  await expect(page).toHaveTitle(/Doku Yönetim \| Site ve Apartman Yönetim Yazılımı/);
  await expect(page.getByTestId("hero-katil")).toHaveAttribute("href", /\/kayit\?plan=PROFESYONEL&donem=aylik$/);
  for (const ad of ["Tanıdık geliyor mu?", "Site yönetiminin tamamı, tek yerde.", "Üç adımda başlayın.", "Verileriniz için sağlam zemin.", "Tek paket. Her şey içinde.", "Sık sorulan sorular", "Bu ay sonu farklı olsun."]) {
    await expect(page.getByRole("heading", { name: ad })).toBeAttached();
  }
  const soru = page.getByText("Deneme bitince ne olur?");
  await soru.scrollIntoViewIfNeeded();
  await soru.click();
  await expect(page.getByText("Hesabınız salt-okunur olur")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goto("/yasal/kvkk");
  await expect(page.getByTestId("yasal-baslik")).toHaveText("KVKK aydınlatma metni");
  await expect(page.getByText("Bu metin hazırlanıyor. Sorularınız için info@dokuyonetim.com")).toBeVisible();
});

test("fiyat: veritabanından gelir; aylık/yıllık geçişi ve daire hesaplayıcı", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/tanitim#fiyat");
  const karti = page.getByTestId("fiyat-karti");
  await expect(karti).toBeVisible();
  await expect(page.getByTestId("liste-fiyat")).toHaveText(/^18\s?₺$/);
  await expect(page.getByTestId("hesap-sonuc")).toContainText("100 daire");
  await expect(page.getByTestId("hesap-sonuc")).toContainText("1.665 ₺"); // 50x18 + 50x15,30
  await page.getByTestId("daire-girdi").fill("250");
  await expect(page.getByTestId("hesap-sonuc")).toContainText("3.870 ₺");
  await page.getByTestId("daire-girdi").fill("30");
  await expect(page.getByTestId("hesap-not")).toContainText("taban ücret uygulanır: 600");
  await page.getByTestId("daire-girdi").fill("100");
  await page.getByTestId("donem-yillik").click();
  await expect(page.getByTestId("liste-fiyat")).toHaveText(/^15\s?₺$/);
  await expect(page.getByTestId("hesap-sonuc")).toContainText("1.388 ₺");
  await expect(page.getByTestId("fiyat-katil")).toHaveAttribute("href", /donem=yillik$/);
  await page.getByTestId("daire-kaydirici").fill("500");
  await expect(page.getByTestId("daire-girdi")).toHaveValue("500");
});

test("hero düğmesi kayıt ekranına götürür", async ({ page }) => {
  await page.goto("/tanitim");
  await page.getByTestId("hero-katil").click();
  await expect(page).toHaveURL(/\/kayit\?plan=PROFESYONEL&donem=aylik/);
  await expect(page.getByRole("heading", { name: /gün ücretsiz başlayın/ })).toBeVisible();
});

test("kayıt: doğrulama hataları Türkçe, başarılı kayıt /kurulum'a gider", async ({ page }) => {
  await page.goto("/kayit");
  await page.getByRole("button", { name: "Hesap oluştur ve başla" }).click();
  await expect(page.getByTestId("kayit-hata")).toBeVisible();
  await expect(page.getByTestId("hata-ad")).toContainText("Adınızı");
  await expect(page.getByTestId("hata-eposta")).toContainText("Geçerli bir e-posta");
  await expect(page.getByTestId("hata-sifre")).toContainText("en az 10");
  await expect(page.getByTestId("hata-kvkkOnay")).toContainText("KVKK");
  await expect(page.getByTestId("hata-kosulOnay")).toContainText("Kullanım koşulları");
  // şifre gücü göstergesi
  await page.getByLabel("Şifre", { exact: true }).fill("abc");
  await expect(page.getByTestId("sifre-guc")).toHaveAttribute("data-puan", /^[12]$/);
  await page.getByLabel("Şifre", { exact: true }).fill(SIFRE);
  await expect(page.getByTestId("sifre-guc")).toHaveAttribute("data-puan", "4");
  // sunucu tarafı hata: zayıf ama uzun şifre (yaygın liste)
  await page.getByLabel("Ad soyad").fill("Deneme Kullanıcı");
  await page.locator("#eposta").fill(benzersiz());
  await page.getByLabel("Şifre", { exact: true }).fill("1234567890");
  await page.getByTestId("kvkk-onay").check();
  await page.getByTestId("kosul-onay").check();
  await page.getByRole("button", { name: "Hesap oluştur ve başla" }).click();
  await expect(page.getByTestId("hata-sifre")).toBeVisible();
  // başarı
  await page.getByLabel("Şifre", { exact: true }).fill(SIFRE);
  await page.getByRole("button", { name: "Hesap oluştur ve başla" }).click();
  await expect(page).toHaveURL(/\/kurulum$/, { timeout: 30000 });
});

test("e-posta ile giriş sekmesi: hatalı şifre genel hata, doğru şifre ile giriş", async ({ page, browser }) => {
  const eposta = benzersiz();
  const kayit = await page.request.post("/api/kayit", { data: { ad: "Giriş Deneme", eposta, sifre: SIFRE, kvkkOnay: true, kosulOnay: true, web_sitesi: "" } });
  expect(kayit.status()).toBe(200);
  const ctx = await browser.newContext(); // kayıt çerezi olmayan temiz oturum
  const p = await ctx.newPage();
  await p.goto("/giris");
  await expect(p.getByTestId("kayit-baglanti")).toBeVisible(); // ACIK_KAYIT açık
  await expect(p.getByTestId("giris-formu")).toBeVisible(); // varsayılan: telefon
  await p.getByTestId("sekme-eposta").click();
  await p.locator("#g-eposta").fill(eposta);
  await p.getByLabel("Şifre", { exact: true }).fill("Yanlis-Sifre-123");
  await p.getByRole("button", { name: "Giriş yap" }).click();
  await expect(p.getByTestId("eposta-giris-hata")).toContainText("E-posta veya şifre hatalı");
  await expect(p.getByTestId("sifremi-unuttum")).toContainText("destek");
  await p.getByLabel("Şifre", { exact: true }).fill(SIFRE);
  await p.getByRole("button", { name: "Giriş yap" }).click();
  await expect(p).toHaveURL(/\/kurulum$/, { timeout: 30000 });
  await ctx.close();
});
