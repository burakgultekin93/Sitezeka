import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";
import type { Browser, Page } from "@playwright/test";

// UM-1: üst menü (yatay, açılır alt sekmeli). Demo site varsayılanı Sol (gerileme yok); kullanıcı Üst seçince sunucuda kalır.
const EKRAN = "../../demo-ekran/um1";
const GRUPLAR = ["ana", "daireler", "tahsilat", "gider", "borclandir", "rapor", "hukuk", "ayar"];

/** Oturumsuz demo ziyaretçide tercihi tarayıcı önbelleğiyle Üst yapar (sayfa yüklenmeden önce). */
async function ustModu(page: Page, tema?: string) {
  await page.addInitScript((t) => {
    window.localStorage.setItem("sz-menu-konumu", "UST");
    if (t) window.localStorage.setItem("sz-tema", t);
  }, tema ?? "");
}
const baslik = (page: Page, id: string) => page.getByTestId(`ust-menu-baslik-${id}`);
const panel = (page: Page) => page.getByTestId("ust-menu-panel");

async function yoneticiGiris(page: Page) {
  await page.goto("/giris");
  await page.getByRole("button", { name: /Yönetici/ }).first().click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}
async function yeniOturum(browser: Browser) {
  const ctx = await browser.newContext({ baseURL: `http://localhost:${process.env.PORT ?? "3000"}`, locale: "tr-TR", timezoneId: "Europe/Istanbul", viewport: { width: 1440, height: 900 } });
  return { ctx, page: await ctx.newPage() };
}

test("Sol mod gerilemesi: demo sitede varsayılan Sol; üst menü yok, sol menü ve 8 başlık aynen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await expect(page.getByTestId("yan-menu")).toBeVisible();
  await expect(page.getByTestId("ust-menu")).toHaveCount(0);
  for (const g of GRUPLAR) await expect(page.getByTestId(`menu-grup-${g}`)).toBeVisible();
  await expect(page.getByTestId("rozet-gecikmisDaire")).toHaveText("16");
  await expect(page.getByTestId("menu-konumu-uste-tasi")).toBeVisible();
  await expect(page.getByTestId("menu-konumu-sola-tasi")).toHaveCount(0);
  await page.waitForTimeout(350); // açılış animasyonu bitsin
  await ekranKaydet(page, { path: `${EKRAN}/07-sol-modu-1440.png` });
});

test("anahtar: Üst'e geçince sol menü kalkar, şerit gelir; yeniden yüklemede korunur; Sol'a dönülür", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await page.getByTestId("menu-konumu-uste-tasi").click();
  await expect(page.getByTestId("yan-menu")).toHaveCount(0);
  await expect(page.getByTestId("ust-menu")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Ana menü" })).toHaveCount(1);
  await page.reload();
  await expect(page.getByTestId("ust-menu")).toBeVisible(); // tarayıcı önbelleği (oturumsuz demo)
  await expect(page.getByTestId("menu-konumu-sola-tasi")).toBeVisible();
  await page.getByTestId("menu-konumu-sola-tasi").click();
  await expect(page.getByTestId("yan-menu")).toBeVisible();
  await expect(page.getByTestId("ust-menu")).toHaveCount(0);
});

test("görünüm: 1440 ve 1280 kapalı, 1440 panel açık; 8 başlık sığar", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  for (const g of GRUPLAR) await expect(baslik(page, g)).toBeVisible();
  await expect(page.getByTestId("ust-menu-daha-fazla")).toHaveCount(0);
  await expect(baslik(page, "ana")).toHaveAttribute("data-aktif", "true");
  await expect(page.getByTestId("rozet-gecikmisDaire")).toHaveText("16");
  await page.waitForTimeout(350); // açılış animasyonu bitsin
  await ekranKaydet(page, { path: `${EKRAN}/01-ust-1440-kapali.png` });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  await expect(baslik(page, "ana")).toBeVisible();
  await expect(baslik(page, "ayar")).toBeVisible();
  await expect(page.getByTestId("ust-menu-daha-fazla")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await page.waitForTimeout(350); // açılış animasyonu bitsin
  await ekranKaydet(page, { path: `${EKRAN}/02-ust-1280-kapali.png` });
  await page.setViewportSize({ width: 1440, height: 900 });
  await baslik(page, "tahsilat").click();
  await expect(panel(page)).toBeVisible();
  await page.waitForTimeout(350); // açılış animasyonu bitsin
  await ekranKaydet(page, { path: `${EKRAN}/03-panel-acik-tahsilat.png` });
});

