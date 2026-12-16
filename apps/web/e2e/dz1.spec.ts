import type { Page } from "@playwright/test";
import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// DZ-1: gider / tahsilat / harici gelir satırlarında ✏️ Düzenle + 🗑 Sil simgeleri.
// Gider: tutarsız alan doğrudan; tutar -> iptal + yeni kayıt; sil + geri al. Tahsilat: tutar -> yeni makbuz. Harici gelir. Yetkisiz rolde simge çizilmez. 1440 + 390.
test.describe.configure({ mode: "serial" });
const EKRAN = "../../demo-ekran/dz1";
const ACIKLAMA = `DZ1 e2e gider ${Math.floor(Math.random() * 90000 + 10000)}`;
const YENI = `${ACIKLAMA} (düzeltildi)`;
const GELIR = `DZ1 e2e kira ${Math.floor(Math.random() * 90000 + 10000)}`;
const acik = (page: Page, id: string) => page.locator(`dialog[open][data-testid="${id}"]`);
const giderSatir = (page: Page, metin: string) => page.locator('[data-testid="gider-satir"]', { hasText: metin });
const tasmaYok = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

async function giris(page: Page, ad: RegExp) {
  await page.goto("/giris");
  await page.getByRole("button", { name: ad }).first().click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}
async function dokunmaAlani(l: ReturnType<Page["getByTestId"]>) {
  const k = (await l.first().boundingBox())!;
  expect(k.width).toBeGreaterThanOrEqual(43.5);
  expect(k.height).toBeGreaterThanOrEqual(43.5);
}
const mizanDengeli = async (page: Page) => {
  const j = await (await page.request.get("/api/finans/denge")).json();
  expect(j.dengeli).toBe(true);
};

test("gider: yeni gider -> Tüm giderler'de ✏️ ve 🗑 simgeleri; tutarsız alan (açıklama) doğrudan güncellenir", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await giris(page, /Yönetici/);
  await page.goto("/giderler?sekme=kayit");
  await page.locator("#g-tutar").fill("1.250,00");
  await page.locator("#g-acik").fill(ACIKLAMA);
  await page.getByTestId("gider-kaydet").click();
  await expect(page.getByTestId("gider-mesaj")).toContainText("Gider kaydedildi");

  await page.goto("/giderler?sekme=liste");
  const s = giderSatir(page, ACIKLAMA);
  await expect(s).toBeVisible({ timeout: 30000 });
  await expect(s).toHaveAttribute("data-tutar", "125000");
  const id0 = (await s.getAttribute("data-gider"))!;
  await expect(s.getByTestId("gider-duzenle-dugme")).toBeVisible();
  await expect(s.getByTestId("gider-sil-dugme")).toBeVisible();
  await expect(s.getByTestId("gider-duzenle-dugme")).toHaveAttribute("title", "Düzenle");
  await dokunmaAlani(s.getByTestId("gider-duzenle-dugme"));
  await dokunmaAlani(s.getByTestId("gider-sil-dugme"));
  await ekranKaydet(page, { path: `${EKRAN}/gider-liste-1440.png`, fullPage: true });

  await s.getByTestId("gider-duzenle-dugme").click();
  const p = acik(page, "gider-duzenle-pencere");
  await expect(p).toBeVisible();
  await expect(p.getByTestId("gider-duzenle-form")).toBeVisible();
  await expect(p.getByTestId("gider-duzenle-kaydet")).toBeDisabled(); // değişiklik yok
  await ekranKaydet(page, { path: `${EKRAN}/gider-duzenle-1440.png` });
  await p.getByTestId("gider-duzenle-aciklama").fill(YENI);
  await expect(p.getByTestId("gider-duzenle-para-notu")).toHaveCount(0); // para etkisi yok -> neden zorunlu değil
  await p.getByTestId("gider-duzenle-kaydet").click();
  await expect(page.getByTestId("gider-duzenle-bildirim").last()).toContainText("Tutar ve muhasebe fişi değişmedi");
  const yeni = giderSatir(page, YENI);
  await expect(yeni).toBeVisible({ timeout: 30000 });
  await expect(yeni).toHaveAttribute("data-gider", id0); // aynı kayıt (yeni kayıt açılmadı)
  await expect(yeni).toHaveAttribute("data-tutar", "125000");
});

