import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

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
  // MN-1v: grup rozeti "eylem gerektiren" iştir (onay bekleyen ödeme bildirimi); eşleşmeyi bekleyen banka satırı artık menü rozeti değil.
  await expect(page.getByTestId("rozet-tahsilatEylem")).toHaveText("3");
  await expect(page.getByTestId("rozet-tahsilatEylem")).toHaveAttribute("title", /ödeme bildirimi/);

  await ekranKaydet(page, { path: "../../demo-ekran/ux/menu-8-baslik-rozet.png" });

  // Akordeon: başlığa tıklayınca alt maddeler altında açılır, öteki başlık kapanır
  const tahsilatBaslik = menu.getByRole("button", { name: "Tahsilat ve Kasa" });
  await expect(tahsilatBaslik).toHaveAttribute("aria-expanded", "false");
  await expect(menu.getByRole("link", { name: "Kasa ve banka" })).toHaveCount(0);
  await tahsilatBaslik.click();
  await expect(tahsilatBaslik).toHaveAttribute("aria-expanded", "true");
  await expect(menu.getByRole("link", { name: "Kasa ve banka" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Gösterge Paneli" })).toHaveCount(0);
  await tahsilatBaslik.click();
  await expect(menu.getByRole("link", { name: "Kasa ve banka" })).toHaveCount(0);

  // rozet tıklayınca liste: yalnız gecikmiş daireler
  await page.getByTestId("rozet-gecikmisDaire").click();
  await expect(page).toHaveURL(/\/daireler\?durum=gecikmis/);
  await expect(page.getByTestId("gecikmis-filtre")).toBeVisible();
  await expect(page.getByRole("link", { name: /bakiyesini aç/ })).toHaveCount(16);
});

test("daireler: arama, sayfalama ve yazdır düğmesi", async ({ page }) => {
  await page.goto("/daireler");
  await expect(page.getByRole("link", { name: /bakiyesini aç/ })).toHaveCount(48);
  await page.getByTestId("islemler").click();
  await expect(page.getByTestId("islem-tum-yazdir")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/daireler?adet=25");
  await expect(page.getByRole("link", { name: /bakiyesini aç/ })).toHaveCount(25);
  await expect(page.getByTestId("sayfalama-ozet")).toContainText("48 kayıttan 1–25");
  await page.goto("/daireler?q=B-7");
  await expect(page.getByRole("cell", { name: "B-7", exact: true })).toBeVisible();
});

test("fatura: iki eşit düğme; elle giriş formu açılır", async ({ page }) => {
  await page.goto("/faturalar");
  await expect(page.getByTestId("fatura-foto")).toBeVisible();
  await ekranKaydet(page, { path: "../../demo-ekran/ux/fatura-iki-dugme.png" });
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

test("mobil (375px): hamburger menü açılır, kayar, seçim/dış tık/Esc ile kapanır", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/panel");
  const ac = page.getByRole("button", { name: "Menüyü aç" });
  const menu = page.getByTestId("mobil-menu");

  await ac.click();
  await expect(menu).toBeVisible();
  await expect(ac).toHaveAttribute("aria-expanded", "true");
  // Arka sayfa kilitli
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");

  // Akordeon: son başlığı (Ayarlar) aç; kaydırma alanı en alta iner, son madde görünür/tıklanır olur
  await menu.getByRole("button", { name: "Ayarlar" }).click();
  const kaydir = page.getByTestId("mobil-menu-kaydir");
  await kaydir.evaluate((e) => e.scrollTo(0, e.scrollHeight));
  const son = menu.getByRole("navigation").getByRole("link").last();
  await expect(son).toHaveText("Yeni site kur");
  const hedef = await son.getAttribute("href");
  await expect(son).toBeInViewport();
  await page.waitForTimeout(300); // açılış animasyonu bitsin
  await ekranKaydet(page, { path: "../../demo-ekran/ux/mobil-menu-kaydirilmis.png" });

  // Madde seçilince kapanır ve sayfaya gider
  await son.click();
  await expect(page).toHaveURL(new RegExp(hedef!.replace(/[?]/g, "\\?")));
  await expect(menu).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");

  // Dışına (karartmaya) tıklayınca kapanır
  await ac.click();
  await expect(menu).toBeVisible();
  await page.mouse.click(360, 400);
  await expect(menu).toHaveCount(0);

  // Esc ile kapanır
  await ac.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
});

test("tema seçici: tema değişir, sayfa yenilenince hatırlanır", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await page.getByTestId("tema-secici").click();
  await expect(page.getByTestId("tema-listesi")).toBeVisible();
  await page.getByTestId("tema-mor").click();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "mor");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "mor");
  await page.getByTestId("tema-secici").click();
  await page.getByTestId("tema-deniz").click();
  await expect(page.locator("html")).not.toHaveAttribute("data-tema", /.+/);
});

test("menü: yeni sayfalar doğru başlık altında; ödeme bildirimi rozeti 3", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  const menu = page.getByRole("navigation", { name: "Ana menü" });
  const beklenen: Record<string, [string, string][]> = {
    "Ana Sayfa": [["Ay sonu paketi", "/ay-sonu"]],
    "Tahsilat ve Kasa": [["Ödeme bildirimleri", "/tahsilat/bildirimler"]],
    "Gider ve Faturalar": [["Ödeme talimatı", "/talimat"]],
    "Borçlandır": [["İleri tarihli borçlar", "/ileri-tarihli"]],
    "Hukuk ve Genel Kurul": [["Bilgi bankası", "/hukuk/bilgi-bankasi"], ["İcra dosyaları", "/hukuk/icra-dosyalari"], ["Adres etiketi", "/hukuk/adres-etiketi"]],
    "Ayarlar": [["KVKK", "/ayarlar/kvkk"], ["Sakin davetleri", "/ayarlar/davet"], ["Sakine açık belgeler", "/ayarlar/belgeler"]],
  };
  for (const [baslik, maddeler] of Object.entries(beklenen)) {
    const b = menu.getByRole("button", { name: baslik });
    if ((await b.getAttribute("aria-expanded")) !== "true") await b.click();
    for (const [ad, href] of maddeler) await expect(menu.locator(`a[href="${href}"]`)).toContainText(ad);
  }
  await menu.getByRole("button", { name: "Tahsilat ve Kasa" }).click();
  await expect(page.getByTestId("rozet-bildirimBekleyen")).toHaveText("3");
  await menu.locator('a[href="/tahsilat/bildirimler"]').click();
  await expect(page).toHaveURL(/\/tahsilat\/bildirimler/);
  await expect(menu.locator('a[href="/tahsilat/bildirimler"]')).toHaveAttribute("aria-current", "page");
  await expect(menu.locator('a[href="/tahsilat"]')).not.toHaveAttribute("aria-current", "page");
});
