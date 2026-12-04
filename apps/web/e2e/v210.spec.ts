import { test, expect } from "@playwright/test";

// V2-10 hukuk: 4 ihtar adayı -> toplu ihtar (daire başı .docx + birleşik) -> icrada rozeti -> dosyayı kapat
test("hukuk: ihtar adayları, belgeler indirilir, icrada rozeti, dosya kapanır", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/hukuk");
  await expect(page.getByTestId("taslak-uyari")).toHaveText("TASLAK — AVUKAT ONAYI BEKLİYOR");
  await expect(page.getByTestId("aday-satir")).toHaveCount(4);
  for (const k of ["B-3", "B-7", "B-11", "B-14"]) await expect(page.locator(`[data-testid="aday-satir"][data-daire="${k}"]`)).toBeVisible();

  // P1-7b seed'i: B-3 ve B-14 zaten icra dosyasında (onay kutusu kapalı); "Tümünü seç" yalnız B-7 ve B-11'i seçer.
  await expect(page.getByRole("checkbox", { name: "B-3 seç" })).toBeDisabled();
  await expect(page.getByRole("checkbox", { name: "B-14 seç" })).toBeDisabled();
  await page.getByRole("checkbox", { name: "Tümünü seç" }).check();
  await expect(page.getByTestId("ihtar-hazirla")).toContainText("2 daire");
  await page.getByTestId("ihtar-hazirla").click();
  await page.getByTestId("ihtar-uret").click();
  const sonuc = page.getByTestId("ihtar-sonuc");
  await expect(sonuc).toContainText("2 ihtar belgesi hazır");
  await expect(sonuc).toContainText("Yalnız yönetici içindir");
  const linkler = await page.getByTestId("ihtar-indir").evaluateAll((a) => (a as HTMLAnchorElement[]).map((x) => x.getAttribute("href")!));
  expect(linkler).toHaveLength(2);
  for (const l of [...linkler, (await page.getByTestId("ihtar-birlesik").getAttribute("href"))!]) {
    const r = await request.get(l);
    expect(r.status(), l).toBe(200);
    expect(r.headers()["content-type"]).toContain("wordprocessingml");
  }

  // Dosyalar: B-7'yi icrada yap
  await page.getByTestId("sekme-dosyalar").click();
  const b7 = page.locator('[data-testid="dosya-kart"][data-daire="B-7"]');
  await expect(b7.getByTestId("asama-rozet")).toHaveText("İhtar");
  await b7.getByTestId("icra-on-bilgi").click();
  await expect(page.getByTestId("hukuk-bildirim")).toContainText("icra ön bilgi formu hazırlandı");
  await expect(b7.getByTestId("dosya-belge")).toHaveCount(2);
  await b7.getByTestId("icrada-isaretle").click();
  await page.getByTestId("durum-not").fill("avukata devredildi");
  await page.getByTestId("durum-onayla").click();
  await expect(b7.getByTestId("asama-rozet")).toHaveText("İcrada");

  await page.goto("/daireler");
  await expect(page.locator("tr", { hasText: "B-7" }).getByTestId("icrada-rozet")).toBeVisible();

  // Kapat: not zorunlu
  await page.goto("/hukuk?sekme=dosyalar");
  await page.getByRole("tab", { name: /Hukuk dosyaları/ }).click();
  for (const k of ["B-7", "B-11"]) { // B-3 / B-14 seed icra dosyası (IcraDosyasi): bu ekrandan kapatılmaz
    const kart = page.locator(`[data-testid="dosya-kart"][data-daire="${k}"]`);
    await kart.getByTestId("dosya-kapat").click();
    await expect(page.getByTestId("durum-onayla")).toBeDisabled();
    await page.getByTestId("durum-not").fill("e2e denemesi: borç ödendi");
    await page.getByTestId("durum-onayla").click();
    await expect(kart.getByTestId("asama-rozet")).toHaveText("Kapandı");
  }
  await page.goto("/daireler");
  await expect(page.getByTestId("icrada-rozet")).toHaveCount(3); // yalnız 3 seed icra dosyası kaldı
});

test("genel kurul: vekil satırında vekâletname indirilir", async ({ page, request }) => {
  await page.goto("/genel-kurul");
  await page.getByTestId("adim-2").click();
  await page.getByRole("button", { name: "B-7 Vekil" }).click();
  await page.getByLabel("Vekilin adı soyadı").fill("Demo Vekil");
  await page.getByLabel("Vekâletname belge no").fill("VK-901");
  await page.getByRole("button", { name: "Vekil olarak kaydet" }).click();
  const link = page.getByTestId("vekaletname-B-7");
  await expect(link).toContainText("Vekâletname indir");
  const r = await request.get((await link.getAttribute("href"))!);
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toContain("wordprocessingml");
  await page.getByRole("button", { name: "B-7 Gelmedi" }).click(); // temizlik
  await expect(link).toHaveCount(0);
});