test("gider: tutar düzenle -> neden zorunlu; eski kayıt iptal, yeni kayıt açılır (tek işlem), mizan dengeli", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/giderler?sekme=liste");
  const s = giderSatir(page, YENI);
  await expect(s).toBeVisible({ timeout: 30000 });
  const id0 = (await s.getAttribute("data-gider"))!;
  await s.getByTestId("gider-duzenle-dugme").click();
  const p = acik(page, "gider-duzenle-pencere");
  await expect(p.getByTestId("gider-duzenle-form")).toBeVisible();
  await p.getByTestId("gider-duzenle-tutar").fill("1.500,00");
  await expect(p.getByTestId("gider-duzenle-para-notu")).toBeVisible();
  await p.getByTestId("gider-duzenle-kaydet").click();
  await expect(p.getByTestId("gider-duzenle-hata")).toContainText("nedenini yazın");
  await ekranKaydet(page, { path: `${EKRAN}/gider-tutar-duzenle-1440.png` });
  await p.getByTestId("gider-duzenle-neden").fill("Fatura tutarı yanlış girilmişti (e2e)");
  await p.getByTestId("gider-duzenle-kaydet").click();
  await expect(page.getByTestId("gider-duzenle-bildirim").last()).toContainText("Eski kayıt iptal edildi");
  await expect(page.getByTestId("gider-duzenle-bildirim").last()).toContainText("1.500,00");
  const yeni = giderSatir(page, YENI);
  await expect(yeni).toHaveCount(1, { timeout: 30000 }); // eski (IPTAL) listede yok
  await expect(yeni).toHaveAttribute("data-tutar", "150000");
  expect(await yeni.getAttribute("data-gider")).not.toBe(id0);
  await mizanDengeli(page);
});

test("gider: sil (neden zorunlu) -> listeden kalkar; Silinenler'den geri al -> döner", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/giderler?sekme=liste");
  const s = giderSatir(page, YENI);
  await expect(s).toBeVisible({ timeout: 30000 });
  await s.getByTestId("gider-sil-dugme").click();
  const p = acik(page, "gider-sil-pencere");
  await expect(p).toBeVisible();
  await p.getByTestId("gider-sil-onayla").click();
  await expect(p.getByTestId("gider-sil-hata")).toContainText("en az 3");
  await p.getByTestId("gider-sil-neden").fill("Mükerrer girildi (e2e)");
  await p.getByTestId("gider-sil-onayla").click();
  await expect(page.getByTestId("gider-sil-bildirim")).toBeVisible();
  await expect(giderSatir(page, YENI)).toHaveCount(0, { timeout: 30000 });
  await mizanDengeli(page);
  await page.getByTestId("silinenler-gider-tum-anahtar").click();
  await expect(page.getByTestId("silinenler-gider-tum-satir").first()).toContainText("gider");
  await page.getByTestId("silinenler-gider-tum-geri-al").first().click();
  await acik(page, "silinenler-gider-tum-geri-pencere").getByTestId("silinenler-gider-tum-geri-neden").fill("Silme yanlıştı (e2e)");
  await acik(page, "silinenler-gider-tum-geri-pencere").getByTestId("silinenler-gider-tum-geri-onayla").click();
  await expect(page.getByTestId("silinenler-gider-tum-geri-bildirim")).toBeVisible();
  await expect(giderSatir(page, YENI)).toHaveCount(1, { timeout: 30000 });
  await mizanDengeli(page);
});

