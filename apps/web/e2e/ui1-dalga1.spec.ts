import path from "node:path";
import { mkdirSync } from "node:fs";
import { test, expect } from "./yardimci/test";
import type { Page } from "@playwright/test";

// UI-1 Dalga 1 + MN-1 (izole DB ile koşun: pnpm test:e2e:izole ui1): Katman çatısı, opak panel, toast, menü daraltma, Bakiyeler listesi.
// Ekran görüntüleri depoya değil, geçici klasöre alınır (animasyon bittikten sonra).
const EKRAN = process.env.UI1_EKRAN ?? path.resolve(process.cwd(), "../../demo-ekran/ui1");
mkdirSync(EKRAN, { recursive: true });

function konsolDinle(page: Page) {
  const hatalar: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
  page.on("pageerror", (e) => hatalar.push(String(e)));
  return hatalar;
}
/** Tüm animasyonlar bitene dek bekle (ekran görüntüsü yarı saydam kareyi yakalamasın). */
async function sakinles(page: Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  await page.waitForTimeout(80);
}
async function ekran(page: Page, ad: string) {
  await sakinles(page);
  await page.screenshot({ path: `${EKRAN}/${ad}.png`, caret: "initial" });
}
const alfa = (renk: string): number => {
  const m = /\/\s*([\d.]+)\s*\)/.exec(renk);
  if (m) return Number(m[1]);
  const r = /^rgba\(([^)]+)\)$/.exec(renk);
  if (r) return Number(r[1]!.split(",")[3]);
  return 1;
};
const para = (kurus: number) => `${String(Math.floor(kurus / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${String(kurus % 100).padStart(2, "0")} ₺`;
async function ilkBorclu(page: Page) {
  await page.goto("/daireler?bakiye=BORCLU");
  return (await page.getByTestId("daire-satir").first().getAttribute("data-daire"))!;
}

