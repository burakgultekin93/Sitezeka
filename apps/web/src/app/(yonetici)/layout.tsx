import type { ReactNode } from "react";
import { UygulamaKabugu } from "@/components/yerlesim/uygulama-kabugu";
import { siteSecimiGetir } from "@/lib/veri/site-secim";

export const dynamic = "force-dynamic";

export default async function YoneticiLayout({ children }: { children: ReactNode }) {
  const { siteler, aktif } = await siteSecimiGetir();
  return <UygulamaKabugu siteler={siteler} aktif={aktif}>{children}</UygulamaKabugu>;
}
