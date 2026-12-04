import type { Page } from "@playwright/test";
import { test, expect } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/g29-ekran";
test.describe.configure({ mode: "serial" });

async function sifirla(page: Page) {
  await page.goto("/genel-kurul");
  await page.getByRole("button", { name: "Demo verisini sıfırla" }).click();
  await expect(page.getByRole("status").filter({ hasText: "sıfırlandı" })).toBeVisible();
}

test("genel kurul: hızlı katılım -> nisap -> hızlı oylama -> 4 belge -> sıfırla", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sifirla(page);

  // Adım 1: hazırlık
  await expect(page.getByTestId("malik-ozet")).toContainText("48");
  await expect(page.getByTestId("cagri-kontrol")).toContainText("DOĞRULANMADI");
  await expect(page.getByTestId("cagri-kontrol")).toContainText("48");
  await expect(page.getByTestId("malik-ozet")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/1-hazirlik-masaustu.png`, fullPage: true });

  // Adım 2: hazirun
  await page.getByTestId("adim-2").click();
  await expect(page.getByTestId("nisap-durum")).toContainText("SAĞLANMADI");
  await page.getByTestId("hizli-katilim").click();
  await expect(page.getByTestId("nisap-hazir")).toContainText("Hazır: 32/48 bölüm");
  await expect(page.getByTestId("nisap-durum")).toContainText("SAĞLANDI");
  await expect(page.getByTestId("nisap-durum")).not.toContainText("SAĞLANMADI");
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/2-hazirun-masaustu.png`, fullPage: true });

  // vekil sınırı: aynı vekil 3 bölüm -> üçüncüde kırmızı hata (gelmeyen bölümler: 33. sıradan sonrası)
  const gelmeyen = (await page.getByTestId("hazirun-listesi").locator("li").evaluateAll((l) =>
    l.filter((x) => x.querySelector('[aria-pressed="true"]')?.textContent === "Gelmedi").map((x) => x.getAttribute("data-testid")!.replace("satir-", "")))).slice(0, 3);
  expect(gelmeyen.length).toBe(3);
  for (const [i, kod] of gelmeyen.entries()) {
    await page.getByRole("button", { name: `${kod} Vekil` }).click();
    await page.getByLabel("Vekilin adı soyadı").fill("Demo Vekil");
    await page.getByLabel("Vekâletname belge no").fill(`VK-${i + 1}`);
    await page.getByRole("button", { name: "Vekil olarak kaydet" }).click();
    if (i < 2) await expect(page.getByTestId(`satir-${kod}`)).toContainText("Vekil: Demo Vekil");
  }
  await expect(page.getByTestId(`satir-${gelmeyen[2]}`).getByRole("alert")).toContainText("Vekil sınırı aşıldı");
  await ekranKaydet(page, { path: `${EKRAN}/2-hazirun-vekil-hata-masaustu.png` });
  // docx linki
  const h = await request.get("/api/genel-kurul/belge/hazirun");
  expect(h.status()).toBe(200);

  // Adım 3: oylama
  await page.getByTestId("adim-3").click();
  await page.getByTestId("hizli-oylama").click();
  await expect(page.getByTestId("oylama-listesi")).toBeVisible();
  await expect(page.getByTestId("sonuc-rozeti").filter({ hasText: "KABUL" }).first()).toBeVisible();
  // madde 4: sayı çoğunluğu var, arsa payı çoğunluğu yok -> KABUL değil
  await expect(page.getByTestId("madde-4").getByTestId("sonuc-rozeti")).not.toHaveText("KABUL");
  await expect(page.getByTestId("madde-4").getByTestId("sayi-var-pay-yok")).toContainText("arsa payı çoğunluğu yok");
  await expect(page.getByTestId("madde-1").getByTestId("sonuc-rozeti")).toHaveText("KABUL");
  // madde 6 dilek-temenni: oylama/karar yok
  await expect(page.getByTestId("madde-6").getByTestId("karar-alinmaz")).toContainText("karar alınmaz");
  await expect(page.getByTestId("madde-6").getByTestId("sonuc-rozeti")).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/3-oylama-masaustu.png`, fullPage: true });

  // Adım 4: belgeler
  await page.getByTestId("adim-4").click();
  await expect(page.getByTestId("taslak-uyari")).toContainText("TASLAK — AVUKAT ONAYI BEKLİYOR");
  await page.getByTestId("kararlari-olustur").click();
  await expect(page.getByTestId("belge-kartlari")).toBeVisible();
  await expect(page.getByText("5 karar oluşturuldu")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await ekranKaydet(page, { path: `${EKRAN}/4-belgeler-masaustu.png`, fullPage: true });
  for (const tur of ["cagri", "hazirun", "tutanak", "karar-defteri"]) {
    const href = await page.getByTestId(`indir-${tur}`).getAttribute("href");
    const r = await request.get(href!);
    expect(r.status(), tur).toBe(200);
    expect(r.headers()["content-type"]).toContain("wordprocessingml.document");
  }

  // sıfırla
  await page.getByRole("button", { name: "Demo verisini sıfırla" }).click();
  await expect(page.getByRole("status").filter({ hasText: "sıfırlandı" })).toBeVisible();
  await page.getByTestId("adim-2").click();
  await expect(page.getByTestId("nisap-hazir")).toContainText("Hazır: 0/48");
});

test("genel kurul mobil ekran görüntüleri", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sifirla(page);
  await page.getByTestId("adim-2").click();
  await page.getByTestId("hizli-katilim").click();
  await expect(page.getByTestId("nisap-hazir")).toContainText("Hazır: 32/48");
  await expect(page.getByTestId("nisap-hazir")).toBeVisible();
  await ekranKaydet(page, { path: `${EKRAN}/2-hazirun-mobil.png` });
  await sifirla(page);
});