test("hover: açılır, çaprazlama panele giderken kapanmaz, dışarıda 200 ms sonra kapanır, komşuya anında geçer", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await baslik(page, "tahsilat").hover();
  await expect(panel(page)).toBeVisible();
  await expect(baslik(page, "tahsilat")).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("link", { name: /Kasa ve banka/ })).toBeVisible();
  await expect(panel(page).getByText("Gelen ödemeyi kaydedin")).toBeVisible(); // açıklama satırı
  // başlıktan panele çaprazlama (araya adım koyarak) kapanmaz
  const b = (await baslik(page, "tahsilat").boundingBox())!;
  const p = (await panel(page).boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height - 2);
  await page.mouse.move(p.x + 40, p.y + 30, { steps: 6 });
  await page.waitForTimeout(350);
  await expect(panel(page)).toBeVisible();
  // dışarı çık: hemen kapanmaz (gecikme), sonra kapanır
  await page.mouse.move(700, 600);
  await page.waitForTimeout(60);
  await expect(panel(page)).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
  // komşu başlığa geçiş: bir panel açıkken diğer başlık anında açılır
  await baslik(page, "gider").hover();
  await expect(panel(page)).toHaveAttribute("data-grup", "gider");
  await baslik(page, "daireler").hover();
  await expect(panel(page)).toHaveCount(1);
  await expect(panel(page)).toHaveAttribute("data-grup", "daireler");
  await page.mouse.move(700, 600);
  await expect(panel(page)).toHaveCount(0);
});

test("tıklama: aç/kapa, dışarı tıklama kapatır, Esc kapatır ve odağı başlığa döndürür; hover sonrası tıklama sabitler", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await baslik(page, "gider").click();
  await expect(panel(page)).toBeVisible();
  await baslik(page, "gider").click();
  await expect(panel(page)).toHaveCount(0);
  await baslik(page, "gider").click();
  await expect(panel(page)).toBeVisible();
  await page.mouse.click(700, 700);
  await expect(panel(page)).toHaveCount(0);
  // tıklamayla açılan panel fare ayrılınca kapanmaz (sabit)
  await baslik(page, "daireler").click();
  await page.mouse.move(700, 600);
  await page.waitForTimeout(450);
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  // Esc odağı başlığa döndürür
  await baslik(page, "daireler").focus();
  await page.keyboard.press("Enter");
  await expect(baslik(page, "daireler")).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(baslik(page, "daireler")).toBeFocused();
  await expect(baslik(page, "daireler")).toHaveAttribute("aria-expanded", "false");
  // bir bağlantıya tıklayınca gider ve panel kapanır
  await baslik(page, "daireler").click();
  await panel(page).getByRole("link", { name: /Bakiyeler/ }).click();
  await expect(page).toHaveURL(/\/bakiye/);
  await expect(panel(page)).toHaveCount(0);
  await expect(baslik(page, "daireler")).toHaveAttribute("data-aktif", "true");
});

test("klavye: Tab, Enter, oklar, Home/End, Sol/Sağ, Esc; aria-expanded doğru; odak halkası görünür", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await baslik(page, "ana").focus();
  await page.keyboard.press("Tab");
  await expect(baslik(page, "daireler")).toBeFocused();
  await page.waitForTimeout(350); // açılış animasyonu bitsin
  await ekranKaydet(page, { path: `${EKRAN}/05a-klavye-baslik-odagi.png` });
  await page.keyboard.press("Enter");
  await expect(baslik(page, "daireler")).toHaveAttribute("aria-expanded", "true");
  await expect(panel(page).getByRole("link").first()).toBeFocused(); // Enter: odak ilk maddeye geçer
  await page.keyboard.press("ArrowDown");
  await expect(panel(page).getByRole("link").nth(1)).toBeFocused();
  await page.waitForTimeout(350); // açılış animasyonu bitsin
  await ekranKaydet(page, { path: `${EKRAN}/05b-klavye-madde-odagi.png` });
  await page.keyboard.press("End");
  await expect(panel(page).getByRole("link").last()).toBeFocused();
  await page.keyboard.press("Home");
  await expect(panel(page).getByRole("link").first()).toBeFocused();
  // Sağ ok: komşu başlık, panel açık kalır (komşunun paneli)
  await page.keyboard.press("ArrowRight");
  await expect(baslik(page, "tahsilat")).toBeFocused();
  await expect(baslik(page, "tahsilat")).toHaveAttribute("aria-expanded", "true");
  await expect(baslik(page, "daireler")).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("ArrowLeft");
  await expect(baslik(page, "daireler")).toBeFocused();
  // Tab paneldeki maddelerden geçer, panelden çıkınca panel kapanır
  await page.keyboard.press("Escape");
  await page.keyboard.press("Enter");
  const adet = await panel(page).getByRole("link").count();
  for (let i = 0; i < adet; i++) await page.keyboard.press("Tab");
  await expect(baslik(page, "tahsilat")).toBeFocused();
  await expect(baslik(page, "daireler")).toHaveAttribute("aria-expanded", "false");
  // Yukarı ok başlıkta son maddeye gider
  await baslik(page, "gider").focus();
  await page.keyboard.press("ArrowUp");
  await expect(panel(page).getByRole("link").last()).toBeFocused();
  // odak halkası: başlıkta görünür çerçeve
  await baslik(page, "gider").focus();
  await page.keyboard.press("Escape");
  const halka = await baslik(page, "gider").evaluate((el) => getComputedStyle(el).boxShadow);
  expect(halka).not.toBe("none");
});

