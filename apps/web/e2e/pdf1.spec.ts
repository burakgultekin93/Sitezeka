// PDF-1: toplu hesap durumu PDF'leri. Demo verisi (sahte). Hiçbir şey dışarı gönderilmez.
import { unzipSync } from "fflate";
import { readFileSync } from "node:fs";
import { expect, test } from "./yardimci/test";
import { ekranKaydet } from "./yardimci/ekran";

const SAYFA = "/iletisim/hesap-durumu";

test("PDF-1: sayfa, tek PDF indirme, kopyalama", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SAYFA);
  await expect(page.getByRole("heading", { name: "Hesap durumu PDF'leri" })).toBeVisible();
  await expect(page.getByTestId("mesaj-paneli")).toContainText("TASLAK — AVUKAT ONAYI BEKLİYOR");
  const tablo = page.getByTestId("hesap-durumu-tablo");
  await expect(tablo).toBeVisible();
  expect(await tablo.locator("tbody tr").count()).toBeGreaterThan(40);
  await ekranKaydet(page, { path: "../../demo-ekran/pdf1/sayfa-1440.png", fullPage: true });

  // yalnız borçlular
  await page.getByTestId("suzgec-kitle").selectOption("BORCLU");
  const borclu = await tablo.locator("tbody tr").count();
  expect(borclu).toBeGreaterThan(0);
  expect(borclu).toBeLessThan(60);

  // tek PDF indir (dosya adı adsız)
  const satir = tablo.locator("tbody tr").first();
  const daire = (await satir.locator("td").nth(1).innerText()).trim();
  const [indirme] = await Promise.all([page.waitForEvent("download"), satir.getByRole("link", { name: /PDF indir/ }).click()]);
  expect(indirme.suggestedFilename()).toMatch(new RegExp(`^${daire}_(malik|kiraci)_hesap-durumu_\\d{4}-\\d{2}\\.pdf$`));
  const yol = await indirme.path();
  expect(readFileSync(yol!).subarray(0, 5).toString()).toBe("%PDF-");

  // satırdan mesaj kopyala: tona göre, yer tutucular dolu, tutar yok
  await satir.getByRole("button", { name: /mesajı kopyala/i }).click();
  await expect(page.getByTestId("kopya-durumu")).toContainText("kopyalandı");
  const pano = await page.evaluate(() => navigator.clipboard.readText());
  expect(pano).toContain("Kalevar Demo Sitesi");
  expect(pano).not.toMatch(/\{(ad|daire|site)\}/);
  expect(pano).not.toMatch(/₺|TL\b|\d[.,]\d{2}/);
});

test("PDF-1: mesaj metnini düzenle, kopyala, kaydet, varsayılana dön", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(SAYFA);
  const alan = page.getByTestId("mesaj-metin-NAZIK");
  const varsayilan = await alan.inputValue();
  expect(varsayilan).toContain("{site}");
  await alan.fill("Merhaba {ad}, {daire} için belgeniz ektedir. Teşekkürler.");
  await page.getByTestId("mesaj-kopyala-NAZIK").click();
  await expect(page.getByTestId("mesaj-durum-NAZIK")).toContainText("Kopyalandı");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("Merhaba {ad}, {daire} için belgeniz ektedir. Teşekkürler.");
  await page.getByTestId("mesaj-kaydet-NAZIK").click();
  await expect(page.getByTestId("mesaj-durum-NAZIK")).toContainText("Kaydedildi");

  // yeniden yükleyince saklanmış metin gelir; satırdaki kopyalama düzenlenmiş metni doldurur
  await page.reload();
  await expect(page.getByTestId("mesaj-metin-NAZIK")).toHaveValue("Merhaba {ad}, {daire} için belgeniz ektedir. Teşekkürler.");
  await page.getByTestId("suzgec-kitle").selectOption("BORCLU");
  const nazikler = page.locator('[data-testid^="ton-"]', { hasText: "Nazik" });
  if (await nazikler.count()) {
    const kimlik = (await nazikler.first().getAttribute("data-testid"))!.replace("ton-", "");
    await page.getByTestId(`kopyala-${kimlik}`).click();
    const pano = await page.evaluate(() => navigator.clipboard.readText());
    expect(pano).toContain(`${kimlik.split("-").slice(0, 2).join("-")} için belgeniz ektedir`);
  }

  await page.getByTestId("mesaj-sifirla-NAZIK").click();
  await expect(page.getByTestId("mesaj-metin-NAZIK")).toHaveValue(varsayilan);
  await page.reload();
  await expect(page.getByTestId("mesaj-metin-NAZIK")).toHaveValue(varsayilan);
});

test("PDF-1: seçilenleri ZIP indir; içinde N dosya; mobil görünüm", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(SAYFA);
  await page.getByTestId("suzgec-kitle").selectOption("BORCLU");
  const tablo = page.getByTestId("hesap-durumu-tablo");
  const n = await tablo.locator("tbody tr").count();
  await expect(page.getByTestId("zip-indir")).toBeDisabled();
  await page.getByTestId("hepsini-sec").click();
  await expect(page.getByTestId("zip-indir")).toContainText(`(${n})`);
  const [zip] = await Promise.all([page.waitForEvent("download"), page.getByTestId("zip-indir").click()]);
  expect(zip.suggestedFilename()).toMatch(/^hesap-durumu_\d{4}-\d{2}\.zip$/);
  await expect(page.getByTestId("zip-bitti")).toContainText(`${n} PDF`);
  const icerik = unzipSync(new Uint8Array(readFileSync((await zip.path())!)));
  const adlar = Object.keys(icerik);
  expect(adlar).toHaveLength(n);
  expect(adlar.every((a) => /^[A-Za-z0-9-]+_(malik|kiraci)_hesap-durumu_\d{4}-\d{2}\.pdf$/.test(a))).toBe(true);
  expect(Buffer.from(icerik[adlar[0]!]!).subarray(0, 5).toString()).toBe("%PDF-");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByTestId("mesaj-paneli")).toBeVisible();
  await ekranKaydet(page, { path: "../../demo-ekran/pdf1/sayfa-390.png", fullPage: true });
});

test("PDF-1: API geçersiz girdiyi 400 ile reddeder", async ({ request }) => {
  const r = await request.get("/api/hesap-durumu/pdf?daire=ZZ-99&rol=MALIK");
  expect(r.status()).toBe(400);
  const t = await request.post("/api/hesap-durumu/toplu", { data: { ogeler: [] } });
  expect(t.status()).toBe(400);
});
