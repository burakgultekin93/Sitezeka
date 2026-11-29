import type { ReactNode } from "react";
import { UygulamaKabugu } from "@/components/yerlesim/uygulama-kabugu";
import { siteSecimiGetir } from "@/lib/veri/site-secim";
import { kullaniciGostergesi } from "@/lib/oturum";

export const dynamic = "force-dynamic";

export default async function YoneticiLayout({ children }: { children: ReactNode }) {
  const [{ siteler, aktif }, kullanici] = await Promise.all([siteSecimiGetir(), kullaniciGostergesi()]);
  return <UygulamaKabugu siteler={siteler} aktif={aktif} kullanici={kullanici}>{children}</UygulamaKabugu>;
}
