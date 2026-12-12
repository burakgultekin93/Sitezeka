import { test, expect } from "./yardimci/test";
import type { Page } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";

// ESKI-1 (izole DB ile koşun: pnpm test:e2e:izole eski-kisi): eski malik adına tıkla -> kişi kartı, dönem etiketi, borç/ödeme rakamları.
const EKRAN = "../../demo-ekran/eski-kisi";
function konsolDinle(page: Page) {
  const hatalar: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
  page.on("pageerror", (e) => hatalar.push(String(e)));
  return hatalar;
}
const kurusOku = async (loc: ReturnType<Page["getByTestId"]>) => Number(await loc.getAttribute("data-kurus"));

test("eski-kisi: eski malik adı her yerde kişi kartını açar; dönem etiketi, borç/ödeme/kalan", async ({ page }) => {
  const hatalar = konsolDinle(page);
  const t = Date.now() % 100000;
  await page.setViewportSize({ width: 1440, height: 900 });
  // Borçlu bir daire seç
  await page.goto("/daireler?bakiye=BORCLU");
  await expect(page.getByTestId("daire-satir").first()).toBeVisible();
  const kod = (await page.getByTestId("daire-satir").evaluateAll((l) => l.map((e) => ({ kod: e.getAttribute("data-daire")!, borc: Number(e.getAttribute("data-borc")), hisse: e.querySelectorAll("[data-testid=daire-malik-ad]").length })))).find((x) => x.borc >= 20000 && x.hisse === 1)!.kod;
  const satir = page.locator(`[data-testid=daire-satir][data-daire="${kod}"]`);
  const eskiAd = (await satir.getByTestId("daire-malik-ad").innerText()).replace(/,$/, "").trim();

  // Malik değiştir (eski malik oluşur)
  await satir.getByTestId("daire-duzenle").click();
  const pencere = page.locator("dialog[open]");
  await pencere.getByTestId("malik-degistir").first().click();
  await pencere.getByTestId("malik-ad").fill(`Yeni${t}`);
  await pencere.getByTestId("malik-soyad").fill("Malik");
  await pencere.getByTestId("malik-kaydet").click();
  await expect(pencere.getByTestId("duzenle-basari")).toContainText("Malik güncellendi");
  await pencere.getByTestId("duzenle-kapat").click();

  // 1) Daireler listesi "Eski malik" sekmesi: ad -> kişi kartı; daire kodu -> daire kartı
  await page.goto("/daireler?sekme=ESKI_MALIK");
  const eskiSatir = page.getByTestId("eski-satir").filter({ hasText: kod }).filter({ hasText: eskiAd }).first();
  await expect(eskiSatir).toBeVisible();
  await eskiSatir.getByTestId("eski-kisi-ad").click();
  const kart = page.getByTestId("kisi-karti-govde");
  await expect(kart).toBeVisible();
  await expect(page).toHaveURL(/kisi=/);
  await expect(page.getByTestId("kisi-eski-etiket")).toContainText(new RegExp(`Eski malik · ${kod} · \\d{2}\\.\\d{2}\\.\\d{4}–\\d{2}\\.\\d{2}\\.\\d{4}`));
  await page.getByRole("tab", { name: "Eski görevler" }).click();
  const donem = page.getByTestId("kisi-eski-donem").filter({ has: page.locator(`[data-testid=kisi-eski-donem-etiket]`, { hasText: kod }) }).first();
  await expect(donem.getByTestId("kisi-eski-donem-etiket")).toContainText(/^Eski malik/);
  const kalan = await kurusOku(donem.getByTestId("eski-kalan"));
  const borclandirilan = await kurusOku(donem.getByTestId("eski-borclandirilan"));
  const odenen = await kurusOku(donem.getByTestId("eski-odenen"));
  expect(borclandirilan - odenen).toBe(kalan);
  expect(kalan).toBeGreaterThan(0);
  await expect(page.getByTestId("kisi-borc")).toHaveAttribute("data-kurus", String(kalan));
  await expect(donem.getByTestId("eski-hareket").first()).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/eski-kisi-1440.png`, caret: "initial" });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(donem).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/eski-kisi-390.png`, caret: "initial" });
  await page.setViewportSize({ width: 1440, height: 900 });

  // Tahsilat işle (kalan borç var) çalışır: eski bölüm seçili form açılır
  await page.getByTestId("kisi-hizli-tahsilat").click();
  await expect(page.getByTestId("kisi-tahsilat")).toContainText(kod);
  await expect(page.getByTestId("kisi-tahsilat")).toContainText("Eski görevden kalan borç");

  // Cari ekstresi açılır
  await page.getByRole("tab", { name: "Eski görevler" }).click();
  await donem.getByTestId("eski-ekstre-ac").click();
  await expect(page.getByTestId("kisi-karti-govde").or(page.locator("dialog[open]")).first()).toContainText(/Hesap özeti/);

  // 2) Daire kartı Kişiler -> geçmiş: eski ad tıklanır
  await page.goto(`/daireler?daire=${kod}`);
  const dk = page.getByTestId("daire-karti");
  await dk.getByRole("tab", { name: "Kişiler" }).click();
  const gecmis = dk.getByTestId("gecmis-satir").filter({ hasText: "Eski" }).first();
  await gecmis.getByTestId("gecmis-kisi-ad").click();
  await expect(page.getByTestId("kisi-eski-etiket")).toContainText("Eski malik");

  // Not: "kişi hem eski hem aktif" durumu arayüzden kurulamaz (malik/kiracı formu hep yeni kişi açar; mevcut kişi seçimi yok).
  // Veri katmanında roller ve eskiDonemler ayrı satırlardır (Daireler sekmesi her DaireKisi kaydını ayrı gösterir).
  expect(hatalar, `Konsol hataları: ${hatalar.join(" | ")}`).toEqual([]);
});