test("rozet: başlıkta grup rozeti, panelde uyarı satırı ve madde rozeti; uyarı bağlantısı listeyi açar", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await expect(page.getByTestId("rozet-gecikmisDaire")).toHaveAttribute("title", "16 gecikmiş daire");
  await expect(page.getByTestId("rozet-tahsilatEylem")).toHaveText("3");
  await baslik(page, "tahsilat").click();
  await expect(page.getByTestId("rozet-uyari-tahsilatEylem")).toContainText("onay bekleyen ödeme bildirimi");
  await expect(panel(page).getByTestId("rozet-bildirimBekleyen")).toHaveText("3");
  await page.waitForTimeout(350); // açılış animasyonu bitsin
  await ekranKaydet(page, { path: `${EKRAN}/04-rozetli-panel.png` });
  await page.keyboard.press("Escape");
  await baslik(page, "daireler").click();
  await page.getByTestId("rozet-uyari-gecikmisDaire").click();
  await expect(page).toHaveURL(/\/daireler\?durum=gecikmis/);
  await expect(page.getByTestId("gecikmis-filtre")).toBeVisible();
});

test("aktif sayfa: alt sayfada doğru başlık ve madde işaretli (aria-current)", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tahsilat/bildirimler");
  await expect(baslik(page, "tahsilat")).toHaveAttribute("data-aktif", "true");
  await expect(baslik(page, "daireler")).toHaveAttribute("data-aktif", "false");
  await baslik(page, "tahsilat").click();
  await expect(panel(page).getByRole("link", { name: /Ödeme bildirimleri/ })).toHaveAttribute("aria-current", "page");
  await expect(panel(page).locator("a[aria-current=page]")).toHaveCount(1);
});

test("temalar: lacivert ve gece temalarında şerit ve panel okunur", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  for (const tema of ["lacivert", "gece"]) {
    await page.evaluate((tt) => { document.documentElement.setAttribute("data-tema", tt); }, tema);
    await baslik(page, "gider").click();
    await expect(panel(page)).toBeVisible();
    await page.waitForTimeout(350); // açılış animasyonu bitsin
    await ekranKaydet(page, { path: `${EKRAN}/08-tema-${tema}.png` });
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
  }
});

test("sığmama: 1100 px'te en sağdakiler 'Daha fazla' altına taşınır (en az 5 başlık görünür)", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto("/panel");
  await expect(page.getByTestId("ust-menu-daha-fazla")).toBeVisible();
  const gorunen = await page.locator('[data-testid^="ust-menu-baslik-"]').count();
  expect(gorunen).toBeGreaterThanOrEqual(5);
  expect(gorunen).toBeLessThan(8);
  await page.getByTestId("ust-menu-daha-fazla").click();
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).getByRole("link", { name: /Yeni site kur|Genel Kurul|Ayarlar/ }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await page.waitForTimeout(350); // açılış animasyonu bitsin
  await ekranKaydet(page, { path: `${EKRAN}/06-daha-fazla-1100.png` });
});

test("mobil: tercih Üst olsa da çekmece menü aynen çalışır, şerit yok, taşma yok", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/panel");
  await expect(page.getByTestId("ust-menu-seridi")).toBeHidden();
  await expect(page.getByTestId("menu-konumu-sola-tasi")).toBeHidden();
  await page.getByRole("button", { name: "Menüyü aç" }).click();
  await expect(page.getByTestId("mobil-menu")).toBeVisible();
  for (const g of GRUPLAR) await expect(page.getByTestId("mobil-menu").getByTestId(`menu-grup-${g}`)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});

test("yazdırma: şerit ve anahtar yazdırmada gizli", async ({ page }) => {
  await ustModu(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await expect(page.getByTestId("ust-menu")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("ust-menu")).toBeHidden();
});

test("sunucuda kalıcı: giriş yapan kullanıcının tercihi başka tarayıcıda da geçerli; kullanıcı Sol'a dönünce yine kalıcı", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await yoneticiGiris(page);
  await expect(page.getByTestId("yan-menu")).toBeVisible(); // demo site varsayılanı Sol
  await page.getByTestId("menu-konumu-uste-tasi").click();
  await expect(page.getByTestId("ust-menu")).toBeVisible();
  await page.waitForTimeout(1200); // sunucu kaydı tamamlansın
  // temiz tarayıcı (localStorage yok): aynı kullanıcı -> Üst
  const b = await yeniOturum(browser);
  await yoneticiGiris(b.page);
  await expect(b.page.getByTestId("ust-menu")).toBeVisible();
  await expect(b.page.getByTestId("yan-menu")).toHaveCount(0);
  await b.page.getByTestId("menu-konumu-sola-tasi").click();
  await expect(b.page.getByTestId("yan-menu")).toBeVisible();
  await b.page.waitForTimeout(1200);
  await b.ctx.close();
  // ilk tarayıcıda yenileyince sunucudaki Sol gelir
  await page.reload();
  await expect(page.getByTestId("yan-menu")).toBeVisible();
  await expect(page.getByTestId("ust-menu")).toHaveCount(0);
});
