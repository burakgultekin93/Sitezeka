import { expect, test as temel, type Locator } from "@playwright/test";

/**
 * Hidrasyon bekleyen test/expect. next dev'de sayfa HTML'i gelir ama React olay işleyicileri biraz sonra bağlanır
 * (sert yeniden yükleme sonrası dev'de bu birkaç saniye sürebilir); bu aralıktaki click/fill sessizce kaybolur.
 * Üretim derlemesinde aralık yok denecek kadar kısadır. React hidrasyon bitince DOM düğümüne `__reactProps$...` anahtarı koyar;
 * eylemden önce bunu bekleriz (sabit süre değil, koşul). Hiç gelmezse (React dışı öğe) 8 sn sonra olduğu gibi devam edilir.
 * Bu dosya `@playwright/test` yerine içe aktarılır: import { test, expect } from "./yardimci/test".
 */
const EYLEMLER = ["click", "dblclick", "fill", "check", "uncheck", "selectOption", "press", "pressSequentially", "setChecked", "setInputFiles", "hover"] as const;
const YAMA = Symbol.for("sitezeka.hidrasyon");

async function hidrasyonBekle(l: Locator): Promise<void> {
  await l.evaluate(
    (el) => new Promise<void>((ok) => {
      const bagli = () => Object.keys(el).some((k) => k.startsWith("__reactProps$"));
      if (bagli()) return ok();
      const t = setInterval(() => { if (bagli()) { clearInterval(t); clearTimeout(z); ok(); } }, 50);
      const z = setTimeout(() => { clearInterval(t); ok(); }, 8000);
    }),
    undefined,
    { timeout: 15000 },
  ).catch(() => { /* öğe yok/ayrıldı: asıl eylem kendi hatasını verir */ });
}

export const test = temel.extend({
  page: async ({ page }, use) => {
    const proto = Object.getPrototypeOf(page.locator("html")) as Record<string | symbol, unknown>;
    if (!proto[YAMA]) {
      proto[YAMA] = true;
      for (const ad of EYLEMLER) {
        const asil = proto[ad] as ((this: Locator, ...a: unknown[]) => Promise<unknown>) | undefined;
        if (!asil) continue;
        proto[ad] = async function (this: Locator, ...a: unknown[]) { await hidrasyonBekle(this); return asil.apply(this, a); };
      }
    }
    await use(page);
  },
});
export { expect };
