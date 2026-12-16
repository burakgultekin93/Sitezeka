// Pilot sertleştirme: güvenlik başlıkları + CSP ihlali olmaması (konsol hatası / securitypolicyviolation) + tema betiği, grafik, PWA manifest.
import { test, expect } from "./yardimci/test";

const SAYFALAR = ["/panel", "/daireler", "/bakiye/B-12", "/raporlar", "/raporlar/mizan", "/ay-sonu", "/hukuk/adres-etiketi", "/banka", "/asistan", "/sakin/B-12", "/sakin/B-12/ekstre", "/giris"];

test("yanıt başlıkları: CSP nonce, çerçeve yasağı, nosniff, referrer, permissions", async ({ request }) => {
  const r = await request.get("/panel");
  const h = r.headers();
  const csp = h["content-security-policy"] ?? "";
  expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["permissions-policy"]).toContain("camera=()");
  expect(h["x-robots-tag"]).toContain("noindex");
  expect(h["strict-transport-security"], "HSTS yalnız Caddy'de").toBeUndefined();
  // her istekte farklı nonce
  const r2 = await request.get("/panel");
  expect(r2.headers()["content-security-policy"]).not.toBe(csp);
  // statik varlık / PWA manifest kapsam dışı değil: yine de nosniff alır
  const m = await request.get("/manifest.webmanifest");
  expect(m.ok()).toBeTruthy();
  expect(m.headers()["x-content-type-options"]).toBe("nosniff");
});

test("CSP ihlali yok: sayfalar konsol hatasız, tema betiği ve grafik çalışır", async ({ page }) => {
  test.setTimeout(240000);
  const hatalar: string[] = [];
  page.on("console", (m) => { if (m.type() === "error" || /Content Security Policy|Refused to/i.test(m.text())) hatalar.push(`${page.url()} :: ${m.text()}`); });
  page.on("pageerror", (e) => hatalar.push(`${page.url()} :: pageerror ${e.message}`));
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  // Tema betiği (inline, nonce'lu): kayıtlı tema ilk boyamadan önce uygulanmalı.
  await page.goto("/panel");
  await page.evaluate(() => localStorage.setItem("sz-tema", "gece"));
  for (const y of SAYFALAR) {
    await page.goto(y);
    await page.waitForLoadState("networkidle").catch(() => {});
    if (y === "/panel") {
      await expect(page.locator("html")).toHaveAttribute("data-tema", "gece");
      await expect(page.locator(".recharts-surface").first()).toBeVisible();
    }
    const ihlal = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
    expect(ihlal, `CSP ihlali: ${y}`).toEqual([]);
  }
  await page.evaluate(() => localStorage.removeItem("sz-tema"));
  expect(hatalar, hatalar.join("\n")).toEqual([]);
});
