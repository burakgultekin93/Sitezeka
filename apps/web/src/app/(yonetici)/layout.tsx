import type { ReactNode } from "react";
import { UygulamaKabugu } from "@/components/yerlesim/uygulama-kabugu";
import { SITE_ADI } from "@/lib/demo-veri";

export default function YoneticiLayout({ children }: { children: ReactNode }) {
  return <UygulamaKabugu siteAdi={SITE_ADI}>{children}</UygulamaKabugu>;
}
