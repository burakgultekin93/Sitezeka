import type { Page } from "@playwright/test";
import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// V2-03/04: Tahsilat + makbuz, kasa/virman, giderler/kısmi ödeme, banka adaptörü (mizan dengesi).
// Her test demo durumunu geri alır; son test demo verisini seed'e döndürür.
const EKRAN = "../../demo-ekran/v203";
test.describe.configure({ mode: "serial" });

async function daireSec(page: Page, kod: string): Promise<number> {
  await page.goto("/tahsilat");
  await page.getByLabel("Daire ya da kişi").fill(kod);
  await page.locator(`[data-testid="daire-oneri"][data-daire="${kod}"]`).click();
  return Number(await page.getByTestId("secili-daire").getAttribute("data-borc"));
}

async function mizanDengeli(page: Page) {
  const r = await page.request.get("/api/finans/denge");
  expect(r.status()).toBe(200);
  const j = await r.json();
  expect(j.dengeli).toBe(true);
  expect(j.toplamBorcKurus).toBe(j.toplamAlacakKurus);
}

test("V2-03 tahsilat: önizle, kaydet, makbuz yazıyla, iptal; B-7 borcu geri döner", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const once = await daireSec(page, "B-7");
  expect(once).toBe(458978);
  await expect(page.getByTestId("secili-daire")).toContainText("B-7");
  await page.getByLabel("Tutar (₺)").fill("1.000,00");
  await page.getByLabel("Para nereye girdi?").selectOption({ label: "Nakit Kasa" });

  // Önizleme: kalem dağılımı ve kalan
  await page.getByTestId("tahsilat-onizle").click();
  await expect(page.getByTestId("tahsilat-onizleme")).toBeVisible();
  expect(await page.getByTestId("onizleme-kirilim").count()).toBeGreaterThan(0);
  await expect(page.getByTestId("onizleme-kalan")).toHaveAttribute("data-kurus", "358978");
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-onizleme.png`, fullPage: true });

  // Kaydet -> makbuz
  await page.getByTestId("tahsilat-kaydet").click();
  const sonuc = page.getByTestId("tahsilat-sonuc");
  await expect(sonuc).toBeVisible();
  const no = (await sonuc.getAttribute("data-makbuz"))!;
  expect(no).toMatch(/^\d{4}-\d{6}$/);
  await page.getByTestId("makbuz-ac").click();
  await expect(page).toHaveURL(new RegExp(`/makbuz/${no}`));
  await expect(page.getByTestId("makbuz-yazi")).toContainText("Bin Türk Lirası");
  await expect(page.getByTestId("makbuz-tutar")).toHaveAttribute("data-kurus", "100000");
  await expect(page.getByTestId("makbuz-taslak")).toContainText("Site içi tahsilat makbuzudur");
  await expect(page.getByTestId("makbuz")).toContainText("Nakit Kasa");
  await ekranKaydet(page, { path: `${EKRAN}/makbuz.png`, fullPage: true });
  await page.emulateMedia({ media: "print" });
  await ekranKaydet(page, { path: `${EKRAN}/makbuz-yazdir.png` });
  await page.emulateMedia({ media: "screen" });

  // B-7 borcu düştü
  expect(await daireSec(page, "B-7")).toBe(358978);

  // İptal: gerekçe zorunlu
  await page.goto("/tahsilat");
  const satir = page.locator(`[data-testid="makbuz-satir"][data-no="${no}"]`);
  await expect(satir).toHaveAttribute("data-durum", "AKTIF");
  await satir.getByTestId("makbuz-iptal").click();
  await page.getByTestId("iptal-onayla").click();
  await expect(page.getByTestId("iptal-hata")).toBeVisible();
  await page.getByLabel("Gerekçe (zorunlu)").fill("e2e denemesi, geri alındı");
  await page.getByTestId("iptal-onayla").click();
  await expect(page.getByTestId("iptal-sonuc")).toContainText("iptal edildi");
  await expect(page.locator(`[data-testid="makbuz-satir"][data-no="${no}"]`)).toHaveAttribute("data-durum", "IPTAL");
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-iptal-sonrasi.png`, fullPage: true });
  expect(await daireSec(page, "B-7")).toBe(458978);

  // İptal damgası makbuzda
  await page.goto(`/makbuz/${no}`);
  await expect(page.getByTestId("makbuz")).toHaveAttribute("data-durum", "IPTAL");
  await expect(page.getByTestId("makbuz-iptal-bilgi")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/makbuz-iptal.png`, fullPage: true });
  await mizanDengeli(page);

  // Tablet görünümü
  await page.setViewportSize({ width: 820, height: 1100 });
  await page.goto("/tahsilat");
  await ekranKaydet(page, { path: `${EKRAN}/tahsilat-tablet.png`, fullPage: true });
});

test("V2-03 kasa: virman kasa->banka, bakiyeler, ters virman; yetersiz bakiye uyarısı", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/kasa");
  const bak = async () => {
    const m: Record<string, number> = {};
    for (const k of await page.getByTestId("kasa-kart").all()) m[(await k.getAttribute("data-ad"))!] = Number(await k.getAttribute("data-bakiye"));
    return { m, toplam: Number(await page.getByTestId("kasa-toplam").getAttribute("data-kurus")) };
  };
  const b0 = await bak();
  const nakit = "Nakit Kasa", banka = "Banka-1 (aidat)";
  expect(Object.keys(b0.m)).toEqual(expect.arrayContaining([nakit, banka]));
  await ekranKaydet(page, { path: `${EKRAN}/kasa.png`, fullPage: true });

  const virman = async (kaynak: string, hedef: string, tutar: string) => {
    await page.getByTestId("virman-ac").click();
    const kOpt = page.getByLabel("Paranın çıktığı hesap").locator("option").filter({ hasText: kaynak }).first();
    await page.getByLabel("Paranın çıktığı hesap").selectOption((await kOpt.getAttribute("value")) as string);
    const hOpt = page.getByLabel("Paranın gireceği hesap").locator("option").filter({ hasText: hedef }).first();
    await page.getByLabel("Paranın gireceği hesap").selectOption(await hOpt.getAttribute("value") as string);
    await page.getByLabel("Tutar (₺)").fill(tutar);
  };

  // yetersiz bakiye uyarısı
  await virman(nakit, banka, "9.999.999,00");
  await expect(page.getByTestId("virman-uyari")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/virman-uyari.png` });
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("virman-pencere")).not.toBeVisible();

  // gerçek virman
  await virman(nakit, banka, "500,00");
  await expect(page.getByTestId("virman-uyari")).toHaveCount(0);
  await page.getByTestId("virman-onayla").click();
  await expect(page.getByTestId("kasa-mesaj")).toContainText("Virman yapıldı");
  await expect.poll(async () => (await bak()).m[nakit]).toBe(b0.m[nakit]! - 50000);
  const b1 = await bak();
  expect(b1.m[banka]).toBe(b0.m[banka]! + 50000);
  expect(b1.toplam).toBe(b0.toplam);
  await ekranKaydet(page, { path: `${EKRAN}/virman-sonrasi.png`, fullPage: true });

  // ters virman
  await virman(banka, nakit, "500,00");
  await page.getByTestId("virman-onayla").click();
  await expect.poll(async () => (await bak()).m[nakit]).toBe(b0.m[nakit]);
  const b2 = await bak();
  expect(b2.m[banka]).toBe(b0.m[banka]);

  // aynı hesaba virman engellenir
  await page.getByTestId("virman-ac").click();
  const ayni = await page.getByLabel("Paranın çıktığı hesap").inputValue();
  await page.getByLabel("Paranın gireceği hesap").selectOption(ayni);
  await page.getByLabel("Tutar (₺)").fill("1,00");
  await page.getByTestId("virman-onayla").click();
  await expect(page.getByTestId("pencere-hata")).toContainText("aynı");
  await page.keyboard.press("Escape");

  // kasa defteri: kapanış = kart bakiyesi
  await page.getByTestId("kasa-kart").filter({ hasText: banka }).click();
  await expect(page.getByTestId("defter-kapanis")).toHaveAttribute("data-kurus", String(b2.m[banka]));
  await ekranKaydet(page, { path: `${EKRAN}/kasa-defteri.png`, fullPage: true });
  await mizanDengeli(page);
});

