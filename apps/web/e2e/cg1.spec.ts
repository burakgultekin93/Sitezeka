import { expect, test } from "./yardimci/test";

// CG-1: canlı gezinti düzeltmeleri.

test("cg1: sayfalarda konsolda React hidrasyon hatası (#418) yok", async ({ page }) => {
  const hatalar: string[] = [];
  page.on("console", (m) => { if (m.type() === "error" && /#418|#423|#425|Hydration|hydrat/i.test(m.text())) hatalar.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => { if (/#418|#423|#425|Hydration/i.test(e.message)) hatalar.push(e.message.slice(0, 300)); });
  for (const y of ["/panel", "/daireler", "/tahsilat", "/genel-kurul", "/hukuk/bilgi-bankasi", "/ayarlar/kvkk"]) {
    await page.goto(y);
    await page.waitForLoadState("networkidle");
  }
  expect(hatalar).toEqual([]);
});

test("cg1: 404 sayfası Türkçe ve ana sayfaya döner", async ({ page }) => {
  const r = await page.goto("/bu-sayfa-yok-cg1");
  expect(r?.status()).toBe(404);
  await expect(page.getByTestId("bulunamadi")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Aradığınız sayfa bulunamadı" })).toBeVisible();
  await page.getByRole("link", { name: "Ana sayfaya dön" }).click();
  await expect(page).toHaveURL(/\/panel$/);
});

test("cg1: tur 'Bir daha gösterme' + dış tıklama ile kapanır ve geri gelmez", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto("/panel?yeni=1");
  const kart = page.getByTestId("tur-kart");
  await expect(kart).toBeVisible();
  await page.getByTestId("tur-bir-daha-gosterme").check();
  await page.getByTestId("tur-disi").click({ position: { x: 5, y: 5 }, force: true });
  await expect(kart).toHaveCount(0);
  await page.goto("/panel?yeni=1");
  await page.waitForTimeout(1500);
  await expect(kart).toHaveCount(0);
});

test("cg1: Esc turu bu oturumda kapatır; Atla tarayıcıda kalıcı kapatır", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto("/panel?yeni=1");
  await expect(page.getByTestId("tur-kart")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("tur-kart")).toHaveCount(0);
  await page.getByTestId("tur-baslat").click();
  await page.getByTestId("tur-atla").click();
  await page.goto("/panel?yeni=1");
  await page.waitForTimeout(1200);
  await expect(page.getByTestId("tur-kart")).toHaveCount(0);
});

test("cg1: hukuki ekranlarda TASLAK — AVUKAT ONAYI BEKLİYOR şeridi görünür", async ({ page }) => {
  for (const y of ["/hukuk/bilgi-bankasi/gecikme-tazminati", "/hukuk/bilgi-bankasi", "/ayarlar/kvkk?metin=riza", "/hukuk", "/genel-kurul"]) {
    await page.goto(y);
    await expect(page.getByTestId("hukuk-taslak-seridi").first(), y).toContainText("TASLAK — AVUKAT ONAYI BEKLİYOR");
  }
});

test("cg1: tahsilat daire önerisi vadesi gelmiş / yaklaşan dilini kullanır, tekrar yok", async ({ page }) => {
  await page.goto("/tahsilat");
  await page.locator("#t-daire").click();
  const oneriler = page.getByTestId("daire-oneri");
  await expect(oneriler.first()).toBeVisible();
  await expect(oneriler.first()).toContainText(/Borç \(vadesi gelmiş\)|borcu yok/);
  await page.locator("#t-daire").fill("1");
  const kodlar = await page.getByTestId("daire-oneri").evaluateAll((l) => l.map((e) => e.getAttribute("data-daire")));
  expect(new Set(kodlar).size).toBe(kodlar.length);
});

test("cg1: hesap durumu 20'den fazla seçimde ZIP öncesi onay ister", async ({ page }) => {
  await page.goto("/iletisim/hesap-durumu");
  await page.getByTestId("hepsini-sec").click();
  await page.getByTestId("zip-indir").click();
  await expect(page.getByTestId("zip-onay-metin")).toContainText(/\d+ PDF hazırlanacak, devam\?/);
  await page.getByTestId("zip-onay-vazgec").click();
  await expect(page.getByTestId("zip-onay")).toHaveCount(0);
});
