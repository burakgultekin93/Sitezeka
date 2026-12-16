import { test, expect } from "./yardimci/test";

// DA-1 (izole DB ile koşun: pnpm test:e2e:izole da1 — testler daire verisini kalıcı değiştirir): daireler ekranında m², hisse, malik, kiracı görünür ve yönetici düzenleyebilir.
async function satir(page: import("@playwright/test").Page, kod: string) {
  return page.locator("tbody tr").filter({ has: page.getByText(kod, { exact: true }) }).first();
}

function konsolDinle(page: import("@playwright/test").Page) {
  const hatalar: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
  page.on("pageerror", (e) => hatalar.push(String(e)));
  return hatalar;
}

test("da1: sütunlar, özet, kompakt satır ve temiz konsol", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler");
  for (const ad of ["m²", "Hisse", "Malik", "Kiracı"]) await expect(page.getByRole("columnheader", { name: ad })).toBeVisible();
  await expect(page.getByTestId("daire-ozet")).toContainText("m²");
  await expect(page.getByTestId("daire-m2").first()).not.toBeEmpty();
  await expect(page.getByTestId("daire-malik").first()).not.toBeEmpty();
  await expect(page.getByTestId("hisse-uyari")).toHaveCount(0); // temiz demo verisinde hisse toplamı tutarlı
  // Kompakt: masaüstünde satır tek satır (<= 56px)
  const yuk = await page.locator("tbody tr").first().evaluate((el) => el.getBoundingClientRect().height);
  expect(yuk).toBeLessThanOrEqual(56);
  await page.waitForTimeout(1500);
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
  await page.screenshot({ path: "../../demo-ekran/da1-masaustu.png", caret: "initial", fullPage: true });
});

test("da1: 390px mobilde kompakt, taşma yok, Düzenle erişilebilir", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/daireler");
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(tasma).toBeLessThanOrEqual(0);
  const yuk = await page.locator("tbody tr").first().evaluate((el) => el.getBoundingClientRect().height);
  expect(yuk).toBeLessThanOrEqual(60);
  await expect(page.getByTestId("daire-duzenle").first()).toBeVisible();
  await page.screenshot({ path: "../../demo-ekran/da1-mobil.png", caret: "initial" });
  await page.getByTestId("daire-duzenle").first().click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("da1: m² düzenle, kiracı ekle/değiştir (varsayılan tarih), hisse uyuşmazlık uyarısı", async ({ page }) => {
  const hatalar = konsolDinle(page);
  const m2 = String(100 + (Date.now() % 800));
  const ad = `Deneme${Date.now() % 100000}`;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler");
  const bos = page.locator("tbody tr").filter({ has: page.locator('[data-testid="daire-kiraci"]:has-text("—")') }).first();
  const kod = (await bos.locator("td").nth(1).innerText()).trim().split(/\s/)[0]!;
  const a1 = await satir(page, kod);
  await a1.getByTestId("daire-duzenle").click();
  const pencere = page.locator("dialog[open]");
  await expect(pencere).toContainText("yalnız bundan sonraki borçlandırmaları etkiler");
  await page.screenshot({ path: "../../demo-ekran/da1-masaustu-duzenle.png", caret: "initial" });

  await pencere.getByTestId("duzenle-m2").fill(m2);
  await pencere.getByTestId("duzenle-pay").fill("7");
  await pencere.getByTestId("duzenle-payda").fill("12000");
  await pencere.getByTestId("duzenle-bilgi-kaydet").click();
  await expect(pencere.getByTestId("duzenle-basari")).toBeVisible();

  await pencere.getByTestId("kiraci-degistir").click();
  await pencere.getByTestId("kiraci-ad").fill(ad);
  await pencere.getByTestId("kiraci-soyad").fill("Kiracı");
  await pencere.getByTestId("kiraci-kaydet").click();
  await expect(pencere.getByTestId("duzenle-basari")).toContainText("Kiracı kaydedildi");
  await pencere.getByTestId("duzenle-kapat").click();

  await page.reload();
  const yeni = await satir(page, kod);
  await expect(yeni.getByTestId("daire-m2")).toHaveText(m2);
  await expect(yeni.getByTestId("daire-hisse")).toContainText("7/12000");
  await expect(yeni.getByTestId("daire-kiraci")).toContainText(`${ad} Kiracı`);
  await expect(page.getByTestId("hisse-uyari")).toContainText("eksik");
  await page.screenshot({ path: "../../demo-ekran/da1-masaustu-duzenlenmis.png", caret: "initial", fullPage: true });

  // Kiracı değişimi: mevcut kayıt bugün başladı -> varsayılan başlangıç yarın + ipucu; değişim başarılı olmalı
  await yeni.getByTestId("daire-duzenle").click();
  await pencere.getByTestId("kiraci-degistir").click();
  await expect(pencere.getByTestId("kiraci-ipucu")).toBeVisible();
  await pencere.getByTestId("kiraci-ad").fill(`${ad}Yeni`);
  await pencere.getByTestId("kiraci-soyad").fill("Kiracı");
  await pencere.getByTestId("kiraci-kaydet").click();
  await expect(pencere.getByTestId("duzenle-hata")).toHaveCount(0);
  await expect(pencere.getByTestId("duzenle-basari")).toContainText("Kiracı kaydedildi");
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});

test("da1: hissedarlı daire (A-14): değiştir, hissedar ekle, çıkar", async ({ page }) => {
  const hatalar = konsolDinle(page);
  const t = Date.now() % 100000;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/daireler");
  const a14 = await satir(page, "A-14");
  await a14.getByTestId("daire-duzenle").click();
  const pencere = page.locator("dialog[open]");
  const satirlar = pencere.getByTestId("malik-satir");
  await expect(satirlar).toHaveCount(2);
  const ikinci = (await satirlar.nth(1).locator("span").first().innerText()).trim();

  // Birinciyi değiştir; diğeri listede kalır
  await satirlar.nth(0).getByTestId("malik-degistir").click();
  await pencere.getByTestId("malik-ad").fill(`Hisse${t}`);
  await pencere.getByTestId("malik-soyad").fill("Bir");
  await pencere.getByTestId("malik-kaydet").click();
  await expect(pencere.getByTestId("duzenle-basari")).toContainText("Malik güncellendi");
  await expect(pencere.getByTestId("duzenle-hata")).toHaveCount(0);
  await expect(pencere.getByTestId("malik-satir")).toHaveCount(2);
  await expect(pencere.getByTestId("malik-listesi")).toContainText(ikinci);
  await expect(pencere.getByTestId("malik-listesi")).toContainText(`Hisse${t}`);

  // Hissedar ekle -> 3
  await pencere.getByTestId("hissedar-ekle").click();
  await pencere.getByTestId("malik-ad").fill(`Ek${t}`);
  await pencere.getByTestId("malik-soyad").fill("Iki");
  await pencere.getByTestId("malik-kaydet").click();
  await expect(pencere.getByTestId("duzenle-basari")).toContainText("Hissedar eklendi");
  await expect(pencere.getByTestId("malik-satir")).toHaveCount(3);
  await page.screenshot({ path: "../../demo-ekran/da1-hissedar.png", caret: "initial" });

  // Çıkar -> 2
  await pencere.getByTestId("malik-satir").nth(2).getByTestId("malik-cikar").click();
  await expect(pencere.getByTestId("malik-cikar-form")).toContainText("Kayıt silinmez");
  await pencere.getByTestId("malik-cikar-onay").click();
  await expect(pencere.getByTestId("duzenle-hata")).toHaveCount(0);
  await expect(pencere.getByTestId("malik-satir")).toHaveCount(2);
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});
