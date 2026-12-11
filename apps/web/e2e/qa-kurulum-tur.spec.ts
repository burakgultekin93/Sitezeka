// QA-KR (geçici, yalnız QA): yeni site kurulum sihirbazını adım adım gezer, ekran görüntüsü alır, bulguları JSONL'e yazar.
// Çalıştırma: ACIK_KAYIT=true pnpm test:e2e:izole qa-kurulum
// Ürün kodu değiştirilmez. Sahte veri: "QA Test" adları, ornek.test e-postaları.
import * as fs from "node:fs";
import * as path from "node:path";
import type { Page, Response } from "@playwright/test";
import { expect, test } from "./yardimci/test";

test.skip(process.env.ACIK_KAYIT !== "true", "ACIK_KAYIT=true ile koşar");

const SS = "/Users/burak/Sitezeka/demo-ekran/kr-qa";
const LOG = "/private/tmp/claude-501/s/483147725322/scratchpad/kr-qa.jsonl";
fs.mkdirSync(SS, { recursive: true });
fs.mkdirSync(path.dirname(LOG), { recursive: true });

type Bulgu = { t: string; no: string; adim: string; ne: string; beklenen: string; olan: string; onem?: string; ss?: string };
function kay(b: Bulgu) {
  fs.appendFileSync(LOG, JSON.stringify(b) + "\n");
}

function izle(page: Page, etiket: string) {
  page.on("console", (m) => { if (m.type() === "error") kay({ t: "konsol", no: etiket, adim: "-", ne: m.text().slice(0, 300), beklenen: "-", olan: "console.error" }); });
  page.on("pageerror", (e) => kay({ t: "pageerror", no: etiket, adim: "-", ne: e.message.slice(0, 300), beklenen: "-", olan: "uncaught" }));
  page.on("response", (r: Response) => { if (r.status() >= 400) kay({ t: "http", no: etiket, adim: "-", ne: `${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`, beklenen: "2xx/3xx", olan: "HTTP hata" }); });
}

async function ss(page: Page, ad: string, vp: string) {
  const dosya = `${SS}/${ad}-${vp}.png`;
  await page.screenshot({ path: dosya, fullPage: true, caret: "initial" });
  return dosya;
}

async function uyarilar(page: Page) {
  return (await page.getByRole("alert").allTextContents()).map((s) => s.trim()).filter(Boolean);
}

