import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import type { Page } from "@playwright/test";
import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// UY-1: "Üyeler" bölümü. Demo verisi (sahte). İzole DB ile koşun: pnpm test:e2e:izole uy1
// Ekran görüntüleri yalnız EKRAN_KAYDET=1 iken yazılır. Hiçbir e-posta/SMS gerçekten gönderilmez.
const EKRAN = "../../demo-ekran/uy1";
function konsolDinle(page: Page) {
  const hatalar: string[] = [];
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) hatalar.push(m.text()); });
  page.on("pageerror", (e) => hatalar.push(String(e)));
  return hatalar;
}
const satirlar = (page: Page) => page.getByTestId("uye-satir");
const tasmaYok = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

test.describe.configure({ mode: "serial" });

test("uy1: menü grubu 'Üyeler', madde adları ve Taşınmaz listesi başlığı", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/panel");
  const menu = page.getByRole("navigation", { name: "Ana menü" });
  await menu.getByRole("button", { name: "Üyeler" }).click();
  for (const ad of ["Üye listesi", "Taşınmaz listesi", "Toplu SMS gönder", "Toplu e-posta gönder", "Cari hesaplar", "Bakiyeler", "Hesap durumu PDF"]) await expect(menu.getByRole("link", { name: ad })).toBeVisible();
  await menu.getByRole("link", { name: "Taşınmaz listesi" }).click();
  await expect(page.getByRole("heading", { name: "Taşınmaz listesi (daireler)", exact: true })).toBeVisible();
  await page.goto("/uyeler/toplu-sms");
  await expect(page.getByTestId("eylem-bandi")).toContainText("Toplu SMS");
  await page.goto("/uyeler/toplu-eposta");
  await expect(page.getByTestId("eylem-bandi")).toContainText("Sistem e-posta göndermez");
});

test("uy1: liste, sütunlar ve 8 süzgeç (Tümü + 7)", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/uyeler");
  await expect(page.getByRole("heading", { name: "Üye listesi" })).toBeVisible();
  await expect(satirlar(page).first()).toBeVisible();
  for (const ad of ["Ad", "Rol", "Taşınmaz", "Telefon", "E-posta", "Bakiye", "Giriş – çıkış"]) await expect(page.getByRole("columnheader", { name: ad, exact: true })).toBeVisible();
  const sayi = async (kod: string) => Number(await page.getByTestId(`sekme-${kod}`).getAttribute("data-sayi"));
  const toplam = await sayi("TUMU");
  expect(toplam).toBeGreaterThanOrEqual(48);
  expect(await sayi("AKTIF_MALIK") + await sayi("AKTIF_KIRACI") + await sayi("ESKI_MALIK") + await sayi("ESKI_KIRACI")).toBe(toplam);
  await ekranKaydet(page, { path: `${EKRAN}/liste-1440.png`, fullPage: true });

  for (const kod of ["AKTIF_MALIK", "AKTIF_KIRACI", "ESKI_MALIK", "ESKI_KIRACI", "YENI_MALIK", "YENI_KIRACI", "BORCLU"]) {
    await page.getByTestId(`sekme-${kod}`).click();
    await expect(page.getByTestId(`sekme-${kod}`)).toHaveAttribute("aria-selected", "true");
    if (kod !== "TUMU") await expect(page).toHaveURL(new RegExp(`sekme=${kod}`));
    const n = await sayi(kod);
    if (n === 0) { await expect(page.getByTestId("uye-tablo")).toHaveCount(0); await expect(page.getByText(/yok|uyan/i).first()).toBeVisible(); continue; }
    await expect(satirlar(page)).toHaveCount(Math.min(n, 50));
    if (kod === "AKTIF_MALIK") for (const r of await satirlar(page).all()) { await expect(r).toHaveAttribute("data-aktif", "true"); await expect(r).toHaveAttribute("data-rol", "MALIK"); }
    if (kod === "AKTIF_KIRACI") for (const r of await satirlar(page).all()) { await expect(r).toHaveAttribute("data-rol", "KIRACI"); await expect(r.getByTestId("uye-rol")).toHaveText("Kiracı"); }
    if (kod === "ESKI_MALIK") for (const r of await satirlar(page).all()) await expect(r.getByTestId("uye-rol")).toHaveText("Eski malik");
    if (kod === "BORCLU") for (const r of await satirlar(page).all()) expect(Number(await r.getAttribute("data-borc"))).toBeGreaterThan(0);
  }
  // Yeni sekmesinde süre seçici (30/90/180) URL'ye yazılır
  await page.getByTestId("sekme-YENI_MALIK").click();
  await expect(page.getByTestId("yeni-gun")).toBeVisible();
  await page.getByTestId("yeni-gun-30").click();
  await expect(page).toHaveURL(/gun=30/);
  await expect(page.getByTestId("yeni-gun-30")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("yeni-gun-180").click();
  await expect(page).toHaveURL(/gun=180/);
  // arama + blok
  await page.goto("/uyeler");
  await page.getByTestId("liste-ara").fill("B-1");
  await expect(page).toHaveURL(/q=B-1/);
  for (const r of await satirlar(page).all()) expect(await r.getAttribute("data-daire")).toMatch(/^B-1/);
  await page.goto("/uyeler");
  await page.getByTestId("uye-blok").selectOption({ index: 1 });
  await expect(page).toHaveURL(/blok=/);
  // Excel
  const [indirme] = await Promise.all([page.waitForEvent("download"), page.getByTestId("liste-excel").click()]);
  expect(indirme.suggestedFilename()).toMatch(/^uyeler-tumu\.xlsx$/);
  expect(readFileSync((await indirme.path())!).subarray(0, 2).toString()).toBe("PK");
  expect(hatalar).toEqual([]);
});

