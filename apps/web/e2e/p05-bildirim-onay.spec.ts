import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// P0-5: ödeme bildirimi onay ekranı. Seed: A-2 net eşleşir, B-15 aday var, B-11 eşleşme yok.
const EKRAN = "../../demo-ekran/p0";
const kart = (page: import("@playwright/test").Page, daire: string) => page.locator(`[data-testid="bildirim-kart"][data-daire="${daire}"]`);
async function panelSayisi(page: import("@playwright/test").Page): Promise<number> {
  await page.goto("/panel");
  const t = await page.getByTestId("odeme-bildirimleri").innerText();
  return Number(t.match(/\d+/)![0]);
}

test("P0-5 A-2 onayla: makbuz no görünür, panel sayısı bir azalır; B-15 aday ve B-11 eşleşmesiz kartları", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const once = await panelSayisi(page);
  expect(once).toBeGreaterThanOrEqual(3);
  await ekranKaydet(page, { path: `${EKRAN}/panel-bildirim.png`, fullPage: true });
  await expect(page.getByText("Onay ekranı yakında")).toHaveCount(0);

  await page.goto("/tahsilat");
  await expect(page.getByTestId("bildirim-baglanti")).toContainText("bildirim bekliyor");
  await page.getByTestId("bildirim-baglanti").click();
  await page.waitForURL(/\/tahsilat\/bildirimler/);

  await expect(kart(page, "A-2").getByTestId("eslesme-net")).toContainText("Bankada bulundu");
  await expect(kart(page, "B-15").getByTestId("eslesme-aday")).toBeVisible();
  await expect(kart(page, "B-11").getByTestId("eslesme-yok")).toContainText("Bankada henüz görünmüyor");
  await ekranKaydet(page, { path: `${EKRAN}/bildirimler.png`, fullPage: true });

  await kart(page, "A-2").getByTestId("bildirim-onayla").click();
  await expect(page.getByTestId("bildirim-onay-pencere").getByTestId("onay-ozet")).toBeVisible({ timeout: 15000 });
  await ekranKaydet(page, { path: `${EKRAN}/bildirim-onay.png` });
  await page.getByTestId("bildirim-onay-son").click();
  const sonuc = page.getByTestId("bildirim-sonuc").first();
  await expect(sonuc).toContainText("Makbuz no");
  await expect(sonuc).toContainText("Kalan borç");
  await expect(page.getByTestId("bildirim-makbuz")).toBeVisible();
  await expect(kart(page, "A-2")).toHaveCount(0);

  expect(await panelSayisi(page)).toBe(once - 1);
});

test("P0-5 B-11 reddet: neden girilir, kuyruktan düşer", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tahsilat/bildirimler");
  await kart(page, "B-11").getByTestId("bildirim-reddet").click();
  await page.getByTestId("red-gonder").click(); // boş neden reddedilir
  await expect(page.getByTestId("bildirim-red-pencere").getByRole("alert")).toBeVisible();
  await page.getByTestId("red-neden").fill("Bankada böyle bir ödeme görünmüyor");
  await page.getByTestId("red-gonder").click();
  await expect(page.getByTestId("bildirim-sonuc").first()).toHaveAttribute("data-tur", "red");
  await expect(kart(page, "B-11")).toHaveCount(0);
  await page.reload();
  await expect(kart(page, "B-11")).toHaveCount(0);
});

test("P0-5 denetçi rolünde Onayla/Reddet pasif", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/giris");
  await page.getByRole("button", { name: /Denetçi/ }).click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
  await page.goto("/tahsilat/bildirimler");
  await expect(page.getByTestId("salt-okunur")).toBeVisible();
  const kartlar = page.getByTestId("bildirim-kart");
  expect(await kartlar.count()).toBeGreaterThan(0);
  for (const d of await page.getByTestId("bildirim-onayla").all()) await expect(d).toBeDisabled();
  for (const d of await page.getByTestId("bildirim-reddet").all()) await expect(d).toBeDisabled();
  await page.getByTestId("cikis").click();
});
