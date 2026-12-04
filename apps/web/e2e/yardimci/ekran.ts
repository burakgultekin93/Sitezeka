import type { Locator, Page } from "@playwright/test";
import { ekranKaydet } from "./yardimci/ekran";

/**
 * Ekran görüntüsü yalnız EKRAN_KAYDET=1 iken kaydedilir; aksi halde commit'li demo-ekran/ dosyaları ezilmez.
 * Kullanım: EKRAN_KAYDET=1 pnpm test:e2e:izole
 */
export const EKRAN_KAYDET = process.env.EKRAN_KAYDET === "1";

export async function ekranKaydet(hedef: Page | Locator, secenek: Parameters<Page["screenshot"]>[0]): Promise<void> {
  if (!EKRAN_KAYDET) return;
  await ekranKaydet(page, secenek);
}