test("V2-03 giderler: Ekim asansör kısmi ödeme, kalan, geri al; tedarikçi ekstre bağlantısı", async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/giderler");
  await expect(page.getByTestId("foto-fatura")).toHaveAttribute("href", "/faturalar");
  const toplam0 = Number(await page.getByTestId("odenecek-toplam").getAttribute("data-kurus"));
  const satir = page.getByTestId("odenecek-satir").filter({ hasText: "ASANSOR" }).filter({ hasText: "15.10.2026" });
  await expect(satir).toHaveCount(1);
  const gider = (await satir.getAttribute("data-gider"))!;
  const kalan0 = Number(await satir.getAttribute("data-kalan"));
  expect(kalan0).toBe(480000);
  await ekranKaydet(page, { path: `${EKRAN}/giderler-odenecek.png`, fullPage: true });

  await satir.getByTestId("ode").click();
  await page.getByLabel("Ödenecek tutar (₺)").fill("1.000,00");
  await page.getByTestId("ode-onayla").click();
  await expect(page.getByTestId("gider-mesaj")).toContainText("Kalan: 3.800,00 ₺");
  const yeni = page.locator(`[data-testid="odenecek-satir"][data-gider="${gider}"]`);
  await expect(yeni).toHaveAttribute("data-kalan", "380000");
  await expect(page.getByTestId("odenecek-toplam")).toHaveAttribute("data-kurus", String(toplam0 - 100000));
  await ekranKaydet(page, { path: `${EKRAN}/giderler-kismi-odeme.png`, fullPage: true });

  // geri al (gerekçe zorunlu)
  await page.getByTestId("odeme-geri-al").click();
  await page.getByTestId("geri-al-onayla").click();
  await expect(page.getByTestId("gider-hata")).toBeVisible();
  await page.getByLabel("Gerekçe (zorunlu)").fill("e2e denemesi, geri alındı");
  await page.getByTestId("geri-al-onayla").click();
  await expect(page.getByTestId("gider-mesaj")).toContainText("geri alındı");
  await expect(page.locator(`[data-testid="odenecek-satir"][data-gider="${gider}"]`)).toHaveAttribute("data-kalan", "480000");
  await expect(page.getByTestId("odenecek-toplam")).toHaveAttribute("data-kurus", String(toplam0));

  // fazla ödeme engeli
  await page.locator(`[data-testid="odenecek-satir"][data-gider="${gider}"]`).getByTestId("ode").click();
  await page.getByLabel("Ödenecek tutar (₺)").fill("9.000,00");
  await page.getByTestId("ode-onayla").click();
  await expect(page.getByTestId("gider-hata")).toContainText("geçemez");
  await page.keyboard.press("Escape");

  // tedarikçiler -> cari ekstre
  await page.getByRole("tab", { name: "Tedarikçiler" }).click();
  await expect(page.getByTestId("tedarikci-satir").first()).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/giderler-tedarikciler.png`, fullPage: true });
  await page.getByTestId("tedarikci-satir").filter({ hasText: "ASANSOR" }).getByTestId("ekstre-bag").click();
  await expect(page).toHaveURL(/\/cari\/.+/);
  await expect(page.getByTestId("ekstre-kapanis")).toBeVisible();

  // gider kaydı formu görünür
  await page.goto("/giderler?sekme=kayit");
  await expect(page.getByLabel("Ana grup")).toBeVisible(); // GD-1: iki seviyeli grup
  await expect(page.getByLabel("Alt grup")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/giderler-kayit.png`, fullPage: true });
  await mizanDengeli(page);
});

