import { test, expect } from "./yardimci/test";
import type { Page } from "@playwright/test";

// DA-2 (izole DB ile koşun: pnpm test:e2e:izole da2): Daireler/Cari listesi, sekmeler, süzgeçler, Excel/Yazdır, satır eylemleri ve daire kartı.
function konsolDinle(page: Page) {
  const hatalar: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
  page.on("pageerror", (e) => hatalar.push(String(e)));
  return hatalar;
}
const borclar = async (page: Page) => (await page.getByTestId("daire-satir").evaluateAll((l) => l.map((e) => ({ kod: e.getAttribute("data-daire")!, borc: Number(e.getAttribute("data-borc")) }))));
const EKRAN = "../../demo-ekran";

test("da2: sekme sayıları, Borçlu ve en az tutar süzgeci satırı azaltır, süzgeç URL'de kalır", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler");
  for (const k of ["TUMU", "AKTIF_OTURAN", "AKTIF_MALIK", "AKTIF_KIRACI", "ESKI_MALIK", "ESKI_KIRACI"]) await expect(page.getByTestId(`sekme-${k}`)).toBeVisible();
  const tumSayi = Number(await page.getByTestId("sekme-TUMU").getAttribute("data-sayi"));
  expect(tumSayi).toBeGreaterThan(0);
  await expect(page.getByTestId("sekme-TUMU")).toContainText(String(tumSayi));
  const n0 = (await borclar(page)).length;
  await page.screenshot({ path: `${EKRAN}/da2-daireler.png`, caret: "initial", fullPage: false });

  await page.getByTestId("bakiye-BORCLU").click();
  await expect(page).toHaveURL(/bakiye=BORCLU/);
  await expect.poll(async () => (await borclar(page)).length).toBeLessThan(n0);
  const b1 = await borclar(page);
  expect(b1.length).toBeGreaterThan(1);
  expect(b1.every((x) => x.borc > 0)).toBe(true);

  const enBuyuk = Math.max(...b1.map((x) => x.borc));
  await page.getByTestId("bakiye-min").fill(String(Math.floor(enBuyuk / 100)));
  await page.getByTestId("bakiye-min").press("Enter");
  await expect(page).toHaveURL(/bakiye=MIN/);
  await expect.poll(async () => (await borclar(page)).length).toBeLessThan(b1.length);
  expect((await borclar(page)).every((x) => x.borc >= Math.floor(enBuyuk / 100) * 100)).toBe(true);

  await page.reload(); // F5: süzgeç korunur
  await expect(page).toHaveURL(/bakiye=MIN/);
  await expect(page.getByTestId("bakiye-min")).not.toHaveValue("");
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("da2: eski malik sekmesi kişi listesi gösterir", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler?sekme=ESKI_MALIK");
  await expect(page.getByTestId("sekme-ESKI_MALIK")).toHaveAttribute("aria-selected", "true");
  const n = Number(await page.getByTestId("sekme-ESKI_MALIK").getAttribute("data-sayi"));
  if (n > 0) await expect(page.getByTestId("eski-satir").first()).toBeVisible();
  else await expect(page.getByText("Bu süzgece uyan kayıt yok")).toBeVisible();
});

