import type { MetadataRoute } from "next";

// Demo arama motorlarına kapalıdır.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