test("ui1: panel yüzeyi tam opak (alfa=1), arka örtü ayrı; metin panelin içinden okunmaz", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await ilkBorclu(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await expect(kart).toBeVisible();
  await sakinles(page);
  const stil = await kart.evaluate((el) => { const c = getComputedStyle(el); return { bg: c.backgroundColor, opacity: c.opacity }; });
  expect(alfa(stil.bg), `panel arka planı: ${stil.bg}`).toBe(1);
  expect(stil.opacity).toBe("1");
  // Başlık bandı ve gövde de opak (üst öğelerden biri saydam değil)
  const baslik = await kart.locator("header").evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(alfa(baslik)).toBe(1);
  await ekran(page, "01-daire-karti-ozet-1440");
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("ui1: Esc paneli kapatır, odak tetikleyen satır düğmesine döner, arka plan kaydırması kilitlidir", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler");
  const dugme = page.getByTestId("daire-kart-ac").first();
  const kod = (await dugme.textContent())!.trim();
  await dugme.click();
  const kart = page.getByTestId("daire-karti");
  await expect(kart).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  await page.keyboard.press("Escape");
  await expect(kart).toBeHidden();
  await expect(page).not.toHaveURL(/daire=/);
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
  const odak = await page.evaluate(() => ({ test: document.activeElement?.getAttribute("data-testid"), metin: document.activeElement?.textContent?.trim() }));
  expect(odak.test).toBe("daire-kart-ac");
  expect(odak.metin).toBe(kod);
});

test("ui1: kirli form kapatılırken onay ister; 'Düzenlemeye dön' korur, 'Kaydetmeden kapat' kapatır", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await ilkBorclu(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await kart.getByRole("tab", { name: "Tahsilat" }).click();
  await kart.getByTestId("td-tutar").fill("123");
  await page.keyboard.press("Escape");
  const onay = page.getByTestId("katman-kirli-onay");
  await expect(onay).toBeVisible();
  await expect(onay).toContainText("Değişiklikler kaydedilmedi");
  await ekran(page, "02-kirli-form-onayi-1440");
  await page.getByTestId("katman-kirli-don").click();
  await expect(onay).toBeHidden();
  await expect(kart).toBeVisible();
  await expect(kart.getByTestId("td-tutar")).toHaveValue("123");
  // Arka örtüye tıklamak da onay ister
  await page.keyboard.press("Escape");
  await expect(onay).toBeVisible();
  await page.keyboard.press("Escape"); // onay penceresinde Esc yalnız onayı kapatır, panel açık kalır
  await expect(onay).toBeHidden();
  await expect(kart).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByTestId("katman-kirli-kapat").click();
  await expect(kart).toBeHidden();
  // Boş form: onaysız kapanır
  await page.goto(`/daireler?daire=${kod}`);
  await expect(page.getByTestId("daire-karti")).toBeVisible();
  await page.getByRole("tab", { name: "Tahsilat" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("daire-karti")).toBeHidden();
  await expect(page.getByTestId("katman-kirli-onay")).toBeHidden();
});

test("ui1: tahsilattan sonra toast görünür (panelin içinde), makbuz bağlantısı ve Geri al çalışır", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await ilkBorclu(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await kart.getByTestId("kart-hizli-tahsilat").click(); // alt çubuktaki tek birincil düğme
  await kart.getByTestId("td-tutar").fill("100");
  await kart.getByTestId("tahsilat-onizle").click();
  await expect(kart.getByTestId("tahsilat-onizleme")).toBeVisible();
  await kart.getByTestId("tahsilat-kaydet").click();
  const toast = page.getByTestId("bildirim").first();
  await expect(toast).toBeVisible();
  await expect(toast).toContainText("Tahsilat işlendi");
  await expect(toast).toContainText(kod);
  await expect(toast).toContainText("100,00 ₺");
  const baglanti = toast.getByTestId("bildirim-baglanti");
  await expect(baglanti).toHaveAttribute("href", /\/makbuz\/.+/);
  await expect(toast.getByTestId("bildirim-geri-al")).toBeVisible();
  // Toast modal panelin üstünde ve tıklanabilir olmalı (panelin içinde çizilir)
  const kutu = await toast.boundingBox();
  const ust = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("[data-testid=bildirim]") !== null, { x: kutu!.x + 10, y: kutu!.y + 10 });
  expect(ust).toBe(true);
  await ekran(page, "03-tahsilat-toast-1440");
  await toast.getByTestId("bildirim-geri-al").click();
  await expect(page.getByTestId("bildirim-geri-alindi")).toContainText("Tahsilat geri alındı");
  await expect(page.getByTestId("bildirim-geri-alindi")).toContainText("Ters fiş no");
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("ui1: borç dökümü alt çubuktan 'Tahsilat işle'; boş bölüm tek satır; hata durumunda neden + yeniden dene", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler?bakiye=BORCLU");
  const satir = page.getByTestId("daire-satir").first();
  await satir.getByTestId("eylem-borc").click();
  const panel = page.getByTestId("panel-borc");
  await expect(panel.getByTestId("borc-satir").first()).toBeVisible();
  const alt = panel.getByTestId("panel-alt-cubuk");
  await expect(alt).toBeVisible();
  await expect(alt.getByTestId("borc-tahsilat")).toBeVisible();
  await ekran(page, "04-borc-dokumu-alt-cubuk-1440");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  // Hata durumu: sunucu eylemleri düşer -> nedensiz metin değil, ne + neden + yeniden dene
  await page.route("**/daireler**", (r) => (r.request().headers()["next-action"] ? r.abort() : r.continue()));
  await satir.getByTestId("eylem-borc").click();
  const hata = page.getByTestId("borc-hata");
  await expect(hata).toBeVisible();
  await expect(hata).toContainText("Borç dökümü okunamadı");
  await expect(hata).toContainText("Sunucuya ulaşılamadı");
  await expect(hata).not.toContainText("İşlemde hata oluştu");
  await ekran(page, "05-hata-durumu-1440");
  await page.unroute("**/daireler**");
  await hata.getByTestId("hata-yeniden-dene").click();
  await expect(page.getByTestId("panel-borc").getByTestId("borc-satir").first()).toBeVisible();
});

test("ui1: daire kartında eylem-sekme tekrarı yok; bakiye bandı + tek birincil düğme alt çubukta", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await ilkBorclu(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await expect(kart.getByTestId("bakiye-bandi")).toBeVisible();
  await expect(kart.getByTestId("kart-durum-hapi")).toHaveText("Borçlu");
  // Gövdede yazılı "Borç dökümü"/"Cari hesap" düğmesi yok (yalnız sekme; KS-1 simge kısayolları yazısızdır); "Tahsilat işle" tek ve alt çubukta
  await expect(kart.getByRole("button").filter({ hasText: "Borç dökümü" })).toHaveCount(0);
  await expect(kart.getByRole("button").filter({ hasText: "Cari hesap" })).toHaveCount(0);
  await expect(kart.getByRole("button", { name: "Tahsilat işle" })).toHaveCount(1);
  await expect(kart.getByTestId("panel-alt-cubuk").getByTestId("kart-hizli-tahsilat")).toBeVisible();
  await expect(kart.getByTestId("kart-ozet")).toBeVisible();
});

test("ui1: tahsilat listesi eylem sütunu hizalı; iptal onay penceresi (tutar büyük) ve kirli gerekçe onayı", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tahsilat");
  const satirlar = page.getByTestId("makbuz-satir");
  await expect(satirlar.first()).toBeVisible();
  // Eylem sütunu: tüm satırlarda aynı sağ kenar (hizalı)
  const sagKenarlar = await page.getByTestId("makbuz-eylemler").evaluateAll((l) => l.slice(0, 8).map((e) => Math.round(e.getBoundingClientRect().right)));
  expect(new Set(sagKenarlar).size).toBe(1);
  await ekran(page, "06-tahsilat-listesi-1440");
  const aktif = satirlar.filter({ has: page.getByTestId("makbuz-iptal") }).first();
  await aktif.getByTestId("makbuz-iptal").click();
  const pencere = page.getByTestId("iptal-pencere");
  await expect(pencere).toBeVisible();
  await expect(pencere.getByTestId("iptal-tutar")).toContainText("₺");
  await expect(pencere.getByTestId("panel-alt-cubuk").getByTestId("iptal-vazgec")).toBeVisible();
  await ekran(page, "07-iptal-onay-penceresi-1440");
  await pencere.locator("#iptal-gerekce").fill("deneme");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("katman-kirli-onay")).toBeVisible();
  await page.getByTestId("katman-kirli-don").click();
  await pencere.getByTestId("iptal-onayla").click();
  await expect(page.getByTestId("bildirim-iptal")).toContainText("Makbuz iptal edildi");
  await expect(page.getByTestId("bildirim-iptal")).toContainText("Ters fiş no");
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("ui1: hareket azaltma tercihinde katman animasyonu yok", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  const kod = await ilkBorclu(page);
  await page.goto(`/daireler?daire=${kod}`);
  const kart = page.getByTestId("daire-karti");
  await expect(kart).toBeVisible();
  expect(await kart.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  await page.keyboard.press("Escape");
  await expect(kart).toBeHidden();
});

test("ui1: ana sayfa sakin: tek 'Önce bunu yap' kartı, nötr ikonlar; sayaç son değeri tam gösterir", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  const once = page.getByTestId("once-bunu-yap");
  await expect(once).toBeVisible();
  await expect(once).toContainText("Önce bunu yap");
  await expect(once).toContainText("dairenin ödemesi gecikmiş");
  await expect(page.getByTestId("diger-isler")).toBeVisible();
  // Renkli (gradyan) ikon kutusu / sol şerit kalmadı
  expect(await page.locator("[class*='from-orange-500'], [class*='from-violet-500'], [class*='border-l-4']").count()).toBe(0);
  // Sayaç: bittikten sonra metin = tam değer
  await sakinles(page);
  await page.waitForTimeout(900);
  const kurus = Number(await page.getByTestId("panel-toplam-alacak").getAttribute("data-kurus"));
  await expect(page.getByTestId("panel-toplam-alacak")).toHaveText(para(kurus));
  await ekran(page, "08-ana-sayfa-1440");
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("ui1: menü daralt/genişlet, tercih hatırlanır, ipucu ve alt menü paneli", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  const menu = page.getByTestId("yan-menu");
  await expect(menu).toHaveAttribute("data-dar", "false");
  await ekran(page, "09-menu-acik-1440");
  expect((await menu.boundingBox())!.width).toBeGreaterThan(250);

  await page.getByTestId("menu-daralt").click();
  await expect(menu).toHaveAttribute("data-dar", "true");
  await expect.poll(async () => Math.round((await menu.boundingBox())!.width)).toBe(64);
  // Tercih hatırlanır
  await page.reload();
  await expect(page.getByTestId("yan-menu")).toHaveAttribute("data-dar", "true");

  // Hover'da ad ipucu (+ rozet metni)
  const daireler = page.getByTestId("menu-grup-daireler").getByRole("button", { name: "Daireler ve Sakinler" });
  await daireler.hover();
  const ipucu = page.getByRole("tooltip");
  await expect(ipucu).toBeVisible();
  await expect(ipucu).toContainText("Daireler ve Sakinler");
  await expect(ipucu).toContainText("gecikmiş daire");
  // Rozet simge köşesinde (küçük), 64px sütunun içinde
  const rozet = page.getByTestId("rozet-gecikmisDaire");
  await expect(rozet).toHaveText("16");
  const r = await rozet.boundingBox();
  expect(r!.x + r!.width).toBeLessThanOrEqual(64 + 2);
  await ekran(page, "10-menu-dar-ipucu-1440");

  // Tıklayınca alt menü küçük panelde
  await daireler.click();
  const acilir = page.getByTestId("menu-acilir");
  await expect(acilir).toBeVisible();
  await expect(acilir.getByRole("menuitem", { name: "Bakiyeler" })).toBeVisible();
  await ekran(page, "11-menu-dar-acilir-1440");
  await page.keyboard.press("Escape");
  await expect(acilir).toBeHidden();
  await daireler.click();
  await acilir.getByRole("menuitem", { name: "Bakiyeler" }).click();
  await expect(page).toHaveURL(/\/bakiye$/);
  await expect(acilir).toBeHidden();

  // Genişlet
  await page.getByTestId("menu-daralt").click();
  await expect(page.getByTestId("yan-menu")).toHaveAttribute("data-dar", "false");
  await expect.poll(async () => Math.round((await page.getByTestId("yan-menu").boundingBox())!.width)).toBe(288);
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("ui1: 1280px altında menü varsayılan daraltılmış; rozetler nötr; ödeme bildirimleri bağlantısı tek", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto("/panel");
  await expect(page.getByTestId("yan-menu")).toHaveAttribute("data-dar", "true");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => window.localStorage.setItem("sz-menu-daraltilmis", "0"));
  await page.reload();
  await expect(page.getByTestId("yan-menu")).toHaveAttribute("data-dar", "false");
  const menu = page.getByRole("navigation", { name: "Ana menü" });
  // Grup açıkken rozet ile alt madde aynı adrese iki bağlantı oluşturmaz
  await menu.getByRole("button", { name: "Tahsilat ve Kasa" }).click();
  await expect(menu.locator('a[href="/tahsilat/bildirimler"]')).toHaveCount(1);
  await expect(menu.getByRole("link", { name: "Ödeme bildirimleri" })).toBeVisible();
  // Nötr rozet (sarı dolgu yok)
  const arka = await page.getByTestId("rozet-gecikmisDaire").evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(arka).not.toMatch(/^rgb\(252, 211, 77\)/);
});

test("ui1: /bakiye gerçek liste: en borçlu üstte, özet, süzgeçler, satır tıklayınca daire kartı", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/bakiye");
  await expect(page).toHaveURL(/\/bakiye$/); // artık ilk daireye yönlenmez
  await expect(page.getByRole("heading", { name: "Bakiyeler", exact: true })).toBeVisible();
  const satirlar = page.getByTestId("bakiye-satir");
  await expect(satirlar).toHaveCount(48);
  const borclar = await satirlar.evaluateAll((l) => l.map((e) => Number(e.getAttribute("data-borc"))));
  expect(borclar).toEqual([...borclar].sort((a, b) => b - a));
  expect(borclar[0]).toBeGreaterThan(0);
  const ozet = page.getByTestId("ust-serit-ozet");
  await expect(ozet).toContainText("Toplam borç");
  await expect(ozet).toContainText("Toplam avans");
  await expect(ozet).toContainText("Borçlu");
  const toplam = borclar.reduce((t, x) => t + x, 0);
  await expect(ozet).toContainText(para(toplam));
  await expect(page.getByRole("columnheader", { name: "Yaklaşan" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Avans" })).toBeVisible();
  await ekran(page, "12-bakiyeler-1440");

  await page.getByTestId("bakiye-BORCLU").click();
  await expect(page).toHaveURL(/bakiye=BORCLU/);
  await expect.poll(() => satirlar.count()).toBeLessThan(48);
  expect((await satirlar.evaluateAll((l) => l.map((e) => Number(e.getAttribute("data-borc"))))).every((x) => x > 0)).toBe(true);
  await page.getByTestId("bakiye-temizle").click();
  await page.getByTestId("bakiye-ALACAKLI").click();
  await expect(page).toHaveURL(/bakiye=ALACAKLI/);
  await page.getByTestId("bakiye-temizle").click();
  await page.getByTestId("bakiye-min").fill("5.000,00");
  await page.getByTestId("bakiye-min-uygula").click();
  await expect(page).toHaveURL(/bakiye=MIN%3A500000|bakiye=MIN:500000/);
  await expect.poll(async () => (await satirlar.evaluateAll((l) => l.map((e) => Number(e.getAttribute("data-borc"))))).every((x) => x >= 500000)).toBe(true);
  await page.getByTestId("bakiye-temizle").click();
  await expect(satirlar).toHaveCount(48);

  // Satıra tıklayınca daire kartı (Daireler ekranındaki aynı bileşen)
  const kod = (await satirlar.first().getAttribute("data-daire"))!;
  await satirlar.first().click();
  await expect(page).toHaveURL(new RegExp(`daire=${kod}`));
  const kart = page.getByTestId("daire-karti");
  await expect(kart).toBeVisible();
  await expect(kart.getByTestId("kart-borc")).toHaveAttribute("data-kurus", String(borclar[0]));
  await ekran(page, "13-bakiyeler-kart-1440");
  await page.keyboard.press("Escape");
  await expect(kart).toBeHidden();
  await expect(page).not.toHaveURL(/daire=/);

  // Boş sonuç durumu
  await page.goto("/bakiye?q=zzzzzzzz");
  await expect(page.getByTestId("bos-durum")).toContainText("Bu süzgece uyan kayıt yok");
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("ui1: 390px mobilde taşma yok (panel, bakiyeler, tahsilat, daireler) ve alt sayfa pencere", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const yol of ["/panel", "/bakiye", "/tahsilat", "/daireler"]) {
    await page.goto(yol);
    await expect(page.locator("main")).toBeVisible();
    await sakinles(page);
    const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(tasma, `${yol} yatay taşma`).toBeLessThanOrEqual(0);
  }
  await page.goto("/panel");
  await ekran(page, "14-ana-sayfa-390");
  await page.goto("/bakiye");
  await expect(page.getByTestId("bakiye-satir").first()).toBeVisible();
  await ekran(page, "15-bakiyeler-390");
  await page.getByTestId("bakiye-kart-ac").first().click();
  const kart = page.getByTestId("daire-karti");
  await expect(kart).toBeVisible();
  await ekran(page, "16-daire-karti-390");
  const k = await kart.boundingBox();
  expect(k!.width).toBeGreaterThanOrEqual(389);
  await page.keyboard.press("Escape");
  // İptal penceresi mobilde alt sayfa (alta yaslı)
  await page.goto("/tahsilat");
  await page.getByTestId("makbuz-iptal").first().click();
  const pen = page.getByTestId("iptal-pencere");
  await expect(pen).toBeVisible();
  await sakinles(page);
  const b = await pen.boundingBox();
  expect(Math.round(b!.y + b!.height)).toBe(844);
  await ekran(page, "17-iptal-alt-sayfa-390");
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});
