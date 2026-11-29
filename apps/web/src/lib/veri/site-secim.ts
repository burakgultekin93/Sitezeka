import { aktifSiteId, yetkiliSiteler } from "@/lib/oturum";
import { SITE_COOKIE } from "@/lib/oturum-imza";
import { SITE_ADI } from "@/lib/veri/daireler";

export { SITE_COOKIE };

export interface SiteKisa { id: string; ad: string; demo: boolean }

/**
 * Site seçici verisi (V2-09): yalnız kullanıcının yetkili olduğu siteler (oturum yoksa + DEMO_MODE: tüm siteler).
 * Aktif site = aktifSiteId() (oturum/çerez); tüm ekranlar aynı siteyi okur. Demo (Kalevar) listede ilk sırada.
 */
export async function siteSecimiGetir(): Promise<{ siteler: SiteKisa[]; aktif: SiteKisa }> {
  const liste = (await yetkiliSiteler()).map((s) => ({ id: s.id, ad: s.ad, demo: s.ad === SITE_ADI }));
  const siteler = [...liste.filter((s) => s.demo), ...liste.filter((s) => !s.demo)];
  const aid = await aktifSiteId();
  const aktif = siteler.find((s) => s.id === aid) ?? siteler[0];
  if (!aktif) throw new Error("Yetkili site yok.");
  return { siteler, aktif };
}
