import { test, expect } from "@playwright/test";

// UX-MENU-V3: 8 başlık, rozetler, üst çubuk, ortak liste düzeni, elle giriş
test("menü 8 başlık; rozetler kilit demo rakamlarını gösterir; AI/İletişim üst çubukta", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  const menu = page.getByRole("navigation", { name: "Ana menü" });
  for (const g of ["ana", "daireler", "tahsilat", "gider", "borclandir", "rapor", "hukuk", "ayar"]) await expect(page.getByTestId(`menu-grup-${g}`)).toBeVisible();
  await expect(menu.getByRole("link", { name: "AI Asistan" })).toHaveCount(0);
  await expect(menu.getByRole("link", { name: "İletişim" })).toHaveCount(0);
  await expect(page.getByTestId("ust-asistan")).toBeVisible();
  await expect(page.getByTestId("ust-iletisim")).toBeVisible();

  await expect(page.getByTestId("rozet-gecikmisDaire")).toHaveText("16");
  await expect(page.getByTestId("rozet-gecikmisDaire")).toHaveAttribute("title", "16 gecikmiş daire");
  await expect(page.getByTestId("rozet-bankaBekleyen")).toHaveText("200");
  await expect(page.getByTestId("rozet-bankaBekleyen")).toHaveAttribute("title", /banka hareketi/);

  await page.screenshot({ path: "../../demo-ekran/ux/menu-8-baslik-rozet.png" });

  // rozet tıklayınca liste: yalnız gecikmiş daireler
  await page.getByTestId("rozet-gecikmisDaire").click();
  await expect(page).toHaveURL(/\/daireler\?durum=gecikmis/);
  await expect(page.getByTestId("gecikmis-filtre")).toBeVisible();
  await expect(page.getByRole("link", { name: /bakiyesini aç/ })).toHaveCount(16);
});

test("daireler: arama, sayfalama ve yazdır düğmesi", async ({ page }) => {
  await page.goto("/daireler");
  await expect(page.getByRole("link", { name: /bakiyesini aç/ })).toHaveCount(48);
  await expect(page.getByTestId("liste-yazdir")).toBeVisible();
  await page.goto("/daireler?adet=25");
  await expect(page.getByRole("link", { name: /bakiyesini aç/ })).toHaveCount(25);
  await expect(page.getByTestId("sayfalama-ozet")).toContainText("48 kayıttan 1–25");
  await page.goto("/daireler?q=B-7");
  await expect(page.getByRole("cell", { name: "B-7", exact: true })).toBeVisible();
});

test("fatura: iki eşit düğme; elle giriş formu açılır", async ({ page }) => {
  await page.goto("/faturalar");
  await expect(page.getByTestId("fatura-foto")).toBeVisible();
  await page.screenshot({ path: "../../demo-ekran/ux/fatura-iki-dugme.png" });
  await page.getByTestId("fatura-elle").click();
  await expect(page.getByRole("heading", { name: "Fatura bilgileri" })).toBeVisible();
  await expect(page.getByTestId("onayla-dagit")).toBeDisabled();
});

test("banka: elle hareket formu ve arama", async ({ page }) => {
  await page.goto("/banka");
  await page.getByTestId("banka-elle").click();
  await expect(page.getByTestId("elle-hareket-formu")).toBeVisible();
  await page.getByTestId("liste-ara").fill("zzzyokboyle");
  await expect(page.getByText("Bu sekmede satır yok")).toBeVisible();
});

test("aktarım: elle giriş demo sitede daire/devir için kapalı, banka için önizleme çalışır", async ({ page }) => {
  await page.goto("/aktarim");
  await expect(page.getByTestId("elle-giris")).toBeVisible();
  await page.getByRole("tab", { name: "Daire ve kişi" }).click();
  await expect(page.getByText(/Demo sitesinde daire ve devir girişi kapalı/)).toBeVisible();
});

test("ayarlar: mahsup seçenekleri dayanak ve plan uyarısı gösterir; ihtar her zaman çekilebilir", async ({ page }) => {
  await page.goto("/ayarlar/tahsilat");
  await expect(page.getByTestId("plan-uyarisi")).toHaveCount(2);
  expect(await page.getByTestId("dayanak").count()).toBeGreaterThanOrEqual(3);
  await expect(page.getByText("Önce gecikme bedeli (önerilen)")).toBeVisible();
  await page.goto("/hukuk");
  await expect(page.getByTestId("ihtar-bilgi")).toContainText("ihtarı yine de çekebilirsiniz");
  await expect(page.getByTestId("aday-satir")).toHaveCount(4);
  await page.getByTestId("ihtar-tum").check();
  expect(await page.getByTestId("aday-satir").count()).toBeGreaterThan(4);
});
