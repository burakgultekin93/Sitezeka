import { expect, test } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";

const EKRAN = "../../demo-ekran/p0";

for (const [yol, baslik] of [["/panel", "Bugün yapılacaklar"], ["/tahsilat", "Tahsilat"], ["/giderler", "Giderler"], ["/raporlar/mizan", "Rapor"]] as const) {
  test(`P0-7 "?" düğmesi yardım panelini açar: ${yol}`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 800 });
    await page.goto(yol);
    await page.getByTestId("yardim-ac").click();
    const panel = page.getByTestId("yardim-paneli");
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("heading", { name: baslik, exact: true })).toBeVisible();
    await expect(panel.getByText("Bu sayfa ne işe yarar?")).toBeVisible();
    await expect(panel.getByText("3 adımda nasıl?")).toBeVisible();
    await expect(panel.getByRole("listitem")).toHaveCount(3);
    await expect(page.getByTestId("yardim-video")).toHaveCount(0); // video yoksa bölüm yok
    if (yol === "/tahsilat") await ekranKaydet(page, { path: `${EKRAN}/yardim-paneli.png` });
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });
}
