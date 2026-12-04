import { expect, test } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";

// V2-05: rapor seti ekranları. Rakamlar raporun kendi kanıt alanlarına (rozet, toplam satırı, API) dayanır; seed'e değil.
const EKRAN = "../../demo-ekran/v205";
const TURLER = ["gelir-gider", "mizan", "bilanco", "isletme-defteri", "butce", "tahsilat", "borclu", "yaslandirma", "cari-ekstre", "kasa-defteri", "gider", "denetim", "faaliyet"];
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

test("V2-05 rapor listesi: 4 grup, 13 kart", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/raporlar");
  await expect(page.getByRole("heading", { name: "Raporlar", level: 1 })).toBeVisible();
  await expect(page.getByTestId("rapor-grubu")).toHaveCount(4);
  for (const t of TURLER) await expect(page.getByTestId(`rapor-karti-${t}`)).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/rapor-listesi.png`, fullPage: true });
});

for (const tur of TURLER) {
  test(`V2-05 ${tur}: açılır, kanıt rozeti yeşil, Excel/Word 200`, async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/raporlar/${tur}?donem=bu-yil`);
    await expect(page.getByTestId("rapor-sayfasi")).toBeVisible();
    await expect(page.getByTestId("rapor-hata")).toHaveCount(0);
    await expect(page.getByTestId("kanit-rozeti")).toHaveAttribute("data-durum", "tamam");
    if (tur === "denetim" || tur === "faaliyet") {
      await expect(page.getByTestId("taslak-uyari")).toContainText("TASLAK — AVUKAT ONAYI BEKLİYOR");
      const href = (await page.getByTestId("word-indir").getAttribute("href"))!;
      const r = await page.request.get(href);
      expect(r.status()).toBe(200);
      expect(r.headers()["content-type"]).toContain("wordprocessingml");
    } else {
      const href = (await page.getByTestId("excel-indir").getAttribute("href"))!;
      const r = await page.request.get(href);
      expect(r.status()).toBe(200);
      expect(r.headers()["content-type"]).toContain(XLSX);
    }
  });
}

test("V2-05 borçlu listesi toplamı = panel toplam alacak", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  const panel = Number(await page.getByTestId("panel-toplam-alacak").getAttribute("data-kurus"));
  expect(panel).toBeGreaterThan(0);
  await page.goto("/raporlar/borclu?donem=bu-yil");
  const toplam = Number(await page.getByTestId("rapor-toplam").locator('[data-kolon="toplam"]').getAttribute("data-kurus"));
  expect(toplam).toBe(panel);
});

test("V2-05 gelir-gider: öne çıkanlar kutusu, mizan ve bilanço ekranları, dönem seçici", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/raporlar/gelir-gider?donem=bu-yil");
  const kutu = page.getByTestId("one-cikanlar");
  await expect(kutu).toBeVisible();
  await expect(kutu).toContainText("otomatik açıklama");
  await ekranKaydet(page, { path: `${EKRAN}/gelir-gider-aciklamali.png`, fullPage: true });
  await page.goto("/raporlar/mizan?donem=bu-yil");
  await expect(page.getByTestId("rapor-toplam")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/mizan.png`, fullPage: true });
  await page.goto("/raporlar/bilanco");
  await ekranKaydet(page, { path: `${EKRAN}/bilanco.png`, fullPage: true });
  // dönem seçici
  await page.getByTestId("donem-gecen-ay").click();
  await expect(page).toHaveURL(/donem=gecen-ay/);
  await page.getByTestId("donem-ozel").click();
  await expect(page.getByTestId("ozel-donem-formu")).toBeVisible();
  // ters aralık: açıklayıcı hata, çökme yok
  await page.goto("/raporlar/mizan?donem=ozel&baslangic=2026-11-20&bitis=2026-11-01");
  await expect(page.getByTestId("rapor-hata")).toBeVisible();
});

test("V2-05 yazdır görünümünde menü gizli, başlık görünür", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/raporlar/mizan?donem=bu-yil");
  await expect(page.getByRole("navigation").first()).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("navigation")).toHaveCount(await page.getByRole("navigation").count());
  for (const n of await page.getByRole("navigation").all()) await expect(n).toBeHidden();
  await expect(page.getByTestId("yazdir-baslik")).toBeVisible();
  await expect(page.getByTestId("rapor-yazdir")).toBeHidden();
  await ekranKaydet(page, { path: `${EKRAN}/yazdir.png`, fullPage: true });
  await page.emulateMedia({ media: "screen" });
});

test("V2-05 mobil ve panel kısayolu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/raporlar");
  await ekranKaydet(page, { path: `${EKRAN}/mobil.png`, fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await expect(page.getByTestId("panel-raporlar")).toBeVisible();
  await page.getByTestId("panel-rapor-mizan").click();
  await expect(page).toHaveURL(/\/raporlar\/mizan/);
});