test("da2: 2 daire seç, Seçilenleri Excel indirir; Yazdır sayfası açılır", async ({ page, context }) => {
  const hatalar = konsolDinle(page);
  await context.addInitScript(() => { (window as unknown as { __yazdirSayac: number }).__yazdirSayac = 0; window.print = () => { (window as unknown as { __yazdirSayac: number }).__yazdirSayac++; }; });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler");
  await page.getByTestId("islemler").click();
  await expect(page.getByTestId("islem-secilen-excel")).toBeDisabled(); // seçim yokken pasif
  await page.keyboard.press("Escape");
  await page.getByTestId("daire-sec").nth(0).check();
  await page.getByTestId("daire-sec").nth(1).check();
  await expect(page.getByTestId("secili-chip")).toContainText("2 seçili");
  await page.getByTestId("islemler").click();
  const [indirme] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), page.getByTestId("islem-secilen-excel").click()]);
  expect(indirme.suggestedFilename()).toMatch(/\.xlsx$/);
  const yol = await indirme.path();
  expect(yol).toBeTruthy();

  await page.getByTestId("islemler").click();
  const [yeni] = await Promise.all([context.waitForEvent("page", { timeout: 60000 }), page.getByTestId("islem-secilen-yazdir").click()]);
  await yeni.waitForLoadState("domcontentloaded");
  await expect(yeni).toHaveURL(/\/yazdir\/liste/);
  await expect(yeni.getByTestId("yazdir-tablo")).toBeVisible({ timeout: 20000 });
  await expect(yeni.getByTestId("yazdir-satir")).toHaveCount(2);
  await expect(yeni.getByTestId("yazdir-site")).not.toBeEmpty();
  await expect.poll(() => yeni.evaluate(() => (window as unknown as { __yazdirSayac: number }).__yazdirSayac)).toBeGreaterThan(0); // otomatik print çağrıldı
  await yeni.screenshot({ path: `${EKRAN}/da2-yazdir.png`, caret: "initial" });
  await yeni.close();

  // PDF: ipucu görünür
  await page.getByTestId("islemler").click();
  const [pdf] = await Promise.all([context.waitForEvent("page", { timeout: 60000 }), page.getByTestId("islem-tum-pdf").click()]);
  await expect(pdf.getByTestId("pdf-ipucu")).toContainText("PDF olarak kaydet");
  await pdf.close();

  // Seçilenlerin hesap özeti penceresi: tarih aralığı varsayılan yıl başı → bugün
  await page.getByTestId("islemler").click();
  await page.getByTestId("islem-hesap-ozeti").click();
  await expect(page.getByTestId("hesap-ozeti-pencere")).toBeVisible();
  const [ozet] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), page.getByTestId("pencere-ozet-excel").click()]);
  expect(ozet.suggestedFilename()).toMatch(/\.xlsx$/);
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("da2: satırdan Borç penceresi açılır, vadesi gelmiş ve yaklaşan ayrı", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler?bakiye=BORCLU");
  const ilk = page.getByTestId("daire-satir").first();
  const kod = (await ilk.getAttribute("data-daire"))!;
  await ilk.getByTestId("eylem-borc").click();
  const panel = page.getByTestId("panel-borc");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("borc-dokumu")).toBeVisible();
  await expect(panel.getByTestId("borc-gelmis")).toBeVisible();
  await expect(panel.getByTestId("borc-yaklasan")).toBeVisible();
  await expect(panel.getByTestId("borc-satir").first()).toBeVisible();
  await expect(panel.getByTestId("borc-tahsilat")).toBeVisible();
  await expect(panel).toContainText(kod);
  await page.screenshot({ path: `${EKRAN}/da2-borc.png`, caret: "initial" });
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("da2: daire kartı (derin bağlantı) ve Tahsilat sekmesinden tahsilat, Güncel borç düşer", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler?bakiye=BORCLU");
  const aday = (await borclar(page)).find((x) => x.borc >= 20000)!;
  expect(aday).toBeTruthy();
  await page.getByTestId("daire-satir").filter({ has: page.locator(`[data-testid="daire-kart-ac"]`, { hasText: aday.kod }) }).getByTestId("daire-kart-ac").first().click();
  await expect(page).toHaveURL(new RegExp(`daire=${aday.kod}`));
  const kart = page.getByTestId("daire-karti");
  await expect(kart).toBeVisible();
  await expect(kart.getByTestId("kart-borc")).toHaveAttribute("data-kurus", String(aday.borc));
  await expect(kart.getByTestId("kart-yaklasan")).toBeVisible();
  await expect(kart.getByTestId("kart-alacak")).toBeVisible();
  await expect(kart.getByTestId("kart-ozet")).toBeVisible();
  await expect(kart.getByTestId("kart-acik-kalem")).not.toHaveText("…");
  for (const ad of ["Özet", "Cari hesap", "Tahsilat", "Borç dökümü"]) await expect(kart.getByRole("tab", { name: ad })).toBeVisible();
  await expect(kart.getByRole("tab", { name: /Kişiler|Bildirim/ })).toHaveCount(0); // tur 2 sekmeleri için yer tutucu yok
  await page.screenshot({ path: `${EKRAN}/da2-kart.png`, caret: "initial" });

  await kart.getByRole("tab", { name: "Cari hesap" }).click();
  await expect(kart.getByTestId("hesap-ozeti")).toBeVisible();
  await expect(kart.getByTestId("ozet-kapanis")).toBeVisible();
  await kart.getByRole("tab", { name: "Tahsilat" }).click();
  await kart.getByTestId("td-tutar").fill("100");
  await kart.getByTestId("tahsilat-onizle").click();
  await expect(kart.getByTestId("tahsilat-onizleme")).toBeVisible();
  await kart.getByTestId("tahsilat-kaydet").click();
  await expect(kart.getByTestId("tahsilat-sonuc")).toBeVisible();
  await expect(kart.getByTestId("makbuz-yazdir")).toBeVisible();
  await expect(kart.getByTestId("daire-makbuz").first()).toBeVisible();
  await expect(kart.getByTestId("kart-borc")).toHaveAttribute("data-kurus", String(aday.borc - 10000), { timeout: 20000 });

  // Derin bağlantı: sayfa yenilenince kart açık kalır
  await page.reload();
  await expect(page.getByTestId("daire-karti")).toBeVisible();
  await expect(page.getByTestId("kart-borc")).toHaveAttribute("data-kurus", String(aday.borc - 10000));
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("da2: satırdan Tahsilat işle penceresi daire önseçili açılır", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler?bakiye=BORCLU");
  const kod = (await page.getByTestId("daire-satir").first().getAttribute("data-daire"))!;
  await page.getByTestId("daire-satir").first().getByTestId("eylem-tahsilat").click();
  const panel = page.getByTestId("panel-tahsilat");
  await expect(panel.getByTestId("daire-tahsilat-formu")).toHaveAttribute("data-daire", kod);
  await page.keyboard.press("Escape");
  await page.getByTestId("daire-satir").first().getByTestId("eylem-cari").click();
  await expect(page.getByTestId("panel-cari").getByTestId("hesap-ozeti")).toBeVisible();
});

