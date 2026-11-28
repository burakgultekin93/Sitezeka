import { AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/** 1234 -> "1.234" (yalnızca biçim). */
export const sayi = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export const NISAP_ADI: Record<"BASIT" | "NITELIKLI" | "OYBIRLIGI", string> = {
  BASIT: "Basit çoğunluk", NITELIKLI: "Nitelikli çoğunluk", OYBIRLIGI: "Oybirliği",
};
export const NISAP_TON: Record<"BASIT" | "NITELIKLI" | "OYBIRLIGI", "neutral" | "primary" | "accent"> = {
  BASIT: "neutral", NITELIKLI: "primary", OYBIRLIGI: "accent",
};

export function DogrulanmadiRozeti({ metin = "DOĞRULANMADI" }: { metin?: string }) {
  return (
    <Badge tone="warning" title="Bu kural avukat tarafından henüz doğrulanmadı">
      <ShieldAlert className="size-3.5" aria-hidden /> {metin}
    </Badge>
  );
}

export function Bildirim({ ok, mesaj }: { ok: boolean; mesaj: string }) {
  return (
    <div role={ok ? "status" : "alert"} className={`mb-4 flex items-center gap-2 rounded-lg border p-4 text-sm font-medium ${ok ? "border-success/30 bg-success-soft text-success-text" : "border-danger/40 bg-danger-soft text-[#b91c1c]"}`}>
      {ok ? <CheckCircle2 className="size-5 shrink-0" aria-hidden /> : <AlertCircle className="size-5 shrink-0" aria-hidden />}
      {mesaj}
    </div>
  );
}