test("ödemeli gider: silme reddi açık mesajla; tutar ödenenin altına düşürülemez", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/giderler");
  const s = page.getByTestId("odenecek-satir").first();
  await expect(s).toBeVisible();
  const tutarKurus = Number((await s.getAttribute("data-kalan"))!);
  expect(tutarKurus).toBeGreaterThan(0);
  const giderId = (await s.getAttribute("data-gider"))!;
  // 1,00 TL kısmi ödeme
  await s.getByTestId("ode").click();
  await page.locator("#o-tutar").fill("1,00");
  await page.getByTestId("ode-onayla").click();
  await expect(page.getByTestId("gider-mesaj")).toContainText("ödeme yapıldı");
  const satir = page.locator(`[data-testid="odenecek-satir"][data-gider="${giderId}"]`);
  // sil -> reddedilir
  await satir.getByTestId("gider-sil-dugme").click();
  const sp = acik(page, "gider-sil-pencere");
  await expect(sp).toContainText("ödeme yapılmış");
  await sp.getByTestId("gider-sil-neden").fill("silmeyi dene (e2e)");
  await sp.getByTestId("gider-sil-onayla").click();
  await expect(sp.getByTestId("gider-sil-hata")).toContainText("önce gider ödemesini silin");
  await sp.getByTestId("gider-sil-vazgec").click();
  // düzenle: tutarı 0,50'ye indir -> reddedilir
  await satir.getByTestId("gider-duzenle-dugme").click();
  const dp = acik(page, "gider-duzenle-pencere");
  await expect(dp.getByTestId("gider-duzenle-odeme-notu")).toBeVisible();
  await dp.getByTestId("gider-duzenle-tutar").fill("0,50");
  await dp.getByTestId("gider-duzenle-neden").fill("tutarı indir (e2e)");
  await dp.getByTestId("gider-duzenle-kaydet").click();
  await expect(dp.getByTestId("gider-duzenle-hata")).toContainText("altına düşürülemez");
  await ekranKaydet(page, { path: `${EKRAN}/gider-odemeli-engel-1440.png` });
  await dp.getByTestId("gider-duzenle-vazgec").click();
  // ödemeyi geri al (demo kasası eski hale)
  await page.getByTestId("odeme-geri-al").click();
  await page.locator("#ga-gerekce").fill("e2e temizliği");
  await page.getByTestId("geri-al-onayla").click();
  await expect(page.getByTestId("gider-mesaj")).toContainText("Ödeme geri alındı");
});