test("uy1: yeni malik eklenince Yeni/Eski sekmeleri ve kişi + daire kartı geçişi", async ({ page }) => {
  const t = Date.now() % 100000;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler?bakiye=BORCLU");
  const kod = (await page.getByTestId("daire-satir").evaluateAll((l) => l.map((e) => ({ kod: e.getAttribute("data-daire")!, borc: Number(e.getAttribute("data-borc")), hisse: e.querySelectorAll("[data-testid=daire-malik-ad]").length })))).find((x) => x.borc >= 20000 && x.hisse === 1)!.kod;
  const satir = page.locator(`[data-testid=daire-satir][data-daire="${kod}"]`);
  await satir.getByTestId("daire-duzenle").click();
  const pencere = page.locator("dialog[open]");
  await pencere.getByTestId("malik-degistir").first().click();
  await pencere.getByTestId("malik-ad").fill(`Yenimalik${t}`);
  await pencere.getByTestId("malik-soyad").fill("Deneme");
  await pencere.getByTestId("malik-kaydet").click();
  await expect(pencere.getByTestId("duzenle-basari")).toContainText("Malik güncellendi");
  await pencere.getByTestId("duzenle-kapat").click();

  await page.goto("/uyeler?sekme=YENI_MALIK");
  const yeni = satirlar(page).filter({ hasText: `Yenimalik${t}` });
  await expect(yeni).toHaveCount(1);
  await expect(yeni.getByTestId("uye-rol")).toHaveText("Malik");
  await expect(yeni.getByTestId("uye-eposta")).toHaveAttribute("data-var", "false");
  await page.goto("/uyeler?sekme=ESKI_MALIK");
  await expect(satirlar(page).filter({ hasText: kod }).first().getByTestId("uye-rol")).toHaveText("Eski malik");
  await expect(satirlar(page).filter({ hasText: kod }).first()).toContainText(kod);

  // Kişi kartı
  await page.goto("/uyeler?sekme=YENI_MALIK");
  await satirlar(page).filter({ hasText: `Yenimalik${t}` }).getByTestId("uye-kisi-ad").click();
  await expect(page).toHaveURL(/kisi=/);
  await expect(page.getByTestId("kisi-karti-govde")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/kisi-karti-1440.png` });
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("kisi-karti-govde")).toHaveCount(0);
  // Daire kartı
  await satirlar(page).filter({ hasText: `Yenimalik${t}` }).getByTestId("uye-daire-ac").click();
  await expect(page).toHaveURL(new RegExp(`daire=${kod}`));
  await expect(page.getByTestId("daire-karti")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/daire-karti-1440.png` });
});

test("uy1: seçim -> Toplu SMS: seçilen kişiler İletişim alıcısı olur (simülasyon)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/uyeler?sekme=AKTIF_MALIK");
  await expect(page.getByTestId("toplu-sms")).toBeDisabled();
  const ilk = satirlar(page).nth(0), ikinci = satirlar(page).nth(1);
  await ilk.getByTestId("uye-sec").check();
  await ikinci.getByTestId("uye-sec").check();
  await expect(page.getByTestId("secili-chip")).toContainText("2 seçili");
  await page.getByTestId("toplu-sms").click();
  await expect(page).toHaveURL(/\/iletisim\?kitle=SECILI&alicilar=/);
  await expect(page.getByTestId("kitle-sec")).toHaveValue("SECILI");
  await expect(page.getByTestId("secili-kisiler-not")).toContainText("2 kişiye gidecek");
  await expect(page.getByTestId("onizleme-alici")).toHaveText("2");
  await expect(page.getByTestId("onizleme-ornek")).toHaveCount(2);
  await expect(page.getByTestId("demo-bandi")).toContainText("simüle edilir");
  await ekranKaydet(page, { path: `${EKRAN}/toplu-sms-1440.png`, fullPage: true });
  // gerçek gönderim yok: simüle et
  await page.getByTestId("simule-et").click();
  await expect(page.getByTestId("gonderim-sonuc")).toContainText("Simüle edildi: 2 alıcı");
});