test("da2: cari ekranı sekmeler, süzgeç ve Excel", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/cari");
  for (const k of ["TUMU", "AKTIF_MALIK", "AKTIF_KIRACI", "ESKI_MALIK", "ESKI_KIRACI", "TEDARIKCI", "PERSONEL"]) await expect(page.getByTestId(`sekme-${k}`)).toBeVisible();
  await expect(page.getByTestId("cari-satir").first()).toBeVisible();
  const n0 = await page.getByTestId("cari-satir").count();
  await page.screenshot({ path: `${EKRAN}/da2-cari.png`, caret: "initial" });
  await page.getByTestId("sekme-TEDARIKCI").click();
  await expect(page).toHaveURL(/sekme=TEDARIKCI/);
  await expect.poll(() => page.getByTestId("cari-satir").count()).not.toBe(n0);
  await page.getByTestId("sekme-TUMU").click();
  await expect(page).not.toHaveURL(/sekme=/);
  await page.getByTestId("bakiye-BORCLU").click();
  await expect(page).toHaveURL(/bakiye=BORCLU/);
  await page.getByTestId("satir-sec").first().check();
  await page.getByTestId("islemler").click();
  const [indirme] = await Promise.all([page.waitForEvent("download", { timeout: 60000 }), page.getByTestId("islem-tum-excel").click()]);
  expect(indirme.suggestedFilename()).toMatch(/\.xlsx$/);
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("da2: 390px mobilde taşma yok; satıra dokununca kart tam ekran", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/daireler");
  await expect(page.getByTestId("daire-satir").first()).toBeVisible();
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(tasma).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${EKRAN}/da2-mobil.png`, caret: "initial" });
  await page.getByTestId("daire-kart-ac").first().click();
  const kart = page.getByTestId("daire-karti");
  await expect(kart).toBeVisible();
  const g = await kart.evaluate((e) => e.getBoundingClientRect().width);
  expect(g).toBeGreaterThanOrEqual(388);
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});
