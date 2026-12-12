import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { kokAlanMi } from "@/lib/alan";

export const dynamic = "force-dynamic";

// Kök alan (tanıtım sitesi) aranabilir; uygulama alanı, demo ve pilot arama motorlarına kapalıdır.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host");
  if (kokAlanMi(host)) return { rules: [{ userAgent: "*", allow: ["/", "/yasal/"], disallow: ["/api/"] }], sitemap: `https://${host?.replace(/^www\./, "")}/sitemap.xml` };
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
