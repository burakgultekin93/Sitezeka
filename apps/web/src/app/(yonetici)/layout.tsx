import type { ReactNode } from "react";
import { UygulamaKabugu } from "@/components/yerlesim/uygulama-kabugu";
import { siteSecimiGetir } from "@/lib/veri/site-secim";
import { menuRozetleri } from "@/lib/veri/menu-rozet";
import { kullaniciGostergesi } from "@/lib/oturum";

export const dynamic = "force-dynamic";

export default async function YoneticiLayout({ children }: { children: ReactNode }) {
  const [{ siteler, aktif }, kullanici] = await Promise.all([siteSecimiGetir(), kullaniciGostergesi()]);
  const rozetler = await menuRozetleri().catch(() => ({}));
  return <UygulamaKabugu siteler={siteler} aktif={aktif} kullanici={kullanici} rozetler={rozetler}>{children}</UygulamaKabugu>;
}
