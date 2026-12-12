import { test, expect } from "./yardimci/test";

// MK-1 + GA-1 (izole: pnpm test:e2e:izole mk1). MK1_ONCE=1 ile "önce" görüntüsü alınır.
function konsolDinle(page: import("@playwright/test").Page) {
  const hatalar: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
  page.on("pageerror", (e) => hatalar.push(String(e)));
  return hatalar;
}

test("mk1: makbuz listesi ilk görünümde en az 12 satır, ince şerit, temiz konsol", async ({ page }) => {
  const hatalar = konsolDinle(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/tahsilat");
  await page.waitForTimeout(1500);
  const gorunen = await page.locator('[data-testid="makbuz-satir"]').evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }).length);
  console.log(`MK1 ilk görünen satır: ${gorunen}`);
  await page.screenshot({ path: `../../demo-ekran/${process.env.MK1_ONCE ? "mk1-once" : "mk1-sonra"}.png`, caret: "initial" });
  if (process.env.MK1_ONCE) return;
  expect(gorunen).toBeGreaterThanOrEqual(12);
  const serit = page.getByTestId("ust-serit");
  await expect(serit).toBeVisible();
  expect((await serit.boundingBox())!.height).toBeLessThanOrEqual(96);
  expect(hatalar, hatalar.join(" | ")).toEqual([]);
});

test("mk1: mobilde şerit (chip satırları + arama satırı) 230px'i aşmaz", async ({ page }) => {
  if (process.env.MK1_ONCE) return;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tahsilat");
  await page.waitForTimeout(1000);
  const serit = page.getByTestId("ust-serit");
  await expect(serit).toBeVisible();
  await page.screenshot({ path: "../../demo-ekran/mk1-mobil.png", caret: "initial" });
  expect((await serit.boundingBox())!.height).toBeLessThanOrEqual(230);
});

test("ga1: açıklamasız gider kaydedilemez", async ({ page }) => {
  if (process.env.MK1_ONCE) return;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/giderler");
  await page.getByRole("tab", { name: "Gider kaydı" }).click();
  await page.locator("#g-tutar").fill("100,00");
  await expect(page.getByTestId("gider-kaydet")).toBeDisabled();
  await expect(page.getByTestId("gider-aciklama-hata")).toContainText("Açıklama yazılmadan gider kaydedilemez.");
  await page.locator("#g-acik").fill("ab");
  await expect(page.getByTestId("gider-kaydet")).toBeDisabled();
  await page.locator("#g-acik").fill("Ocak ayı temizlik malzemesi");
  await expect(page.getByTestId("gider-kaydet")).toBeEnabled();
});

// Üst şerit: sol (chip/rozet) ve sağ (arama/düğmeler) bölgeleri örtüşmez, rozet arama kutusunun altına girmez.
for (const w of [1440, 1280, 1024, 390]) {
  test(`mk1: tahsilat şeridinde öğeler örtüşmez (${w}px)`, async ({ page }) => {
    if (process.env.MK1_ONCE) return;
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/tahsilat");
    await page.waitForTimeout(800);
    await page.screenshot({ path: `/private/tmp/claude-501/s/483147725322/scratchpad/tahsilat-${w}.png`, caret: "initial" });
    const serit = page.getByTestId("ust-serit");
    const kutular = await serit.locator("[data-testid='bildirim-baglanti'], [data-testid='ust-serit-ozet'] > li, [data-testid='liste-ara'], [data-testid='makbuz-durum'], [data-testid='yeni-tahsilat-git']").evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { ad: e.getAttribute("data-testid") ?? (e.textContent ?? "").trim().slice(0, 20), x: r.x, y: r.y, w: r.width, h: r.height }; }));
    expect(kutular.length).toBeGreaterThan(3);
    for (let i = 0; i < kutular.length; i++) for (let j = i + 1; j < kutular.length; j++) {
      const a = kutular[i], b = kutular[j];
      const kesisim = a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
      expect(kesisim, `${a.ad} ile ${b.ad} örtüşüyor`).toBe(false);
    }
    const sb = (await serit.boundingBox())!;
    for (const k of kutular) { expect(k.x).toBeGreaterThanOrEqual(sb.x - 1); expect(k.x + k.w).toBeLessThanOrEqual(sb.x + sb.width + 1); }
    // rozet chip'lerin ilki: aramanın altında değil
    const rozet = kutular.find((k) => k.ad === "bildirim-baglanti"), ara = kutular.find((k) => k.ad === "liste-ara");
    if (rozet && ara && w >= 1024) expect(rozet.y).toBeLessThan(ara.y + ara.h);
  });
}
