import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { PlatformKabugu } from "@/components/platform/kabuk";
import { db } from "@/lib/db";
import { platformOturum } from "@/lib/platform/oturum";

export const dynamic = "force-dynamic";

// Savunma katmanı: middleware zaten oturumsuzu 404'ler; burada DB'de aktif PlatformYonetici de doğrulanır.
export default async function PanelDuzeni({ children }: { children: ReactNode }) {
  const o = await platformOturum();
  if (!o) notFound();
  const bekleyen = await db.odemeKaydi.count({ where: { durum: "BEKLIYOR" } });
  return <PlatformKabugu kullaniciAd={o.ad} bekleyenOdeme={bekleyen}>{children}</PlatformKabugu>;
}
