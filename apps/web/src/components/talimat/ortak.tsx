import { Badge } from "@/components/ui/badge";
import type { TalimatDurumu } from "@/lib/veri/talimat";

const DURUM: Record<TalimatDurumu, { ad: string; tone: "warning" | "success" | "neutral" }> = {
  TASLAK: { ad: "TASLAK", tone: "warning" },
  ODENDI: { ad: "ÖDENDİ", tone: "success" },
  IPTAL: { ad: "İPTAL", tone: "neutral" },
};
export function TalimatDurumRozeti({ durum }: { durum: TalimatDurumu }) {
  const d = DURUM[durum];
  return <Badge tone={d.tone} data-testid="talimat-durum" data-durum={durum}>{d.ad}</Badge>;
}

export function ErisimYok({ mesaj }: { mesaj: string }) {
  return <p role="alert" data-testid="talimat-hata" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">{mesaj}</p>;
}
