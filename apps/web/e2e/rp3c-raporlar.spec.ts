import { expect, test } from "./yardimci/test";

// RP-3c (ONAY-67 A): rapor ana sayfası 5 başlık + rol kısayolu; üst şerit; dönem dışı bandı; eski URL'ler.
const GORUNTU = "/private/tmp/claude-501/s/483147725322/scratchpad/rp3c";
const TURLER = ["gelir-gider", "mizan", "bilanco", "isletme-defteri", "butce", "tahsilat", "borclu", "yaslandirma", "cari-ekstre", "kasa-defteri", "gider", "denetim", "faaliyet"];

function konsolIzle(page: import("@playwright/test").Page) {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) hatalar.push(`console: ${m.text()}`); });
  return hatalar;
}

test("RP-3c ana sayfa: 5 başlık, rol kısayol şeridi tıklanır, menüde tek Raporlar", async ({ page }) => {
  const hatalar = konsolIzle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/raporlar");
  await expect(page.getByRole("heading", { name: "Raporlar", level: 1 })).toBeVisible();
  const basliklar = page.getByTestId("rapor-grubu");
  await expect(basliklar).toHaveCount(5);
  for (const ad of ["Gelir-Gider", "Kasa ve tahsilat", "Alacaklar", "Genel kurul paketi", "Muhasebe (ileri)"]) await expect(page.getByRole("heading", { name: ad, level: 3 })).toBeVisible();
  for (const t of TURLER) await expect(page.getByTestId(`rapor-karti-${t}`)).toBeVisible();

  const serit = page.getByTestId("rapor-kisayol");
  await expect(serit).toHaveAttribute("data-profil", "yonetici");
  await expect(page.getByTestId("rapor-kisayol-karti")).toHaveCount(5);
  for (const ad of ["Bu ay gelir-gider", "Borçlu listesi", "Kasa durumu", "Yaşlandırma", "Ay sonu paketi"]) await expect(serit.getByRole("link", { name: new RegExp(ad) })).toBeVisible();
  await page.screenshot({ path: `${GORUNTU}/01-ana-1440.png`, fullPage: true, caret: "initial" });

  // profil değiştirme: denetçi şeridi farklı
  await page.getByTestId("profil-denetci").click();
  await expect(serit).toHaveAttribute("data-profil", "denetci");
  await expect(serit.getByRole("link", { name: /Denetim raporu/ })).toBeVisible();
  await page.getByTestId("profil-muhasebeci").click();
  await expect(serit.getByRole("link", { name: /Bilanço/ })).toBeVisible();
  await page.goto("/raporlar");
  await serit.getByRole("link", { name: /Borçlu listesi/ }).click();
  await expect(page).toHaveURL(/\/raporlar\/borclu/);
  await expect(page.getByTestId("rapor-sayfasi")).toBeVisible();

  // menüde tek Raporlar maddesi
  const menu = page.getByRole("navigation", { name: "Ana menü" });
  await menu.getByRole("button", { name: /Raporlar/ }).click().catch(() => {});
  await expect(menu.getByRole("link", { name: "Raporlar" })).toHaveCount(1);
  expect(hatalar).toEqual([]);
});

test("RP-3c ana sayfa mobil 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/raporlar");
  await expect(page.getByTestId("rapor-grubu")).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.screenshot({ path: `${GORUNTU}/02-ana-390.png`, fullPage: true, caret: "initial" });
});

