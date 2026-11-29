import { test, expect } from "@playwright/test";

// V2-07 iletişim: borçlulara SMS önizle -> sadeleştir açık -> simüle et -> kredi düştü -> giden kutusunda SIMULE_EDILDI
test("iletişim: borçlulara SMS önizlenir, simüle edilir, kredi düşer, giden kutusunda görünür", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/iletisim");
  await expect(page.getByTestId("demo-bandi")).toContainText("simüle edilir");
  const krediOnce = Number((await page.getByTestId("sms-kredisi").locator("strong").innerText()).replace(/\D/g, ""));

  await page.getByTestId("kitle-sec").selectOption("BORCLULAR");
  const sablon = page.getByTestId("sablon-sec");
  const secenekler = await sablon.locator("option").evaluateAll((o) => (o as HTMLOptionElement[]).map((x) => x.value).filter(Boolean));
  expect(secenekler.length).toBeGreaterThan(0);
  await sablon.selectOption(secenekler[0]!);
  await expect(page.getByTestId("sadelestir")).toBeChecked();
  await expect(page.getByTestId("onizleme")).toBeVisible();
  await expect(page.getByTestId("onizleme-ornek").first()).toBeVisible({ timeout: 15000 });
  expect(await page.getByTestId("onizleme-ornek").count()).toBeLessThanOrEqual(3);
  const alici = Number((await page.getByTestId("onizleme-alici").innerText()).replace(/\D/g, ""));
  expect(alici).toBeGreaterThan(0);

  await page.getByTestId("simule-et").click();
  await expect(page.getByTestId("gonderim-sonuc")).toContainText("Simüle edildi");
  await expect(page.getByTestId("gonderim-sonuc")).toContainText("gerçekten gönderilmedi");
  const dusen = Number((await page.getByTestId("kredi-dusen").innerText()).replace(/\D/g, ""));
  expect(dusen).toBeGreaterThan(0);
  expect(Number((await page.getByTestId("kredi-kalan").innerText()).replace(/\D/g, ""))).toBe(krediOnce - dusen);

  await page.getByRole("button", { name: "Giden kutusunu aç" }).click();
  await expect(page.getByTestId("giden-liste")).toBeVisible();
  await expect(page.getByTestId("giden-parti").first().getByTestId("durum-rozet")).toHaveAttribute("data-durum", "SIMULE_EDILDI");
});
