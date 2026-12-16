import type { ReactNode } from "react";
import { aktifBaglam } from "@/lib/oturum";
import { siteGetir } from "@/lib/veri/daireler";
import { okunduSorgula } from "@/lib/veri/kvkk";
import { kodGecerli } from "@/lib/veri/sakin-erisim";
import { OkudumKapisi } from "@/components/sakin/okudum-kapisi";

/**
 * KV-1 "Okudum" kapısı (P1-1 A1): oturumlu sakin, güncel aydınlatma metnini okumadıysa içerik HİÇ çizilmez; tam ekran kapı gösterilir.
 * Yönetici/demo ("sakin gibi gör") kapıdan geçmez. Yetkisiz/başka daire: kapı atlanır, sayfa kendi 404'ünü verir.
 */
export default async function DaireYerlesimi({ children, params }: { children: ReactNode; params: Promise<{ daire: string }> }) {
  const { daire } = await params;
  const kod = decodeURIComponent(daire);
  if (kodGecerli(kod)) {
    const b = await aktifBaglam().catch(() => null);
    if (b?.oturum && b.roller.includes("SAKIN") && b.daireKod?.toUpperCase() === kod.toUpperCase()) {
      const okundu = await okunduSorgula((await siteGetir()).id, kod.toUpperCase());
      if (!okundu.okundu) return <OkudumKapisi daire={kod.toUpperCase()} />;
    }
  }
  return <>{children}</>;
}
