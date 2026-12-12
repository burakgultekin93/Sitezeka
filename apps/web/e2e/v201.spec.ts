import type { Page } from "@playwright/test";
import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// V2-01/02: Borçlandır + Cari. Her adım demo durumunu geri alma ile eski haline getirir.
const EKRAN = "../../demo-ekran/v201";

async function b7Net(page: Page): Promise<number> {
  await page.goto("/cari?tur=MALIK&q=B-7");
  const s = page.locator('[data-testid="cari-satir"][data-daire="B-7"]');
  await expect(s).toHaveCount(1);
  return Number(await s.getAttribute("data-net"));
}

// Yaklaşan = vadesi gelmemiş borç (ONAY-24/25); bakiye ekranında daire satırında görünür, cari nete girmez.
async function b7Yaklasan(page: Page): Promise<number> {
  await page.goto("/bakiye");
  const s = page.locator('[data-testid="bakiye-satir"][data-daire="B-7"]');
  await expect(s).toHaveCount(1);
  return Number(await s.getAttribute("data-yaklasan"));
}

async function geriAlGecmisten(page: Page, ad: string) {
  await page.goto("/borclandir");
  await page.getByRole("tab", { name: "İşlem geçmişi" }).click();
  const satir = page.locator('[data-testid="gecmis-satir"][data-durum="UYGULANDI"]').filter({ hasText: ad }).first();
  await satir.getByTestId("gecmis-geri-al").click();
  // gerekçe zorunlu
  await page.getByTestId("geri-al-onayla").click();
  await expect(page.getByTestId("geri-al-hata")).toBeVisible();
  await page.getByLabel("Gerekçe (zorunlu)").fill("e2e denemesi, geri alındı");
  await page.getByTestId("geri-al-onayla").click();
  await expect(page.getByTestId("gecmis-sonuc")).toContainText("geri alındı");
}

