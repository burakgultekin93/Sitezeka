import { cn } from "@/lib/utils";
import { paraBicim } from "@/lib/format";

/** Tutar hücresi: borç koyu turuncu, alacak yeşil, sıfır gri. Sağa hizalı, tabular. */
export function Tutar({ kurus, tur, className }: { kurus: number; tur: "borc" | "alacak" | "notr"; className?: string }) {
  const renk =
    kurus === 0 ? "text-muted-foreground" : tur === "borc" ? "text-warning-text" : tur === "alacak" ? "text-success-text" : "";
  return <span className={cn("tabular-nums whitespace-nowrap font-medium", renk, className)}>{paraBicim(kurus)}</span>;
}
