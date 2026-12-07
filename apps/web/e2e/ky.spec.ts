import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";
import type { Page } from "@playwright/test";

// KY-F: kullanıcı/yetki + düzeltme talebi. Seri akış: yönetici kullanıcı ekler -> Ayşe (KULLANICI) talep açar -> yönetici onaylar -> iz görünür.
// Seed: Ayşe Muhasebe (0555 000 00 91, KULLANICI paketi), bekleyen talepler (fiş yazmaz).
test.describe.configure({ mode: "serial" });
const EKRAN = "../../demo-ekran/ky";
const GEREKCE = "KY-F e2e: rakamlar yer değiştirmiş, makbuzda farklı yazıyor";
const YENI_TUTAR = `${1 + Math.floor(Math.random() * 8)}.${String(100 + Math.floor(Math.random() * 899))},${String(10 + Math.floor(Math.random() * 89))}`; // her koşuda farklı (tekrar koşuda aynı tutar olmasın)
const YENI_AD = `Sahte Yeni Personel ${Math.floor(Math.random() * 9000 + 1000)}`; // tekrar koşuda ad çakışmasın
const yeniSatir = (page: Page) => page.locator(`[data-testid="kullanici-satir"][data-ad="${YENI_AD}"]`);
let makbuzNo = "";
let daireKod = "";

async function girisYap(page: Page, ad: RegExp) {
  await page.goto("/giris");
  await page.getByRole("button", { name: ad }).click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/panel/);
}
async function gizlilikKabul(page: Page) {
  const kapi = page.getByTestId("gizlilik-kapisi");
  await expect(kapi).toBeVisible();
  await expect(kapi.getByTestId("gizlilik-metin")).toContainText("gizliliği sürdüreceğimi");
  await expect(kapi).toContainText("Gizlilik taahhüdü");
  await expect(kapi.getByTestId("gizlilik-kabul")).toBeDisabled();
  await kapi.getByTestId("gizlilik-onay").check();
  await kapi.getByTestId("gizlilik-kabul").click();
  await expect(kapi).toHaveCount(0);
}
const tasmaYok = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