test("tahsilat: ✏️ + 🗑 simgeleri; tutar düzenle -> eski makbuz İPTAL, yeni makbuz; B-7 borcu yeni tutara göre", async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tahsilat");
  await page.getByLabel("Daire ya da kişi").fill("B-7");
  await page.locator('[data-testid="daire-oneri"][data-daire="B-7"]').click();
  const once = Number(await page.getByTestId("secili-daire").getAttribute("data-borc"));
  await page.getByLabel("Tutar (₺)").fill("1.000,00");
  await page.getByLabel("Para nereye girdi?").selectOption({ label: "Nakit Kasa" });
  await page.getByTestId("tahsilat-onizle").click();
  await expect(page.getByTestId("tahsilat-onizleme")).toBeVisible();
  await page.getByTestId("tahsilat-kaydet").click();
  const no = (await page.getByTestId("tahsilat-sonuc").getAttribute("data-makbuz"))!;

  await page.goto("/tahsilat");
  const satir = page.locator(`[data-testid="makbuz-satir"][data-no="${no}"]`);
  await expect(satir).toHaveAttribute("data-durum", "AKTIF");
  await expect(satir.getByTestId("tahsilat-duzenle-dugme")).toBeVisible();
  await expect(satir.getByTestId("makbuz-iptal")).toBeVisible();
  await expect(satir.getByTestId("makbuz-iptal")).toHaveAttribute("title", /Sil/);
  await dokunmaAlani(satir.getByTestId("tahsilat-duzenle-dugme"));
  await dokunmaAlani(satir.getByTestId("makbuz-iptal"));
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-liste-1440.png`, fullPage: true });
  await satir.getByTestId("tahsilat-duzenle-dugme").click();
  const p = acik(page, "tahsilat-duzenle-pencere");
  await expect(p.getByTestId("tahsilat-duzenle-form")).toBeVisible();
  await expect(p.getByTestId("tahsilat-duzenle-yontem")).toBeDisabled(); // nakit kasa: yalnız nakit
  await p.getByTestId("tahsilat-duzenle-tutar").fill("750,00");
  await p.getByTestId("tahsilat-duzenle-kaydet").click();
  await expect(p.getByTestId("tahsilat-duzenle-hata")).toContainText("nedenini yazın");
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-duzenle-1440.png` });
  await p.getByTestId("tahsilat-duzenle-neden").fill("Tutar yanlış girilmişti (e2e)");
  await p.getByTestId("tahsilat-duzenle-kaydet").click();
  await expect(page.getByTestId("tahsilat-duzenle-bildirim").last()).toContainText("yeni makbuz");
  await expect(page.locator(`[data-testid="makbuz-satir"][data-no="${no}"]`)).toHaveAttribute("data-durum", "IPTAL", { timeout: 30000 });
  const yeniSatir = page.locator('[data-testid="makbuz-satir"][data-durum="AKTIF"][data-daire="B-7"]').first();
  await expect(yeniSatir).toBeVisible();
  expect(await yeniSatir.getAttribute("data-no")).not.toBe(no);
  await mizanDengeli(page);
  const yeniNo = (await yeniSatir.getAttribute("data-no"))!;
  await page.getByLabel("Daire ya da kişi").fill("B-7");
  await page.locator('[data-testid="daire-oneri"][data-daire="B-7"]').click();
  expect(Number(await page.getByTestId("secili-daire").getAttribute("data-borc"))).toBe(once - 75000);
  // temizlik: yeni makbuzu sil (🗑) -> borç ilk haline
  await page.locator(`[data-testid="makbuz-satir"][data-no="${yeniNo}"]`).getByTestId("makbuz-iptal").click();
  await page.getByLabel("Gerekçe (zorunlu)").fill("e2e temizliği");
  await page.getByTestId("iptal-onayla").click();
  await expect(page.locator(`[data-testid="makbuz-satir"][data-no="${yeniNo}"]`)).toHaveAttribute("data-durum", "IPTAL", { timeout: 30000 });
  await mizanDengeli(page);
});

test("harici gelir (kasa): ✏️ + 🗑; açıklama doğrudan, tutar -> iptal + yeni", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/kasa");
  await page.getByTestId("gelir-ac").click();
  await page.locator("#g-tutar").fill("2.500,00");
  await page.locator("#g-acik").fill(GELIR);
  await page.getByTestId("gelir-onayla").click();
  const s = page.locator('[data-testid="gelir-satir"]', { hasText: GELIR });
  await expect(s).toBeVisible({ timeout: 30000 });
  await expect(s.getByTestId("gelir-duzenle-dugme")).toBeVisible();
  await expect(s.getByTestId("gelir-iptal")).toBeVisible();
  await dokunmaAlani(s.getByTestId("gelir-duzenle-dugme"));
  await dokunmaAlani(s.getByTestId("gelir-iptal"));
  await ekranKaydet(page, { path: `${EKRAN}/kasa-gelir-1440.png`, fullPage: true });
  await s.getByTestId("gelir-duzenle-dugme").click();
  const p = acik(page, "gelir-duzenle-pencere");
  await p.getByTestId("gelir-duzenle-aciklama").fill(`${GELIR} B`);
  await p.getByTestId("gelir-duzenle-kaydet").click();
  await expect(page.getByTestId("gelir-duzenle-bildirim").last()).toContainText("Tutar ve muhasebe fişi değişmedi");
  const s2 = page.locator('[data-testid="gelir-satir"]', { hasText: `${GELIR} B` });
  await expect(s2).toBeVisible({ timeout: 30000 });
  await s2.getByTestId("gelir-duzenle-dugme").click();
  await p.getByTestId("gelir-duzenle-tutar").fill("3.000,00");
  await p.getByTestId("gelir-duzenle-kaydet").click();
  await expect(p.getByTestId("gelir-duzenle-hata")).toContainText("nedenini yazın");
  await p.getByTestId("gelir-duzenle-neden").fill("Tutar yanlıştı (e2e)");
  await p.getByTestId("gelir-duzenle-kaydet").click();
  await expect(page.getByTestId("gelir-duzenle-bildirim").last()).toContainText("Eski kayıt iptal edildi");
  await expect(page.locator('[data-testid="gelir-satir"][data-durum="AKTIF"]', { hasText: `${GELIR} B` })).toHaveCount(1, { timeout: 30000 });
  await expect(page.locator('[data-testid="gelir-satir"][data-durum="IPTAL"]', { hasText: `${GELIR} B` })).toHaveCount(1);
  await mizanDengeli(page);
  // 🗑 sil (mevcut iptal akışı)
  await page.locator('[data-testid="gelir-satir"][data-durum="AKTIF"]', { hasText: `${GELIR} B` }).getByTestId("gelir-iptal").click();
  await page.locator("#gi-gerekce").fill("e2e temizliği");
  await page.getByTestId("gelir-iptal-onayla").click();
  await expect(page.locator('[data-testid="gelir-satir"][data-durum="AKTIF"]', { hasText: `${GELIR} B` })).toHaveCount(0, { timeout: 30000 });
});