test("RP-3c gelir-gider: Nakit ve Doğan sütunları, tek satır sonuç, üst şerit, veri zamanı, Yenile, sekmeler", async ({ page }) => {
  test.setTimeout(90000);
  const hatalar = konsolIzle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/raporlar/gelir-gider?donem=bu-yil");
  const tablo = page.getByTestId("rapor-tablo");
  await expect(tablo.getByRole("columnheader", { name: /^Nakit/ })).toBeVisible();
  await expect(tablo.getByRole("columnheader", { name: /^Doğan \(tahakkuk/ })).toBeVisible();
  await expect(page.getByTestId("gg-sonuc")).toContainText("Nakit sonuç");
  await expect(page.getByTestId("gg-sonuc")).toContainText("Doğan sonuç");
  await expect(page.getByTestId("esas-rozeti")).toContainText(/esaslı/);
  await expect(page.getByTestId("veri-zamani")).toHaveText(/Veri: \d{2}\.\d{2}\.\d{4} \d{2}:\d{2}/);
  // sekmeler: aynı başlıktaki raporlar
  await expect(page.getByTestId("rapor-sekmeleri").getByRole("link")).toHaveCount(4);
  await expect(page.getByTestId("sekme-gelir-gider")).toHaveAttribute("aria-current", "page");
  await page.screenshot({ path: `${GORUNTU}/03-gelir-gider-1440.png`, fullPage: true, caret: "initial" });

  // Yenile
  await page.getByTestId("rapor-yenile").click();
  await expect(page.getByTestId("rapor-yenile")).toContainText("Yenilendi", { timeout: 20000 });
  await expect(page.getByTestId("veri-zamani")).toBeVisible();
  await expect(page.getByTestId("excel-indir")).toBeVisible();
  await expect(page.getByTestId("rapor-yazdir")).toBeVisible();

  // sekme değiştir: dönem korunur
  await page.getByTestId("sekme-butce").click();
  await expect(page).toHaveURL(/\/raporlar\/butce\?donem=bu-yil/);
  expect(hatalar).toEqual([]);
});

test("RP-3c dönem dışı bandı: geçmiş ay seçilince sonrasındaki kayıt uyarısı, Bu yıla geç", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/raporlar/gelir-gider?donem=ozel&baslangic=2026-01-01&bitis=2026-03-31");
  const bant = page.getByTestId("donem-disi-bandi");
  await expect(bant).toBeVisible();
  await expect(bant).toContainText(/Seçili dönemden sonra girilmiş kayıtlar var \(son: \d{2}\.\d{2}\.\d{4}\)/);
  await page.screenshot({ path: `${GORUNTU}/04-donem-disi-1440.png`, fullPage: false, caret: "initial" });
  await page.getByTestId("bu-yila-gec").click();
  await expect(page).toHaveURL(/donem=bu-yil/);
  await expect(page.getByTestId("donem-disi-bandi")).toHaveCount(0);
});

test("RP-3c eski rapor URL'leri açılır; panel ve bakiye ayrı Borç/Yaklaşan/Avans", async ({ page }) => {
  test.setTimeout(120000);
  const hatalar = konsolIzle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const t of TURLER) {
    await page.goto(`/raporlar/${t}`);
    await expect(page.getByTestId("rapor-sayfasi")).toBeVisible();
    await expect(page.getByTestId("rapor-hata")).toHaveCount(0);
    await expect(page.getByTestId("ust-serit")).toBeVisible();
  }
  await page.goto("/panel");
  await expect(page.getByText("Borç (vadesi gelmiş)")).toBeVisible();
  await expect(page.getByTestId("panel-borc-alt")).toContainText(/Yaklaşan .* Avans/);
  await expect(page.getByTestId("grafik-esas")).toContainText("Nakit esaslı");
  await page.screenshot({ path: `${GORUNTU}/05-panel-1440.png`, fullPage: true, caret: "initial" });
  await page.goto("/bakiye/B-7");
  const ozet = page.getByTestId("bakiye-ozet");
  await expect(ozet).toContainText("Borç (vadesi gelmiş)");
  await expect(ozet).toContainText("Yaklaşan");
  await expect(ozet).toContainText("Avans");
  await page.screenshot({ path: `${GORUNTU}/06-bakiye-1440.png`, fullPage: false, caret: "initial" });
  expect(hatalar).toEqual([]);
});