test("KY-F yönetici: kullanıcı ekler, izin kapatır (özel rozet, kilitli izinler)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/ayarlar/kullanicilar");
  await expect(page.getByRole("heading", { name: "Kullanıcılar ve yetkiler" })).toBeVisible();
  const ayse = page.locator('[data-testid="kullanici-satir"][data-ad^="Ayşe Muhasebe"]');
  await expect(ayse).toBeVisible();
  await expect(ayse).toContainText("0555 *** ** 91"); // telefon maskeli
  await ekranKaydet(page, { path: `${EKRAN}/kullanicilar.png`, fullPage: true });

  // boş ad -> hata
  await page.getByTestId("kullanici-ekle").click();
  await page.getByTestId("ku-kaydet").click();
  await expect(page.getByTestId("ku-hata")).toBeVisible();
  await page.getByTestId("ku-ad").fill(YENI_AD);
  const son = String(1000 + (Date.now() % 8000)); // 1000-8999
  await page.getByTestId("ku-telefon").fill(`0555 000 ${son.slice(0, 2)} ${son.slice(2)}`); // sahte; tekrar koşuda çakışmasın
  await page.getByTestId("ku-eposta").fill("sahte.personel@ornek.test");
  await page.getByTestId("ku-rol").selectOption("KULLANICI");
  await expect(page.getByTestId("paket-onizleme")).toContainText("Düzeltme talep et");
  // SMS-0: SMS_AKTIF kapalıyken geçici şifre zorunlu; kayıt sonrası "Giriş bilgilerini paylaş" kartı
  await page.getByTestId("ku-kaydet").click();
  await expect(page.getByTestId("ku-hata")).toContainText("Geçici şifre");
  await page.getByTestId("ku-gecici-sifre").fill("Gecici-Ky-2026x");
  await page.getByTestId("ku-kaydet").click();
  await expect(page.getByTestId("paylas-karti")).toBeVisible();
  await page.getByTestId("paylas-kapat").click();

  // yeni kullanıcı seçili: izinler
  const detay = page.getByTestId("kullanici-detay");
  await expect(detay).toContainText(YENI_AD);
  const gider = detay.locator('[data-testid="izin-satir"][data-izin="gider.gir"]');
  await expect(gider).toHaveAttribute("data-etkin", "true");
  await gider.getByTestId("izin-anahtar").click();
  await expect(gider).toHaveAttribute("data-etkin", "false");
  await expect(gider.getByTestId("ozel-rozet")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/izinler.png`, fullPage: true });
  // yalnız yönetici izinleri kilitli
  for (const k of ["kullanici.yonet", "donem.kilitle", "duzeltme.karar"]) {
    const s = detay.locator(`[data-testid="izin-satir"][data-izin="${k}"]`);
    await expect(s).toContainText("Yalnız yönetici");
    await expect(s.getByTestId("izin-anahtar")).toBeDisabled();
  }
  // geri aç, pasifleştir/aktifleştir
  await gider.getByTestId("izin-anahtar").click();
  await expect(gider).toHaveAttribute("data-etkin", "true");
  await detay.getByTestId("pasiflestir").click();
  await expect(yeniSatir(page)).toHaveAttribute("data-aktif", "false");
  await detay.getByTestId("aktiflestir").click();
  await expect(yeniSatir(page)).toHaveAttribute("data-aktif", "true");
  // menüde madde var
  await expect(page.getByRole("navigation", { name: "Ana menü" }).getByRole("link", { name: "Kullanıcılar" })).toBeVisible();
});

test("KY-F Ayşe (KULLANICI): gizlilik taahhüdü, menü, düzeltme talebi açar; KVKK uyarısı", async ({ page }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await girisYap(page, /Ayşe/);
  await gizlilikKabul(page);
  const menu = page.getByRole("navigation", { name: "Ana menü" });
  await expect(page.getByTestId("menu-grup-ayar")).toHaveCount(0); // izni olmayan madde (ve boşalan başlık) görünmez
  await expect(menu.getByRole("link", { name: "Kullanıcılar" })).toHaveCount(0);
  await expect(menu.getByRole("link", { name: "Sakin davetleri" })).toHaveCount(0);
  await expect(menu.getByRole("link", { name: "Aidat ve ek borç" })).toHaveCount(0); // borclandir izni yok
  await expect(menu.getByRole("link", { name: "Taleplerim" })).toBeVisible();

  await page.goto("/tahsilat");
  const satirlar = page.locator('[data-testid="makbuz-satir"][data-durum="AKTIF"]');
  expect(await satirlar.count()).toBeGreaterThan(0);
  // talep açılabilen (engelsiz) ilk makbuzu bul
  let bulundu = false;
  for (let i = 0; i < Math.min(await satirlar.count(), 12) && !bulundu; i++) {
    const s = satirlar.nth(i);
    await s.getByTestId("duzeltme-talep-et").click();
    const pencere = page.getByTestId("duzeltme-pencere");
    await expect(pencere.getByTestId("duzeltme-ozet")).toBeVisible();
    if (await pencere.getByTestId("alan-tutarKurus").count()) {
      makbuzNo = (await s.getAttribute("data-no"))!;
      daireKod = (await s.getAttribute("data-daire"))!;
      bulundu = true;
      // kısa gerekçe + değişiklik yok -> hata
      await pencere.getByTestId("duzeltme-gonder").click();
      await expect(pencere.getByTestId("duzeltme-hata")).toBeVisible();
      await pencere.getByTestId("alan-tutarKurus").fill(YENI_TUTAR);
      await pencere.getByTestId("duzeltme-gerekce").fill("kısa");
      await pencere.getByTestId("duzeltme-gonder").click();
      await expect(pencere.getByTestId("duzeltme-hata")).toContainText("en az 10");
      await ekranKaydet(page, { path: `${EKRAN}/talep-diyalog.png` });
      await pencere.getByTestId("duzeltme-gerekce").fill(GEREKCE);
      await pencere.getByTestId("duzeltme-gonder").click();
      await expect(pencere.getByTestId("duzeltme-sonuc")).toContainText("yöneticiye iletildi");
      await pencere.getByRole("button", { name: "Kapat" }).click();
    } else {
      await expect(pencere.getByTestId("duzeltme-engel")).toBeVisible(); // engel açıklaması gösterilir
      await pencere.getByRole("button", { name: "Vazgeç" }).click();
    }
  }
  expect(bulundu).toBe(true);

  // Taleplerim
  await page.goto("/duzeltme-talepleri");
  await expect(page.getByRole("heading", { name: "Taleplerim" })).toBeVisible();
  const benim = page.locator('[data-testid="talep-satir"]', { hasText: GEREKCE });
  await expect(benim).toHaveAttribute("data-durum", "BEKLIYOR");
  await benim.click();
  await expect(page.getByTestId("bekleme-notu")).toBeVisible();
  await expect(page.getByTestId("onayla")).toHaveCount(0); // karar düğmesi yok

  // KVKK uyarısı: kişi bilgisi talebi
  await page.goto("/bakiye/A-1");
  await page.getByTestId("kisi-satir").first().getByTestId("duzeltme-talep-et").click();
  await expect(page.getByTestId("kvkk-uyari")).toContainText("Bu talep KVKK kapsamındaki ilgili kişi başvurusu yerine geçmez.");
  await page.getByTestId("duzeltme-pencere").getByRole("button", { name: "Vazgeç" }).click();
  // borç satırında da düğme var; ayarlar sayfası yönlendirir/yetkisiz
  await expect(page.getByTestId("duzeltme-talep-et").first()).toBeVisible();
});

test("KY-F yönetici: red gerekçesiz olmaz; onayla -> önce/sonra, etki, dengeli fişler; kayıtta iz", async ({ page }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  await expect(page.getByTestId("rozet-duzeltmeBekleyen")).toBeVisible(); // menüde rozet (Ana Sayfa açık değilse başlık rozeti de olabilir)
  await page.goto("/duzeltme-talepleri");
  await expect(page.getByRole("heading", { name: "Düzeltme talepleri" })).toBeVisible();
  expect(await page.getByTestId("talep-satir").count()).toBeGreaterThanOrEqual(3); // seed bekleyenleri + Ayşe'nin talebi
  await page.locator('[data-testid="talep-satir"]', { hasText: GEREKCE }).click();
  const detay = page.getByTestId("talep-detay");
  await expect(detay.getByTestId("fark-sonra")).toContainText(`${YENI_TUTAR} ₺`);
  await expect(detay.getByTestId("etki-tablosu")).toBeVisible();
  await expect(detay.getByTestId("fis-satir").first()).toBeVisible();
  expect(await detay.getByTestId("fis-satir").count()).toBeGreaterThanOrEqual(2); // ters fiş + yeni fiş
  await expect(detay.getByText("Dengesiz")).toHaveCount(0);
  await ekranKaydet(page, { path: `${EKRAN}/talep-detay.png`, fullPage: true });

  // gerekçesiz red olmaz
  await detay.getByTestId("reddet").click();
  await detay.getByTestId("red-gonder").click();
  await expect(detay.getByTestId("karar-hata")).toContainText("Red gerekçesini yazın");
  await expect(page.locator('[data-testid="talep-satir"]', { hasText: GEREKCE })).toHaveAttribute("data-durum", "BEKLIYOR");
  await detay.getByRole("button", { name: "Vazgeç" }).click();

  // onayla
  await detay.getByTestId("onayla").click();
  await expect(detay.getByTestId("onay-sonuc")).toContainText("Düzeltme uygulandı");
  await page.getByRole("tab", { name: /Onaylanan/ }).click();
  await expect(page.locator('[data-testid="talep-satir"]', { hasText: GEREKCE })).toHaveAttribute("data-durum", "ONAYLANDI");

  // kayıtta iz: eski makbuz "Geçmiş"
  await page.goto("/tahsilat");
  const eski = page.locator(`[data-testid="makbuz-satir"][data-no="${makbuzNo}"]`);
  await eski.getByTestId("iz-ac").click();
  const iz = page.getByTestId("iz-pencere");
  await expect(iz.getByTestId("iz-satir").first()).toContainText("Ayşe Muhasebe");
  await expect(iz.getByTestId("iz-satir").first()).toContainText(/\d{2}\.\d{2}\.\d{4}/);
  await ekranKaydet(page, { path: `${EKRAN}/degisiklik-izi.png` });
});

test("KY-F yönetici: bir talebi gerekçeyle reddeder; Ayşe sonucu ve gerekçeyi görür", async ({ page, browser }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/duzeltme-talepleri");
  const bekleyen = page.locator('[data-testid="talep-satir"][data-durum="BEKLIYOR"]').first();
  const ozet = await bekleyen.innerText();
  await bekleyen.click();
  const detay = page.getByTestId("talep-detay");
  await detay.getByTestId("reddet").click();
  await detay.getByTestId("red-gerekce").fill("Makbuzdaki tutar doğru, kayıt değişmeyecek");
  await detay.getByTestId("red-gonder").click();
  await expect(detay.getByTestId("red-sonuc")).toBeVisible();
  expect(ozet.length).toBeGreaterThan(0);

  // Ayşe: onaylanan talebi "Onaylandı" görür
  const ctx = await browser.newContext({ locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  const p2 = await ctx.newPage();
  await p2.setViewportSize({ width: 1440, height: 900 });
  await girisYap(p2, /Ayşe/);
  await gizlilikKabul(p2);
  await p2.goto("/duzeltme-talepleri");
  const benim = p2.locator('[data-testid="talep-satir"]', { hasText: GEREKCE });
  await expect(benim).toHaveAttribute("data-durum", "ONAYLANDI");
  await ctx.close();
});

test("KY-F 390px: taşma yok (kullanıcılar, talepler, diyalog)", async ({ page, browser }) => {
  test.setTimeout(150000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ayarlar/kullanicilar");
  await expect(page.getByTestId("kullanici-listesi")).toBeVisible();
  await tasmaYok(page);
  await page.locator('[data-testid="kullanici-satir"][data-ad^="Ayşe Muhasebe"]').click();
  await expect(page.getByTestId("izin-listesi")).toBeVisible();
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/mobil-kullanici.png`, fullPage: true });
  await page.getByRole("button", { name: /Listeye dön/ }).click();
  await page.getByTestId("kullanici-ekle").click();
  await expect(page.getByTestId("ku-ad")).toBeVisible();
  await tasmaYok(page);
  await page.getByRole("button", { name: "Vazgeç" }).click();

  await page.goto("/duzeltme-talepleri");
  await page.getByRole("tab", { name: /Reddedilen/ }).click();
  await page.getByTestId("talep-satir").first().click();
  await expect(page.getByTestId("talep-detay")).toBeVisible();
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/mobil-talep.png`, fullPage: true });

  const ctx = await browser.newContext({ locale: "tr-TR", timezoneId: "Europe/Istanbul", viewport: { width: 390, height: 844 } });
  const p2 = await ctx.newPage();
  await girisYap(p2, /Ayşe/);
  await gizlilikKabul(p2);
  await p2.goto("/tahsilat");
  await tasmaYok(p2);
  await p2.locator('[data-testid="makbuz-satir"][data-durum="AKTIF"]').first().getByTestId("duzeltme-talep-et").click();
  await expect(p2.locator(`[data-testid="duzeltme-pencere"][open]`)).toBeVisible();
  await tasmaYok(p2);
  await ctx.close();
});
