// WEB-2: ana alan adı (tanıtım sitesi) ile uygulama alanı ayrımı. EDGE-GÜVENLİ (saf).
//   KOK_ALAN_ADI  = dokuyonetim.com            -> bu host (ve www.) tanıtım sitesi; "/" karşılama sayfası olur.
//   UYGULAMA_URL  = https://app.dokuyonetim.com -> "30 gün ücretsiz başla", giriş vb. bağlantıların hedefi.
// İkisi de boşsa (yerel/DEMO/pilot) davranış değişmez: "/" panele/girişe gider.
const temizHost = (h: string | null | undefined): string => (h ?? "").toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");

export function kokAlan(env: Record<string, string | undefined> = process.env): string { return temizHost(env.KOK_ALAN_ADI?.trim()); }

/** İstek host'u tanıtım (kök) alanı mı? www. dahil. */
export function kokAlanMi(host: string | null | undefined, env: Record<string, string | undefined> = process.env): boolean {
  const kok = kokAlan(env);
  if (!kok) return false;
  const h = temizHost(host);
  return h === kok || h === `www.${kok}`;
}

/** Uygulama kök adresi (sonda / yok). Boşsa "" = aynı alan (göreli bağlantı). */
export function uygulamaUrl(env: Record<string, string | undefined> = process.env): string {
  const u = (env.UYGULAMA_URL ?? "").trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(u) ? u : "";
}

/** Kök alanda açık yollar (tanıtım + yasal sayfalar + arama motoru dosyaları); gerisi uygulamaya yönlenir. */
export const KOK_ALAN_YOLLARI: readonly string[] = ["/", "/yasal", "/fiyat", "/robots.txt", "/sitemap.xml", "/tanitim"];
export const kokAlanYolu = (yol: string): boolean => KOK_ALAN_YOLLARI.some((p) => (p === "/" ? yol === "/" : yol === p || yol.startsWith(p + "/")));