test("yetkisiz rol (KULLANICI): düzenle/sil simgeleri hiç çizilmez", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await giris(page, /Ayşe/);
  const kapi = page.getByTestId("gizlilik-kapisi");
  if (await kapi.count()) { await kapi.getByTestId("gizlilik-onay").check(); await kapi.getByTestId("gizlilik-kabul").click(); await expect(kapi).toHaveCount(0); }
  await page.goto("/tahsilat");
  await expect(page.getByTestId("makbuz-satir").first()).toBeVisible();
  await expect(page.getByTestId("tahsilat-duzenle-dugme")).toHaveCount(0);
  await expect(page.getByTestId("makbuz-iptal")).toHaveCount(0);
  await page.goto("/giderler?sekme=liste");
  await expect(page.getByTestId("gider-satir").first()).toBeVisible({ timeout: 30000 });
  await expect(page.getByTestId("gider-duzenle-dugme")).toHaveCount(0);
  await expect(page.getByTestId("gider-sil-dugme")).toHaveCount(0);
  await page.goto("/kasa");
  await expect(page.getByTestId("gelir-duzenle-dugme")).toHaveCount(0);
  await expect(page.getByTestId("gelir-iptal")).toHaveCount(0);
});

test("390px: gider listesi + düzenle penceresi taşmaz; simgeler dokunulabilir", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/giderler?sekme=liste");
  const s = page.getByTestId("gider-satir").first();
  await expect(s).toBeVisible({ timeout: 30000 });
  await expect(s.getByTestId("gider-duzenle-dugme")).toBeVisible();
  await dokunmaAlani(s.getByTestId("gider-duzenle-dugme"));
  await dokunmaAlani(s.getByTestId("gider-sil-dugme"));
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/gider-liste-390.png`, fullPage: true });
  await s.getByTestId("gider-duzenle-dugme").click();
  const p = acik(page, "gider-duzenle-pencere");
  await expect(p.getByTestId("gider-duzenle-form")).toBeVisible();
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/gider-duzenle-390.png` });
  await p.getByTestId("gider-duzenle-vazgec").click();
  await page.goto("/tahsilat");
  const m = page.locator('[data-testid="makbuz-satir"][data-durum="AKTIF"]').first();
  await expect(m).toBeVisible();
  await dokunmaAlani(m.getByTestId("tahsilat-duzenle-dugme"));
  await dokunmaAlani(m.getByTestId("makbuz-iptal"));
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-liste-390.png`, fullPage: true });
  await m.getByTestId("tahsilat-duzenle-dugme").click();
  await expect(acik(page, "tahsilat-duzenle-pencere")).toBeVisible();
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-duzenle-390.png` });
});