async function yatayTasma(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function kayitOl(page: Page, ad: string) {
  await page.goto("/kayit");
  await page.getByLabel("Ad soyad").fill("QA Test Kullanıcı");
  await page.getByLabel("E-posta").fill(`qa-kr-${ad}-${Date.now()}@ornek.test`);
  await page.locator("#sifre").fill("Deneme-Sifre-2026x");
  await page.getByTestId("kvkk-onay").check();
  await page.getByTestId("kosul-onay").check();
  await page.getByRole("button", { name: /Hesap oluştur/ }).click();
  await page.waitForURL(/\/kurulum/, { timeout: 30000 }).catch(() => undefined);
}

// Ortak: adım 1-2-3-4 doldurur, her adımda ekran görüntüsü. Olustur'a basmaz (son adımı çağıran yapar).
async function sihirbazDoldur(page: Page, vp: string, on: string, uyariAdim3: boolean) {
  await expect(page.getByRole("heading", { name: /1\. adım/ })).toBeVisible({ timeout: 30000 });
  await ss(page, `${on}-01-site`, vp);
  await page.getByRole("button", { name: /Devam/ }).click();
  kay({ t: "adim", no: on, adim: "1", ne: "Boş site adıyla Devam", beklenen: "Site adı zorunlu uyarısı", olan: JSON.stringify(await uyarilar(page)) });
  await page.getByLabel("Site adı").fill("QA Test Sitesi");
  await page.getByLabel("İl", { exact: true }).fill("Ankara");
  await page.getByRole("button", { name: /Devam/ }).click();

  await expect(page.getByRole("heading", { name: /2\. adım/ })).toBeVisible();
  await ss(page, `${on}-02-bloklar`, vp);
  await page.getByLabel("Kaç blok var?").fill("");
  await page.getByRole("button", { name: /Devam/ }).click();
  kay({ t: "adim", no: on, adim: "2", ne: "Blok sayısı boş, Devam", beklenen: "Blok sayısı uyarısı", olan: JSON.stringify(await uyarilar(page)) });
  await page.getByLabel("Kaç blok var?").fill("27");
  await page.getByRole("button", { name: /Devam/ }).click();
  kay({ t: "adim", no: on, adim: "2", ne: "27 blok, Devam", beklenen: "En fazla 26 uyarısı", olan: JSON.stringify(await uyarilar(page)) });
  await page.getByLabel("Kaç blok var?").fill("2");
  await page.getByRole("checkbox", { name: /birbirinin aynısı/ }).uncheck().catch(() => undefined);
  await page.locator("#kat0").fill("3");
  await page.locator("#katDaire0").fill("2");
  await page.getByRole("radio", { name: /Toplam daire sayısı/ }).nth(1).click();
  await page.locator("#toplam1").fill("5");
  const onizleme = await page.getByTestId("onizleme").innerText().catch(() => "YOK");
  kay({ t: "adim", no: on, adim: "2", ne: "2 blok: A 3x2, B toplam 5", beklenen: "Önizleme toplam 11 daire", olan: onizleme.replace(/\n/g, " | ") });
  await page.getByRole("button", { name: /Devam/ }).click();

  await expect(page.getByRole("heading", { name: /3\. adım/ })).toBeVisible();
  await ss(page, `${on}-03-arsa-aidat`, vp);
  const secili = await page.locator('input[name="arsa"]:checked').inputValue().catch(() => "yok");
  kay({ t: "adim", no: on, adim: "3", ne: "Arsa payı varsayılanı", beklenen: "Açıklanmış varsayılan", olan: `arsa=${secili}` });
  {
    await page.getByRole("radio", { name: /Sonra gireceğim/ }).check().catch(() => undefined);
    await page.getByRole("radio", { name: /Arsa payına göre/ }).check();
    await page.getByRole("button", { name: /Devam/ }).click();
    kay({ t: "adim", no: on, adim: "3", ne: "Arsa payına göre + arsa payı sonra", beklenen: "Pay girilebilecek alan ya da net yönlendirme", olan: JSON.stringify(await uyarilar(page)) });
    await ss(page, `${on}-03b-arsa-hata`, vp);
  }
  await page.getByRole("radio", { name: /Eşit dağıt/ }).check();
  await page.getByRole("radio", { name: /Arsa payına göre/ }).check();
  await page.getByLabel(/Aylık toplam aidat/).fill("abc");
  await page.getByRole("button", { name: /Devam/ }).click();
  kay({ t: "adim", no: on, adim: "3", ne: "Aidat 'abc'", beklenen: "Sayı uyarısı", olan: JSON.stringify(await uyarilar(page)) });
  await page.getByLabel(/Aylık toplam aidat/).fill("-5");
  await page.getByRole("button", { name: /Devam/ }).click();
  kay({ t: "adim", no: on, adim: "3", ne: "Aidat '-5'", beklenen: "Negatif reddi", olan: JSON.stringify(await uyarilar(page)) });
  await page.getByRole("radio", { name: /Sabit tutar/ }).check();
  await page.getByLabel(/Aylık aidat/).fill("1.250,00");
  await page.getByRole("button", { name: /Devam/ }).click();

  await expect(page.getByRole("heading", { name: /4\. adım/ })).toBeVisible();
  await ss(page, `${on}-04-ozet`, vp);
  const ozet = await page.getByTestId("ozet").innerText();
  kay({ t: "adim", no: on, adim: "4", ne: "Özet", beklenen: "Toplam 11 daire, sabit 1.250,00 ₺, Eşit dağıtılacak", olan: ozet.replace(/\n/g, " | ") });
}

test.describe.configure({ mode: "serial" });

test("T1 1440: yeni kayıt -> sihirbaz -> kurulum -> ilk ekranlar -> borçlandırma", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  izle(page, "T1");
  await kayitOl(page, "a");
  kay({ t: "akis", no: "T1", adim: "0", ne: "Kayıt sonrası URL", beklenen: "/kurulum", olan: new URL(page.url()).pathname });
  await ss(page, "00-kayit-sonrasi", "1440");
  expect(page.url()).toMatch(/\/kurulum/);
  await page.getByRole("button", { name: /Vazgeç/ }).isDisabled().then((d) => kay({ t: "adim", no: "T1", adim: "1", ne: "Vazgeç düğmesi (sitesiz)", beklenen: "Pasif", olan: d ? "pasif" : "aktif" }));

  await sihirbazDoldur(page, "1440", "T1", true);
  await page.getByRole("button", { name: /Siteyi oluştur/ }).click();
  await page.waitForURL(/\/panel/, { timeout: 60000 }).catch(() => undefined);
  kay({ t: "akis", no: "T1", adim: "5", ne: "Siteyi oluştur", beklenen: "/panel", olan: `${new URL(page.url()).pathname} uyarı=${JSON.stringify(await uyarilar(page))}` });
  await ss(page, "05-panel-ilk", "1440");

  await page.goto("/daireler");
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await ss(page, "06-daireler", "1440");
  const dairePic = await page.locator("body").innerText();
  kay({ t: "akis", no: "T1", adim: "6", ne: "Daireler listesi", beklenen: "11 daire, malik 'girilmedi' rozeti", olan: `QA-A kodu=${dairePic.includes("A-1") ? "var" : "yok"}; 'Malik bilgisi girilmedi' sayısı=${(dairePic.match(/Malik bilgisi girilmedi/g) ?? []).length}` });

  await page.goto("/borclandir");
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await ss(page, "07-borclandir", "1440");
  kay({ t: "akis", no: "T1", adim: "7", ne: "Borçlandır ekranı açıldı", beklenen: "Yeni borçlandırma formu", olan: new URL(page.url()).pathname });
  const tutar = page.getByPlaceholder("Örn. 1.500,00");
  const tutarVar = await tutar.isVisible().catch(() => false);
  kay({ t: "akis", no: "T1", adim: "7", ne: "Borçlandır formu (Aidat, Tüm site)", beklenen: "Tutar alanı görünür", olan: tutarVar ? "var" : "yok" });
  try {
    await tutar.fill("1.250,00");
    await page.getByTestId("onizle").click();
    await page.waitForTimeout(3000);
    await ss(page, "13-borclandir-onizle", "1440");
    const ui = await page.locator("body").innerText();
    kay({ t: "akis", no: "T1", adim: "8", ne: "Önizle (11 daire x 1.250,00)", beklenen: "11 daire, toplam 13.750,00 ₺", olan: `uygula=${await page.getByTestId("uygula").isVisible().catch(() => false)}; 13.750=${ui.includes("13.750,00")}; uyarı=${JSON.stringify(await uyarilar(page))}` });
    await page.getByTestId("uygula").click();
    await page.getByTestId("uygula-onayla").click();
    await page.waitForTimeout(4000);
    await ss(page, "14-borclandir-uygulandi", "1440");
    kay({ t: "akis", no: "T1", adim: "9", ne: "Uygula + onayla", beklenen: "Borç yazıldı mesajı", olan: `uyarı=${JSON.stringify(await uyarilar(page))}; metin="${(await page.locator("body").innerText()).match(/[^\n]*(uygulan|yazıldı|borç)[^\n]*/i)?.[0] ?? "-"}"` });
  } catch (e) {
    kay({ t: "akis", no: "T1", adim: "8-9", ne: "Borçlandırma akışı", beklenen: "Önizle -> uygula -> onayla", olan: `HATA: ${(e as Error).message.split("\n")[0].slice(0, 200)}`, onem: "YÜKSEK" });
    await ss(page, "13-borclandir-hata", "1440");
  }
  await page.goto("/bakiye");
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await ss(page, "09-bakiye", "1440");
  kay({ t: "akis", no: "T1", adim: "9", ne: "Bakiye ekranı ilk açılış", beklenen: "Açılır, borç yok", olan: (await page.locator("body").innerText()).slice(0, 120).replace(/\n/g, " | ") });

  // Ek site: aynı kullanıcı, mevcut yönetici
  await page.goto("/kurulum");
  await page.waitForLoadState("networkidle").catch(() => undefined);
  const ekBaslik = await page.getByRole("heading", { level: 1 }).innerText().catch(() => "?");
  kay({ t: "akis", no: "T1", adim: "10", ne: "Mevcut yönetici /kurulum", beklenen: "Yeni site kur başlığı", olan: `başlık=${ekBaslik.replace(/\n/g, " ")}; Vazgeç=${await page.getByRole("button", { name: /Vazgeç/ }).isEnabled().catch(() => "?")}` });
  await ss(page, "10-ek-site", "1440");
});

