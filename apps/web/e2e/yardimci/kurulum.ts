// KR-2: Kurulum v2 (tek tablo) için ortak e2e adımları. Eski adım adım sihirbazın yerine geçer.
import { expect } from "./test";
import type { Page } from "@playwright/test";

/** Excel'den kopyalamayı taklit eder: odaktaki hücreye çok hücreli (TSV) yapıştırma olayı gönderir. */
export async function yapistir(page: Page, testid: string, metin: string): Promise<void> {
  await page.getByTestId(testid).focus();
  await page.evaluate((t) => {
    const el = document.activeElement as HTMLElement;
    const dt = new DataTransfer();
    dt.setData("text/plain", t);
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  }, metin);
}

export interface KurulumV2Girdi {
  ad: string; il?: string; ilce?: string;
  /** her blok için daire sayısı (1 eleman = tek bina "Ana Bina") */
  bloklar: number[];
  /** isteğe bağlı blok adları (varsayılan: tek bina "Ana Bina", çoklu "A Blok", "B Blok"…) */
  blokAdlari?: string[];
  /** "1.250,00" gibi sabit aidat; verilmezse "Sonra belirleyeceğim" */
  aidat?: string;
  /** true: tüm dairelere pay=100 yazılır (Başlarken "arsa payı" maddesi tamamlansın) */
  pay?: boolean;
}

/** /kurulum açıkken 4 adımı tamamlar ve "Siteniz hazır" ekranını bekler. */
export async function kurulumV2Doldur(page: Page, g: KurulumV2Girdi): Promise<void> {
  await page.getByLabel("Site adı").fill(g.ad);
  await page.getByLabel("İl", { exact: true }).fill(g.il ?? "Ankara");
  if (g.ilce) await page.getByLabel("İlçe").fill(g.ilce);
  await page.getByTestId("blok-sayisi").fill(String(g.bloklar.length));
  for (let i = 0; i < g.bloklar.length; i++) {
    if (g.blokAdlari?.[i]) await page.getByTestId(`blok-ad-${i}`).fill(g.blokAdlari[i]!);
    await page.getByTestId(`blok-daire-${i}`).fill(String(g.bloklar[i]));
  }
  await page.getByTestId("devam").click();
  const toplam = g.bloklar.reduce((a, b) => a + b, 0);
  await expect(page.locator("[data-satir]")).toHaveCount(toplam);
  if (g.pay) await yapistir(page, "hucre-0-pay", Array(toplam).fill("100").join("\n"));
  await page.getByTestId("devam").click();
  if (g.aidat) { await page.getByTestId("kural-SABIT").check(); await page.getByTestId("aidat-tutar").fill(g.aidat); }
  else await page.getByTestId("kural-SONRA").check();
  await page.getByTestId("devam").click();
  await expect(page.getByTestId("ozet-daire")).toContainText(`${toplam} bağımsız bölüm`);
  await page.getByTestId("kur").click();
  await expect(page.getByTestId("hazir")).toBeVisible({ timeout: 90_000 });
}
