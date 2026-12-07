import { Badge } from "@/components/ui/badge";
import { DURUM_ADI } from "@/lib/platform/veri";
import type { AbonelikDurum } from "@/lib/abonelik";

const TON: Record<AbonelikDurum, "success" | "primary" | "warning" | "neutral" | "accent"> = { AKTIF: "success", DENEME: "primary", SURESI_DOLDU: "warning", ASKIDA: "neutral", IPTAL: "neutral", PILOT: "accent" };
export function DurumRozeti({ durum }: { durum: AbonelikDurum | null }) {
  return durum ? <Badge tone={TON[durum]} data-durum={durum}>{DURUM_ADI[durum]}</Badge> : <Badge>Aboneliksiz</Badge>;
}