test("V2-01 borçlandır: önizle, uygula, mükerrer engeli, geri al; taslak onayla; ekstre", async ({ page }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const net0 = await b7Net(page);
  expect(net0).toBe(458978);
  const yak0 = await b7Yaklasan(page);

  // Önizle: yöntem değişince tutar etiketi değişir
  await page.goto("/borclandir");
  await expect(page.getByLabel("Daire başı tutar (₺)")).toBeVisible();
  await page.getByLabel("Nasıl dağıtılsın?").selectOption("ARSA_PAYI");
  await expect(page.getByLabel("Toplam tutar (₺)")).toBeVisible();
  await page.getByLabel("Toplam tutar (₺)").fill("48.000,00");
  await page.getByTestId("onizle").click();
  await expect(page.getByTestId("onizleme-toplam")).toHaveAttribute("data-kurus", "4800000");
  await expect(page.getByTestId("onizleme-engel")).toHaveCount(0);
  await expect(page.getByTestId("onizleme-pencere")).toBeVisible(); // önizleme pencerede açılır
  await ekranKaydet(page, { path: `${EKRAN}/onizleme.png`, fullPage: true });

  // Düzelt: pencere kapanır, form verisi korunur
  await page.getByTestId("duzelt").click();
  await expect(page.getByTestId("onizleme-pencere")).not.toBeVisible();
  await expect(page.getByLabel("Toplam tutar (₺)")).toHaveValue("48.000,00");
  await page.getByTestId("onizle").click();

  // Uygula -> onay penceresi
  await page.getByTestId("uygula").click();
  await expect(page.getByTestId("uygula-ozet")).toContainText(/\d+ bölüme toplam 48\.000,00 ₺ borç yazılacak\. Emin misiniz\?/);
  await page.getByTestId("uygula-onayla").click();
  await expect(page.getByTestId("uygula-sonuc")).toContainText("Borçlandırıldı"); // sonuç pencerede
  await page.getByTestId("pencere-kapat").click();

  // Mükerrer engeli
  await page.getByTestId("onizle").click();
  await expect(page.getByTestId("onizleme-engel")).toBeVisible();
  await expect(page.getByTestId("onizleme-engel")).toContainText(/zaten|mükerrer|çift/i);
  await expect(page.locator('[data-testid="onizleme-satir"][data-mukerrer="1"]').first()).toBeVisible();
  await expect(page.getByTestId("uygula")).toBeDisabled();
  await ekranKaydet(page, { path: `${EKRAN}/mukerrer.png`, fullPage: true });
  await page.getByTestId("duzelt").click();

  // Vade 2026-12-15 > demo bugünü 2026-11-28: cari net değişmez, Yaklaşan artar
  const net1 = await b7Net(page);
  expect(net1).toBe(net0);
  expect(await b7Yaklasan(page)).toBeGreaterThan(yak0);

  // Geri al (geçmişten, gerekçe zorunlu)
  await geriAlGecmisten(page, "Aralık 2026 aidatı");
  await ekranKaydet(page, { path: `${EKRAN}/gecmis.png`, fullPage: true });
  expect(await b7Net(page)).toBe(458978);
  expect(await b7Yaklasan(page)).toBe(yak0);

  // Bekleyen taslaklar: seed taslağı varsa önizlenir (onaylanmaz; demo için korunur)
  await page.goto("/borclandir");
  await page.getByRole("tab", { name: /Bekleyen taslaklar/ }).click();
  const seed = page.locator('[data-testid="taslak"][data-ad="Aralık 2026 aidatı"]').first();
  if (await seed.count()) {
    await seed.getByTestId("taslak-onizle").click();
    await expect(seed.getByTestId("taslak-ne-olacak")).toContainText(/daireye toplam/);
    await ekranKaydet(page, { path: `${EKRAN}/taslak.png`, fullPage: true });
  }

  // Zamanlanmış işlem oluştur (ileri tarih) -> bekleyenlerde görünür -> onayla -> geri al
  const AD = "E2E deneme borçlandırması";
  await page.goto("/borclandir");
  await page.getByLabel("Nasıl dağıtılsın?").selectOption("ESIT");
  await page.getByLabel("Toplam tutar (₺)").fill("36.000,00");
  await page.getByLabel("Dönem").fill("2027-03");
  await page.getByLabel("Son ödeme tarihi (vade)").fill("2027-03-10");
  await page.getByText("Ek bilgiler (isteğe bağlı)").click();
  await page.getByLabel("Açıklama").fill(AD);
  await page.getByLabel("İleri tarihte uygula").fill("2027-03-01");
  await page.getByTestId("onizle").click();
  await page.getByTestId("uygula").click();
  await expect(page.getByTestId("uygula-ozet")).toContainText(/kaydedilecek/);
  await page.getByTestId("uygula-onayla").click();
  await expect(page.getByTestId("uygula-sonuc")).toContainText("Zamanlandı");
  await page.getByTestId("pencere-kapat").click();
  await page.getByRole("tab", { name: /Bekleyen taslaklar/ }).click();
  const taslak = page.locator(`[data-testid="taslak"][data-ad="${AD}"]`);
  await taslak.getByTestId("taslak-onizle").click();
  await expect(taslak.getByTestId("taslak-ne-olacak")).toContainText(/48 daireye toplam 36\.000,00 ₺/);
  await taslak.getByTestId("taslak-onayla").click();
  await expect(page.getByTestId("taslak-sonuc")).toContainText("onaylandı");
  // Vade 2027-03-10: cari net değişmez, Yaklaşan artar
  expect(await b7Net(page)).toBe(458978);
  expect(await b7Yaklasan(page)).toBeGreaterThan(yak0);
  await geriAlGecmisten(page, AD);
  expect(await b7Net(page)).toBe(458978);
  expect(await b7Yaklasan(page)).toBe(yak0);

  // Planlar sekmesi görünür
  await page.goto("/borclandir");
  await page.getByRole("tab", { name: "Otomatik planlar" }).click();
  await expect(page.getByTestId("planlar")).toBeVisible();
  await page.getByTestId("plan-yeni").click();
  await expect(page.getByLabel("Her ayın kaçında taslak hazırlansın?")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/planlar.png`, fullPage: true });

  // Mobil
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/borclandir");
  await ekranKaydet(page, { path: `${EKRAN}/mobil-borclandir.png`, fullPage: true });
});

test("V2-02 cari: kiracılar, borçlular, B-7 ekstresi, yazdır görünümü", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/cari?tur=KIRACI");
  expect(await page.getByTestId("cari-satir").count()).toBeGreaterThan(0);
  await page.goto("/cari?tur=MALIK&borclu=1");
  const borclu = await page.getByTestId("cari-satir").count();
  expect(borclu).toBeGreaterThan(0);
  for (const s of await page.getByTestId("cari-satir").all()) expect(Number(await s.getAttribute("data-net"))).toBeGreaterThan(0);
  await page.goto("/cari?tur=TEDARIKCI");
  await expect(page.getByTestId("cari-satir").first()).toBeVisible();

  // Daire bakiyesinden ekstreye
  await page.goto("/bakiye/B-7");
  await page.getByTestId("cari-ekstre-link").first().click();
  await expect(page).toHaveURL(/\/cari\/.+/);
  await expect(page.getByTestId("ekstre-kapanis")).toContainText("4.589,78 ₺");
  expect(await page.getByTestId("ekstre-satir").count()).toBeGreaterThan(0);
  await ekranKaydet(page, { path: `${EKRAN}/ekstre.png`, fullPage: true });

  // Dönem filtresi: boş aralık -> boş durum
  const url = page.url().split("?")[0]!;
  await page.goto(`${url}?baslangic=2030-01-01&bitis=2030-12-31`);
  await expect(page.getByText("Bu aralıkta hareket yok")).toBeVisible();
  await page.goto(url);

  // Yazdır görünümü
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("yazdir-baslik")).toBeVisible();
  await expect(page.getByTestId("yazdir-baslik")).toContainText("Cari Hesap Ekstresi");
  await expect(page.getByRole("navigation", { name: "Ana menü" })).toBeHidden();
  await ekranKaydet(page, { path: `${EKRAN}/yazdir.png`, fullPage: true });
  await page.emulateMedia({ media: "screen" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await ekranKaydet(page, { path: `${EKRAN}/mobil-ekstre.png`, fullPage: true });
});

test("BR-2 borçlandır: m² sütunu, tüm satırlar, yuvarlama seçimi, onay penceresi; mobil tam ekran", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/borclandir");
  await expect(page.getByTestId("yuvarlama-alani")).toBeVisible();
  await expect(page.getByLabel("Yok")).toBeChecked(); // varsayılan
  await page.getByLabel("Nasıl dağıtılsın?").selectOption("M2");
  await expect(page.getByTestId("form-m2-toplam")).toContainText("Toplam m²");
  await page.getByLabel("Toplam tutar (₺)").fill("48.000,00");
  await ekranKaydet(page, { path: "../../demo-ekran/borclandir/form-1440.png", fullPage: true });
  await page.getByLabel("10 TL").check({ force: true });
  await expect(page.getByLabel("Yukarı")).toBeVisible();
  await page.getByTestId("onizle").click();
  await expect(page.getByTestId("onizleme-pencere")).toBeVisible();
  const n = Number(await page.getByTestId("onizleme-daire").innerText());
  await expect(page.getByTestId("onizleme-satir")).toHaveCount(n); // hiçbir satır kesilmez
  await expect(page.getByTestId("onizleme-m2")).not.toHaveText("-");
  await expect(page.getByTestId("onizleme-fark")).toBeVisible();
  await expect(page.getByTestId("pencere-alt")).toBeInViewport();
  await ekranKaydet(page, { path: "../../demo-ekran/borclandir/onizleme-1440.png" });
  await page.getByTestId("uygula").click();
  await expect(page.getByTestId("uygula-ozet")).toContainText("Emin misiniz?");
  await ekranKaydet(page, { path: "../../demo-ekran/borclandir/onay-1440.png" });
  await page.getByTestId("uygula-vazgec").click();
  await page.getByTestId("duzelt").click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/borclandir");
  await page.getByLabel("Nasıl dağıtılsın?").selectOption("M2");
  await page.getByLabel("Toplam tutar (₺)").fill("48.000,00");
  await ekranKaydet(page, { path: "../../demo-ekran/borclandir/form-390.png", fullPage: true });
  await page.getByTestId("onizle").click();
  await expect(page.getByTestId("pencere-alt")).toBeInViewport();
  await ekranKaydet(page, { path: "../../demo-ekran/borclandir/onizleme-390.png" });
  await page.getByTestId("uygula").click();
  await ekranKaydet(page, { path: "../../demo-ekran/borclandir/onay-390.png" });
});
