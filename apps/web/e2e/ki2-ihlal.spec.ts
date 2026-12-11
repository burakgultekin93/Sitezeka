import path from "node:path";
import type { Page } from "@playwright/test";
import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

// KI-2: kural ihlali ve ceza ekranları. Akış: modülü aç → ihlal kaydet → uyarı → dayanak YOK ile ceza → sakin görür ve itiraz eder → yönetici reddeder → hukuka aktar.
// Ekran görüntüsü: EKRAN_KAYDET=1 -> demo-ekran/ki2/. Sahte veri.
test.describe.configure({ mode: "serial" });
const KLASOR = path.resolve(process.cwd(), "../../demo-ekran/ki2");
let ihlalUrl = "";

async function yoneticiGirisi(page: Page, kim: RegExp = /Yönetici/, hedef: RegExp = /\/panel/) {
  await page.goto("/giris");
  await page.getByRole("button", { name: kim }).first().click();
  await page.getByRole("button", { name: "Kod gönder" }).click();
  const kod = (await page.getByTestId("demo-kod").locator("strong").innerText()).trim();
  await page.getByLabel("6 haneli kod").fill(kod);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(hedef);
}
async function tasmaYok(page: Page, ad: string) {
  await page.waitForLoadState("networkidle").catch(() => {});
  const f = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(f, `${ad}: yatay taşma ${f}px`).toBeLessThanOrEqual(0);
}
async function goruntu(page: Page, ad: string) {
  for (const [w, h, ek] of [[1440, 900, "1440"], [390, 844, "390"]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(250);
    if (ek === "390") await tasmaYok(page, `${ad}-${ek}`);
    await ekranKaydet(page, { path: path.join(KLASOR, `${ad}-${ek}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}

test("KI-2 yönetici: modülü aç, ihlal kaydet, uyarı ver, dayanaksız ceza kes", async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await yoneticiGirisi(page);
  await page.goto("/ihlaller");
  await expect(page.getByTestId("ihlal-kapali")).toBeVisible();
  await expect(page.getByRole("link", { name: "Kural ihlalleri" })).toHaveCount(0); // modül kapalı: menüde yok
  await page.getByTestId("ihlal-modul-ac").click();
  await expect(page.getByTestId("bos-durum")).toBeVisible();
  await expect(page.getByTestId("ihlal-ayar-karti")).toBeVisible();

  await page.getByRole("link", { name: /Yeni ihlal/ }).first().click();
  await page.getByTestId("form-daire").fill("B-7");
  await page.getByTestId("form-daire-secenek").first().click();
  await page.getByTestId("form-tur").selectOption("GURULTU");
  await page.getByTestId("form-yer").fill("B Blok girişi");
  await page.getByTestId("form-aciklama").fill("Gece saat 01:00 sonrası yüksek sesli müzik.");
  await page.getByTestId("form-kaydet").click();
  await page.waitForURL(/\/ihlaller\/(?!yeni$)[^/?]+$/);
  ihlalUrl = new URL(page.url()).pathname;
  await expect(page.getByTestId("ihlal-detay")).toBeVisible();
  await expect(page.getByTestId("tutanak-no")).toContainText(/IHL-/);

  // sıra kuralı: uyarı yokken "Ceza kes" yine açık (gerekçeyle atlama), itiraz/sonuç kapalı ve nedeni yazılı
  await expect(page.getByTestId("itiraz-kaydet")).toBeDisabled();
  await expect(page.getByTestId("itiraz-kaydet-neden")).toContainText("Önce ceza kararı");
  await expect(page.getByTestId("hukuka-aktar")).toBeDisabled();
  await expect(page.getByTestId("hukuka-aktar-neden")).toBeVisible();
  await goruntu(page, "02-detay-kayit");

  await page.getByTestId("uyari-ver").click();
  await page.getByTestId("uyari-onayla").click();
  await expect(page.getByTestId("adim-uyari")).toHaveAttribute("data-yapildi", "true");

  // belge önizleme
  await page.getByTestId("belge-onizle-TUTANAK").click();
  await expect(page.getByTestId("belge-metin")).toContainText("TASLAK");
  await page.getByRole("button", { name: "Kapat" }).click();
  await expect(page.getByTestId("belge-indir-UYARI")).toHaveAttribute("href", /\/api\/ihlal\/belge\?.*tur=UYARI/);

  // ceza: dayanak YOK -> sarı uyarı kutusunda bilgi metni, ek onay kutusu yok
  await page.getByTestId("ceza-kes").click();
  await page.getByTestId("ceza-dayanak").selectOption("YOK");
  await page.getByTestId("ceza-tutar").fill("750,00");
  const onizleme = page.getByTestId("ceza-bilgi-metni");
  await expect(onizleme).toBeVisible();
  await expect(onizleme).toHaveAttribute("data-dayanak", "yok");
  await expect(onizleme).toContainText("açık bir dayanağa sahip değildir");
  await expect(onizleme).toContainText("750,00");
  await expect(page.getByRole("dialog").getByRole("checkbox")).toHaveCount(0);
  await goruntu(page, "03-ceza-penceresi-dayanak-yok");
  await page.getByTestId("ceza-kaydet").click();
  await expect(page.getByTestId("ceza-sonuc")).toBeVisible();
  await expect(page.getByTestId("sonuc-fis-no")).toHaveText(/\d+/);
  await expect(page.getByTestId("sonuc-itiraz-tarih")).toContainText(/\d{2}\.\d{2}\.\d{4}/);
  await expect(page.getByTestId("sonuc-bildirim")).toContainText("açık bir dayanağa sahip değildir");
  await page.getByTestId("sonuc-tamam").click();
  await expect(page.getByTestId("detay-bilgi-metni")).toContainText("açık bir dayanağa sahip değildir");
  await expect(page.getByTestId("ihlal-detay")).toHaveAttribute("data-durum", "CEZA");
  await goruntu(page, "02-detay");

  await page.goto("/ihlaller");
  await expect(page.getByTestId("ihlal-satir").first()).toContainText("B-7");
  await expect(page.getByTestId("ihlal-satir").first().getByTestId("ihlal-durum")).toHaveText("Ceza");
  await goruntu(page, "01-liste");
});

test("KI-2 sakin: satır ve bilgi metni görünür, süre içinde itiraz eder; yönetici gerekçeyle reddeder; hukuka aktarılır", async ({ page, browser }) => {
  test.setTimeout(240000);
  // sakin (B-7) ayrı oturumda
  const sakinBaglam = await browser.newContext({ baseURL: `http://localhost:${process.env.PORT ?? "3000"}`, viewport: { width: 390, height: 844 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  const sakin = await sakinBaglam.newPage();
  await yoneticiGirisi(sakin, /Sakin \(B-7\)/, /\/sakin\/B-7/);
  const kapi = sakin.getByTestId("kapi-okudum");
  if (await kapi.isVisible({ timeout: 5000 }).catch(() => false)) await kapi.click(); // ilk giriş: aydınlatma "Okudum" kapısı
  const kart = sakin.getByTestId("sakin-ceza-karti");
  await expect(kart).toBeVisible();
  await expect(kart.getByTestId("sakin-ceza-satir")).toContainText("Gürültü");
  await expect(kart.getByTestId("sakin-bilgi-metni")).toContainText("açık bir dayanağa sahip değildir");
  await expect(kart.getByTestId("sakin-tutanak")).toContainText("IHL-");
  await expect(kart.getByTestId("sakin-itiraz-kalan")).toContainText(/\d+ gün kaldı/);
  await goruntu(sakin, "04-sakin-karti");
  await sakin.getByTestId("sakin-itiraz-ac").click();
  await sakin.getByTestId("sakin-itiraz-gerekce").fill("O gece sitede değildim.");
  await sakin.getByTestId("sakin-itiraz-gonder").click();
  await expect(sakin.getByTestId("sakin-itiraz-tamam")).toBeVisible();
  await expect(sakin.getByTestId("sakin-ceza-durum")).toHaveText("İtirazınız incelemede");
  await sakinBaglam.close();

  await page.setViewportSize({ width: 1440, height: 900 });
  await yoneticiGirisi(page);
  await page.goto(ihlalUrl);
  await expect(page.getByTestId("ihlal-detay")).toHaveAttribute("data-durum", "ITIRAZ");
  await expect(page.getByTestId("adim-itiraz")).toContainText("O gece sitede değildim.");
  await expect(page.getByTestId("hukuka-aktar")).toBeDisabled(); // itiraz açıkken aktarılamaz
  await page.getByTestId("sonuclandir").click();
  await page.getByTestId("sonuc-kesin").check();
  await expect(page.getByTestId("gerekce-onayla")).toBeDisabled(); // gerekçe zorunlu
  await page.getByTestId("gerekce-alani").fill("Tutanak ve tanık beyanı ihlali doğruluyor.");
  await page.getByTestId("gerekce-onayla").click();
  await expect(page.getByTestId("ihlal-detay")).toHaveAttribute("data-durum", "KESINLESTI");

  await page.getByTestId("hukuka-aktar").click();
  await page.getByTestId("aktar-onayla").click();
  await expect(page.getByTestId("ihlal-bildirim")).toContainText("ceza dosyalar");

  await page.goto("/hukuk");
  await page.getByTestId("sekme-ceza").click();
  await expect(page.getByTestId("dosya-kart").filter({ hasText: "B-7" })).toContainText("Kural ihlali cezası");
  await page.getByTestId("sekme-dosyalar").click();
  await expect(page.getByTestId("dosya-kart").filter({ hasText: "Kural ihlali cezası" })).toHaveCount(0); // aidat dosyalarından ayrı
});