test("V2-04 adaptörler: banka toplu onay ve fatura sonrası mizan dengeli; sıfırla temizler", async ({ page }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const sifirla = async () => {
    await page.goto("/banka");
    await page.getByRole("button", { name: "Demo verisini sıfırla" }).click();
    await expect(page.getByTestId("ozet-serit")).toBeVisible({ timeout: 60000 });
    await expect(page.getByRole("status").filter({ hasText: "sıfırlandı" })).toBeVisible({ timeout: 60000 });
  };
  await sifirla();
  await mizanDengeli(page);
  const kasa0 = await (async () => { await page.goto("/kasa"); return Number(await page.getByTestId("kasa-toplam").getAttribute("data-kurus")); })();

  await page.goto("/banka");
  await page.getByTestId("toplu-onay").click();
  await page.getByTestId("onayi-bitir").click();
  await expect(page.getByRole("status").filter({ hasText: "ödeme kaydedildi" })).toBeVisible({ timeout: 60000 });
  await mizanDengeli(page);
  await page.goto("/kasa");
  const kasa1 = Number(await page.getByTestId("kasa-toplam").getAttribute("data-kurus"));
  expect(kasa1).toBeGreaterThan(kasa0);
  await ekranKaydet(page, { path: `${EKRAN}/kasa-banka-onayi-sonrasi.png`, fullPage: true });

  // sıfırla: fişler dahil temiz
  await sifirla();
  await mizanDengeli(page);
  await page.goto("/kasa");
  expect(Number(await page.getByTestId("kasa-toplam").getAttribute("data-kurus"))).toBe(kasa0);
});
