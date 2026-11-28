import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { SITE_ADI } from "@/lib/veri/daireler";

export const SITE_COOKIE = "sz_site";

export interface SiteKisa { id: string; ad: string; demo: boolean }

/**
 * Site seçici verisi. DEMO NOTU (V2-11): mevcut ekranlar hâlâ yalnız demo siteyi (Kalevar) okur;
 * seçilen yeni site yalnız /baslarken sayfasında görünür. Çoklu site tam desteği V2-09'da.
 */
export async function siteSecimiGetir(): Promise<{ siteler: SiteKisa[]; aktif: SiteKisa }> {
  const tum = await db.site.findMany({ select: { id: true, ad: true }, orderBy: { olusturma: "asc" } });
  const siteler = tum.map((s) => ({ ...s, demo: s.ad === SITE_ADI }));
  const demo = siteler.find((s) => s.demo) ?? { id: "", ad: SITE_ADI, demo: true };
  const cid = (await cookies()).get(SITE_COOKIE)?.value;
  const aktif = siteler.find((s) => s.id === cid) ?? demo;
  return { siteler: [demo, ...siteler.filter((s) => !s.demo)], aktif };
}