test("uy1: seçim -> Toplu e-posta penceresi: kopyala, düzenle, PDF indir, mailto, ZIP, eksik e-posta atlama", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/uyeler?sekme=TUMU");
  // e-postası olan iki aktif kişi + e-postası olmayan yeni malik
  const epostali = page.locator('[data-testid=uye-satir][data-aktif=true]').filter({ has: page.locator('[data-testid=uye-eposta][data-var=true]') });
  const eksik = page.locator('[data-testid=uye-satir][data-aktif=true]').filter({ has: page.locator('[data-testid=uye-eposta][data-var=false]') });
  await epostali.nth(0).getByTestId("uye-sec").check();
  await epostali.nth(1).getByTestId("uye-sec").check();
  const eksikVar = (await eksik.count()) > 0;
  if (eksikVar) await eksik.first().getByTestId("uye-sec").check();
  await page.getByTestId("toplu-eposta").click();
  const pen = page.getByTestId("eposta-penceresi");
  await expect(pen).toBeVisible();
  await expect(pen.getByTestId("eposta-not")).toContainText("Sistem e-posta göndermez; metni kopyalayıp kendi e-posta programınızdan gönderin.");
  await expect(pen.getByTestId("eposta-taslak")).toContainText("TASLAK — AVUKAT ONAYI BEKLİYOR");
  const kartlar = pen.locator('[data-testid^="eposta-kart-"]');
  await expect(kartlar).toHaveCount(2);
  if (eksikVar) await expect(pen.getByTestId("eposta-atlananlar")).toContainText("E-posta adresi kayıtlı değil");

  const kart = kartlar.first();
  const id = (await kart.getAttribute("data-testid"))!.replace("eposta-kart-", "");
  const daire = id.replace(/-(MALIK|KIRACI)$/, ""), rol = id.endsWith("KIRACI") ? "KIRACI" : "MALIK";
  const govde = kart.getByTestId(`eposta-govde-${id}`), konu = kart.getByTestId(`eposta-konu-${id}`);
  // yer tutucular dolu, tutar yok
  const metin0 = await govde.inputValue();
  expect(metin0).toContain("Kalevar Demo Sitesi");
  expect(metin0).toContain(daire);
  expect(metin0).not.toMatch(/\{(ad|daire|site|tarih|yonetici|iletisim)\}/);
  expect(metin0).not.toMatch(/₺|\d[.,]\d{2}\s?(TL|₺)/);
  expect(await konu.inputValue()).toContain(daire);
  await ekranKaydet(page, { path: `${EKRAN}/eposta-penceresi-1440.png` });

  // ONAY-81: rol sürümü, ihtar niteliği, süre, kurumsal not
  await expect(pen.getByTestId("eposta-kurumsal")).toContainText("kurumsal e-posta adresini kullanmanız önerilir");
  await expect(pen.getByTestId("eposta-kurumsal")).toContainText("noter/KEP");
  await expect(pen.getByTestId("eposta-sure")).toHaveValue("7");
  await pen.getByTestId("eposta-sablon-genel").selectOption("BILGI");
  for (const k of await kartlar.all()) {
    const kid = (await k.getAttribute("data-testid"))!.replace("eposta-kart-", "");
    const g = (await k.getByTestId(`eposta-govde-${kid}`).inputValue()).toLowerCase();
    expect(g).not.toContain("ihtar");
    await expect(k.getByTestId(`eposta-ihtar-notu-${kid}`)).toHaveCount(0);
  }
  await pen.getByTestId("eposta-sablon-genel").selectOption("CIDDI");
  for (const k of await kartlar.all()) {
    const kid = (await k.getAttribute("data-testid"))!.replace("eposta-kart-", "");
    const g = await k.getByTestId(`eposta-govde-${kid}`).inputValue();
    expect(g).toContain("Bu yazı ihtar niteliğindedir.");
    expect(g).toContain("7 gün");
    if (kid.endsWith("KIRACI")) expect(g.toLowerCase()).not.toContain("tazminat");
    else expect(g.toLowerCase()).toContain("tazminat");
    await expect(k.getByTestId(`eposta-ihtar-notu-${kid}`)).toContainText("İhtar niteliğinde — hesap özeti PDF'ini mutlaka ekleyin.");
    await expect(k.getByTestId(`eposta-mailto-${kid}`)).toBeVisible();
  }
  await pen.getByTestId("eposta-sure").fill("10");
  for (const k of await kartlar.all()) {
    const kid = (await k.getAttribute("data-testid"))!.replace("eposta-kart-", "");
    expect(await k.getByTestId(`eposta-govde-${kid}`).inputValue()).toContain("10 gün");
  }
  await pen.getByTestId("eposta-sure").fill("2");
  await expect(pen.getByTestId("eposta-sure")).toHaveAttribute("aria-invalid", "true");
  await pen.getByTestId("eposta-sure").fill("7");
  await pen.getByTestId("eposta-sablon-genel").selectOption("OTOMATIK");

  // düzenle + kopyala
  await govde.fill("Sayın deneme, bu bir ekran içi düzenlemedir. Teşekkürler.");
  await konu.fill("Deneme konusu");
  await kart.getByTestId(`eposta-govde-kopya-${id}`).click();
  await expect(pen.getByTestId("eposta-durum")).toContainText("kopyalandı");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Sayın deneme, bu bir ekran içi düzenlemedir. Teşekkürler.");
  await kart.getByTestId(`eposta-konu-kopya-${id}`).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Deneme konusu");
  await kart.getByTestId(`eposta-adres-kopya-${id}`).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await kart.getByTestId(`eposta-adres-${id}`).inputValue());

  // mailto: doğru adres, konu, gövde
  const mailto = await kart.getByTestId(`eposta-mailto-${id}`).getAttribute("href");
  expect(mailto).toMatch(/^mailto:[^?]+@[^?]+\?subject=/);
  const u = new URL(mailto!);
  expect(decodeURIComponent(u.pathname)).toBe(await kart.getByTestId(`eposta-adres-${id}`).inputValue());
  expect(u.searchParams.get("subject")).toBe("Deneme konusu");
  expect(u.searchParams.get("body")!.replace(/\r\n/g, "\n")).toBe("Sayın deneme, bu bir ekran içi düzenlemedir. Teşekkürler.");
  await expect(kart.getByTestId(`eposta-pdf-notu-${id}`)).toContainText("PDF'i ekleyip gönderin");

  // PDF indir
  const [pdf] = await Promise.all([page.waitForEvent("download"), kart.getByTestId(`eposta-pdf-${id}`).click()]);
  expect(pdf.suggestedFilename()).toMatch(new RegExp(`^${daire}_${rol === "MALIK" ? "malik" : "kiraci"}_hesap-durumu_\\d{4}-\\d{2}\\.pdf$`));
  expect(readFileSync((await pdf.path())!).subarray(0, 5).toString()).toBe("%PDF-");

  // şablon değiştir: genel duyuru -> PDF bağlantısı kalkar; ton önerisi tekrar
  await pen.getByTestId("eposta-sablon-genel").selectOption("DUYURU");
  await expect(pen.getByTestId(`eposta-pdf-${id}`)).toHaveCount(0);
  expect(await pen.getByTestId(`eposta-konu-${id}`).inputValue()).toContain("tarihli bilgilendirme");
  await pen.getByTestId("eposta-sablon-genel").selectOption("OTOMATIK");
  await expect(pen.getByTestId(`eposta-pdf-${id}`)).toBeVisible();
  expect(await pen.getByTestId(`eposta-konu-${id}`).inputValue()).toContain(daire);

  // ZIP
  const [zip] = await Promise.all([page.waitForEvent("download"), pen.getByTestId("eposta-zip").click()]);
  expect(zip.suggestedFilename()).toMatch(/^hesap-durumu_\d{4}-\d{2}\.zip$/);
  const dosyalar = Object.keys(unzipSync(new Uint8Array(readFileSync((await zip.path())!))));
  expect(dosyalar).toHaveLength(2);
  expect(dosyalar.every((d) => d.endsWith(".pdf"))).toBe(true);
  expect(hatalar).toEqual([]);
});

test("uy1: mobil 390 taşma yok (liste, pencere)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/uyeler");
  await expect(satirlar(page).first()).toBeVisible();
  await tasmaYok(page);
  await ekranKaydet(page, { path: `${EKRAN}/liste-390.png` });
  await page.getByTestId("tumunu-sec").check();
  await expect(page.getByTestId("toplu-eposta")).toBeEnabled();
  await page.getByTestId("toplu-eposta").click();
  const pen = page.getByTestId("eposta-penceresi");
  await expect(pen).toBeVisible();
  await expect(pen.locator('[data-testid^="eposta-kart-"]').first()).toBeVisible();
  await tasmaYok(page);
  expect(await pen.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  await ekranKaydet(page, { path: `${EKRAN}/eposta-penceresi-390.png` });
});