test("T2 390: mobil tam akış ekran görüntüleri ve taşma", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  izle(page, "T2");
  await kayitOl(page, "b");
  await sihirbazDoldur(page, "390", "T2", true);
  kay({ t: "mobil", no: "T2", adim: "4", ne: "Özet ekranı yatay taşma", beklenen: "0 px", olan: `${await yatayTasma(page)} px` });
  await page.getByRole("button", { name: /Siteyi oluştur/ }).click();
  await page.waitForURL(/\/panel/, { timeout: 60000 }).catch(() => undefined);
  kay({ t: "akis", no: "T2", adim: "5", ne: "Mobil oluştur", beklenen: "/panel", olan: new URL(page.url()).pathname });
  await ss(page, "05-panel-ilk", "390");
  kay({ t: "mobil", no: "T2", adim: "5", ne: "Panel yatay taşma", beklenen: "0 px", olan: `${await yatayTasma(page)} px` });
});

test("T3 1440: F5, Geri, Excel bağlantısı ve sitesiz yönlendirme", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  izle(page, "T3");
  await kayitOl(page, "c");
  await expect(page.getByRole("heading", { name: /1\. adım/ })).toBeVisible({ timeout: 30000 });
  await page.getByLabel("Site adı").fill("QA F5 Sitesi");
  await page.getByLabel("İl", { exact: true }).fill("Ankara");
  await page.getByRole("button", { name: /Devam/ }).click();
  await page.getByLabel("Kaç blok var?").fill("1");
  await page.locator("#kat0").fill("2");
  await page.locator("#katDaire0").fill("2");
  await page.getByRole("button", { name: /Devam/ }).click();
  await expect(page.getByRole("heading", { name: /3\. adım/ })).toBeVisible();

  // Geri gezinme: adım 2'ye dön, değerler korunuyor mu
  await page.getByRole("button", { name: /Geri/ }).click();
  kay({ t: "adim", no: "T3", adim: "2", ne: "Geri ile adım 2", beklenen: "Blok sayısı 1 korunur", olan: `blok=${await page.getByLabel("Kaç blok var?").inputValue()}` });
  await page.getByRole("button", { name: /Devam/ }).click();

  // Excel bağlantısı (bilinen hata 1)
  await page.getByTestId("arsa-excel").click();
  await page.waitForTimeout(4000);
  const sonUrl = new URL(page.url()).pathname;
  kay({ t: "bilinen", no: "T3", adim: "3", ne: "Adım 3 'Excel'den yükle' bağlantısı", beklenen: "/aktarim sayfası açılır (ya da kurulum bitmeden sihirbaz bozulur)", olan: `URL=${sonUrl}; başlık=${(await page.getByRole("heading", { level: 1 }).innerText().catch(() => "?")).replace(/\n/g, " ")}`, onem: "KRİTİK" });
  await ss(page, "11-excel-baglantisi-sonucu", "1440");

  // F5 (bilinen: sihirbaz durumu tarayıcıda, yenilemede kaybolur)
  await page.goto("/kurulum");
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await expect(page.getByRole("heading", { name: /1\. adım/ })).toBeVisible({ timeout: 30000 });
  kay({ t: "adim", no: "T3", adim: "F5", ne: "Yenileme sonrası", beklenen: "Girilen değerler/adım korunur (ya da bilinen davranış)", olan: `adım 1'e döndü; site adı=${JSON.stringify(await page.getByLabel("Site adı").inputValue())}` });
  await page.reload();
  await ss(page, "12-f5-sonrasi", "1440");

  // Sitesiz yönlendirme: /daireler'e doğrudan gidiş
  await page.goto("/daireler");
  await page.waitForLoadState("networkidle").catch(() => undefined);
  kay({ t: "akis", no: "T3", adim: "x", ne: "Sitesiz kullanıcı /daireler", beklenen: "/kurulum'a yönlenir", olan: new URL(page.url()).pathname });
});

