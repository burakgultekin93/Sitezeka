import { test, expect } from "./yardimci/test";
import type { Page } from "@playwright/test";

// DA-3 + KK-1 ekran (izole DB ile koşun: pnpm test:e2e:izole kk1): daire kartı Kişiler/Bildirim sekmeleri ve kişi kartı.
const EKRAN = "/private/tmp/claude-501/s/483147725322/scratchpad/kk1";
function konsolDinle(page: Page) {
  const hatalar: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
  page.on("pageerror", (e) => hatalar.push(String(e)));
  return hatalar;
}
const borclular = async (page: Page) => page.getByTestId("daire-satir").evaluateAll((l) => l.map((e) => ({ kod: e.getAttribute("data-daire")!, borc: Number(e.getAttribute("data-borc")) })));
async function borcluDaire(page: Page, en = 20000) {
  await page.goto("/daireler?bakiye=BORCLU");
  await expect(page.getByTestId("daire-satir").first()).toBeVisible();
  const aday = (await borclular(page)).find((x) => x.borc >= en);
  expect(aday, "yeterince borçlu daire").toBeTruthy();
  return aday!;
}
const kisiIdi = (url: string) => new URL(url).searchParams.get("kisi")!;

test("kk1: Kişiler sekmesi, kişi bilgisi düzenle (geçersiz telefon hata, geçerli kaydedilir), geçmişte görünür", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const aday = await borcluDaire(page, 1);
  await page.goto(`/daireler?daire=${aday.kod}`);
  const kart = page.getByTestId("daire-karti");
  await kart.getByRole("tab", { name: "Kişiler" }).click();
  await expect(kart.getByTestId("kisiler-sekmesi")).toBeVisible();
  await expect(kart.getByTestId("malik-satir").first()).toBeVisible();
  await expect(kart.getByTestId("kisi-gecmis-bolumu")).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/01-kisiler-1440.png`, caret: "initial" });

  await kart.getByTestId("malik-satir").first().getByTestId("kisi-duzenle").click();
  await expect(kart.getByTestId("kisi-duzenle-form")).toBeVisible();
  await expect(kart.getByTestId("panel-alt-cubuk")).toBeVisible();
  await kart.getByTestId("kisi-tel-giris").fill("123");
  await kart.getByTestId("kisi-duzenle-kaydet").click();
  await expect(kart.getByTestId("kisi-duzenle-hata")).toContainText(/telefon/i);
  await page.screenshot({ path: `${EKRAN}/02-duzenle-hata-1440.png`, caret: "initial" });
  const tel = `0533 ${String(Date.now()).slice(-7, -4)} ${String(Date.now()).slice(-4, -2)} ${String(Date.now()).slice(-2)}`;
  await kart.getByTestId("kisi-tel-giris").fill(tel);
  await kart.getByTestId("kisi-duzenle-kaydet").click();
  await expect(kart.getByTestId("kisiler-bilgi")).toContainText("kaydedildi");
  await expect(kart.getByTestId("kisiler-sekmesi").getByTestId("kisi-tel").first()).toBeVisible();

  // Kişi kartı: geçmişte görünür
  await kart.getByTestId("malik-satir").first().getByTestId("kisi-ad").click();
  const kisi = page.getByTestId("kisi-karti");
  await expect(kisi).toBeVisible();
  await expect(page).toHaveURL(/kisi=/);
  await kisi.getByRole("tab", { name: "Geçmiş" }).click();
  await expect(kisi.getByTestId("kisi-gecmis-satir").first()).toContainText(/Kişi/);
  await expect(kisi.getByTestId("kisi-gecmis")).toContainText(/telefon/i);
  await page.screenshot({ path: `${EKRAN}/03-kisi-gecmis-1440.png`, caret: "initial" });
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("kk1: hissedarlı A-14 malik listesi; kişi kartı derin bağlantı ve geri bağlantısı", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler?daire=A-14");
  const kart = page.getByTestId("daire-karti");
  await kart.getByRole("tab", { name: "Kişiler" }).click();
  await expect(kart.getByTestId("malik-satir")).toHaveCount(2);
  await expect(kart.getByTestId("kisi-gecmis-bolumu").getByTestId("gecmis-satir").first()).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/04-hissedar-a14-1440.png`, caret: "initial" });

  await kart.getByTestId("malik-satir").nth(1).getByTestId("kisi-ad").click();
  await expect(page).toHaveURL(/daire=A-14/);
  await expect(page).toHaveURL(/kisi=/);
  const id = kisiIdi(page.url());
  const kisi = page.getByTestId("kisi-karti");
  await expect(kisi.getByTestId("kisi-geri-daire")).toContainText("A-14");
  for (const ad of ["Özet", "Daireler", "Cari", "Tahsilat", "Geçmiş"]) await expect(kisi.getByRole("tab", { name: ad })).toBeVisible();
  await expect(kisi.getByTestId("kisi-borc")).toBeVisible();
  await kisi.getByRole("tab", { name: "Daireler" }).click();
  await expect(kisi.getByTestId("kisi-rol-satir").first()).toContainText("A-14");
  await page.screenshot({ path: `${EKRAN}/05-kisi-daireler-1440.png`, caret: "initial" });

  // geri: daire kartına, kişi kapanır (tek panel)
  await kisi.getByTestId("kisi-geri-daire").click();
  await expect(page).not.toHaveURL(/kisi=/);
  await expect(page.getByTestId("daire-karti")).toBeVisible();

  // derin bağlantı (yalnız kişi): geri bağlantısı yok; sayfa yenilense de açık
  await page.goto(`/daireler?kisi=${id}`);
  await expect(page.getByTestId("kisi-karti")).toBeVisible();
  await expect(page.getByTestId("kisi-geri-daire")).toHaveCount(0);
  await page.getByTestId("kisi-karti").getByRole("tab", { name: "Daireler" }).click();
  await page.getByTestId("kisi-daire-ac").first().click();
  await expect(page).toHaveURL(/daire=/);
  await expect(page).not.toHaveURL(/kisi=/);
  await expect(page.getByTestId("daire-karti")).toBeVisible();
  // Esc kapatır
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("kk1: listede malik adı kişi kartını açar; kişi kartından tahsilat işlenir", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const aday = await borcluDaire(page);
  const satir = page.getByTestId("daire-satir").filter({ has: page.locator(`[data-testid="daire-kart-ac"]`, { hasText: aday.kod }) }).first();
  await satir.getByTestId("daire-malik-ad").first().click();
  const kisi = page.getByTestId("kisi-karti");
  await expect(kisi).toBeVisible();
  await expect(page).toHaveURL(/kisi=/);
  await expect(page).not.toHaveURL(/daire=/);
  await expect(kisi.getByTestId("kisi-geri-daire")).toHaveCount(0);
  await expect(kisi.getByTestId("kisi-ozet")).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/06-kisi-ozet-1440.png`, caret: "initial" });
  const once = Number(await kisi.getByTestId("kisi-borc").getAttribute("data-kurus"));
  expect(once).toBeGreaterThan(0);

  await kisi.getByRole("tab", { name: "Tahsilat" }).click();
  await expect(kisi.getByTestId("kisi-tahsilat")).toBeVisible();
  await kisi.getByTestId("td-tutar").fill("100");
  await kisi.getByTestId("tahsilat-onizle").click();
  await kisi.getByTestId("tahsilat-kaydet").click();
  await expect(kisi.getByTestId("tahsilat-sonuc")).toBeVisible();
  await expect(kisi.getByTestId("kisi-borc")).toHaveAttribute("data-kurus", String(once - 10000), { timeout: 20000 });
  await page.screenshot({ path: `${EKRAN}/07-kisi-tahsilat-1440.png`, caret: "initial" });
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("kk1: Bildirim sekmesi önizleme, oluştur (SMS simülasyon), Yazdır sayfası", async ({ page, context }) => {
  const hatalar = konsolDinle(page);
  await context.addInitScript(() => { window.print = () => {}; });
  await page.setViewportSize({ width: 1440, height: 900 });
  const aday = await borcluDaire(page);
  await page.goto(`/daireler?daire=${aday.kod}`);
  const kart = page.getByTestId("daire-karti");
  await kart.getByRole("tab", { name: "Bildirim" }).click();
  await expect(kart.getByTestId("bildirim-muhatap")).toBeVisible();
  await expect(kart.getByTestId("yazi-onizleme")).toBeVisible();
  await expect(kart.getByTestId("yazi-ust-not")).toContainText("bilgilendirme amaçlıdır");
  await expect(kart.getByTestId("yazi-tablo")).toBeVisible();
  await expect(kart.getByTestId("yazi-toplam")).toHaveAttribute("data-kurus", /^\d+$/);
  await expect(kart.getByTestId("yazi-son-odeme")).toHaveText(/^\d{2}\.\d{2}\.\d{4}$/);
  if ((await kart.getByTestId("yazi-iban").innerText()).includes("________")) await expect(kart.getByTestId("yazi-iban-uyari")).toContainText("IBAN");
  await expect(kart.getByTestId("portal-onizleme")).toBeVisible();
  await expect(kart.getByTestId("sms-metin")).toHaveText("Portalınızda yeni bilgi var.");
  await expect(kart.getByTestId("sms-onizleme")).toContainText("parça");
  await expect(kart.getByTestId("sms-durum")).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/08-bildirim-onizleme-1440.png`, caret: "initial", fullPage: false });

  await kart.getByTestId("bildirim-olustur").click();
  const sonuc = kart.getByTestId("bildirim-sonuc");
  await expect(sonuc).toBeVisible();
  await expect(kart.getByTestId("sonuc-YAZI")).toHaveAttribute("data-durum", "HAZIRLANDI");
  await expect(kart.getByTestId("sonuc-PORTAL")).toHaveAttribute("data-durum", "PORTALDA");
  const smsDurum = await kart.getByTestId("sonuc-SMS").getAttribute("data-durum");
  expect(["SIMULE_EDILDI", "ATLANDI"]).toContain(smsDurum);
  if (smsDurum === "SIMULE_EDILDI") await expect(kart.getByTestId("sonuc-SMS")).toContainText("Simülasyon");
  await expect(sonuc).not.toContainText(/gönderildi/i);
  await page.screenshot({ path: `${EKRAN}/09-bildirim-sonuc-1440.png`, caret: "initial" });

  const href = (await kart.getByTestId("yazi-yazdir").getAttribute("href"))!;
  expect(href).toContain("/yazdir/borc-yazisi");
  await page.goto(href);
  await expect(page.getByTestId("yazdir-sayfa")).toBeVisible();
  await expect(page.getByTestId("yazdir-ust-not")).toContainText("bilgilendirme amaçlıdır");
  await expect(page.getByTestId("yazdir-borc-tablo")).toBeVisible();
  await expect(page.getByTestId("yazdir-site")).not.toBeEmpty();
  await page.screenshot({ path: `${EKRAN}/10-yazdir-yazi-1440.png`, caret: "initial" });
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("kk1: cari listesinden kişi kartı, Cari sekmesinden hesap özeti adımı", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/cari");
  await page.getByTestId("cari-kisi-ad").first().click();
  const kisi = page.getByTestId("kisi-karti");
  await expect(kisi).toBeVisible();
  await expect(page).toHaveURL(/kisi=/);
  await kisi.getByRole("tab", { name: "Cari" }).click();
  await kisi.getByTestId("kisi-cari-ac").first().click();
  await expect(kisi.getByTestId("hesap-ozeti")).toBeVisible();
  await page.screenshot({ path: `${EKRAN}/11-kisi-cari-ozet-1440.png`, caret: "initial" });
  await kisi.getByTestId("adim-geri").click();
  await expect(kisi.getByTestId("kisi-cariler")).toBeVisible();
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("kk1: 390px mobilde taşma yok (daire kartı, kişiler, bildirim, kişi kartı)", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const aday = await borcluDaire(page, 1);
  const tasma = async () => page.evaluate(() => Math.max(document.documentElement.scrollWidth - window.innerWidth, (document.querySelector("dialog[open]") as HTMLElement | null)?.scrollWidth ? (document.querySelector("dialog[open]") as HTMLElement).scrollWidth - (document.querySelector("dialog[open]") as HTMLElement).clientWidth : 0));
  await page.goto(`/daireler?daire=${aday.kod}`);
  const kart = page.getByTestId("daire-karti");
  await kart.getByRole("tab", { name: "Kişiler" }).click();
  await expect(kart.getByTestId("malik-satir").first()).toBeVisible();
  expect(await tasma()).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${EKRAN}/12-kisiler-390.png`, caret: "initial" });
  await kart.getByRole("tab", { name: "Bildirim" }).click();
  await expect(kart.getByTestId("yazi-onizleme")).toBeVisible();
  expect(await tasma()).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${EKRAN}/13-bildirim-390.png`, caret: "initial" });
  await kart.getByRole("tab", { name: "Kişiler" }).click();
  await kart.getByTestId("malik-satir").first().getByTestId("kisi-ad").click();
  await expect(page.getByTestId("kisi-karti").getByTestId("kisi-ozet")).toBeVisible();
  expect(await tasma()).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `${EKRAN}/14-kisi-karti-390.png`, caret: "initial" });
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});
