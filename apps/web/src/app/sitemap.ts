import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { kokAlanMi } from "@/lib/alan";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const host = (await headers()).get("host");
  if (!kokAlanMi(host)) return [];
  const kok = `https://${host?.replace(/^www\./, "")}`;
  return ["", "/yasal/kullanim-kosullari", "/yasal/kvkk", "/yasal/cerez", "/yasal/mesafeli-satis"].map((y) => ({ url: `${kok}${y}` }));
}
