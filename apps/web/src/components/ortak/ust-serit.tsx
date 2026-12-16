import * as React from "react";
import { cn } from "@/lib/utils";

export interface SeritOzeti { etiket: string; deger: React.ReactNode; /** Tam açıklama (fare/odak ipucu) */ ipucu?: string; ton?: "notr" | "uyari" | "basari" }

const TON: Record<NonNullable<SeritOzeti["ton"]>, string> = {
  notr: "border-border bg-muted text-foreground",
  uyari: "border-warning/40 bg-warning-soft text-warning-text",
  basari: "border-success/40 bg-success-soft text-success-text",
};

/**
 * Liste ekranlarının üstünde TEK SATIRLIK şerit: kısa sayısal özetler (chip) + süzgeçler + eylem düğmeleri.
 * Dar ekranda sarar. Büyük kart blokları yerine kullanılır; liste ilk bakışta görünsün diye.
 */
export function UstSerit({ ozetler, children, onEk, etiket = "Özet ve araçlar", className }: { ozetler?: SeritOzeti[]; /** Özet chip'lerinin yanına ek öğe (ör. uyarı bağlantısı) */ onEk?: React.ReactNode; children?: React.ReactNode; etiket?: string; className?: string }) {
  return (
    <section aria-label={etiket} data-testid="ust-serit" className={cn("mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-[var(--radius-card)] border border-border bg-card px-3 py-2 print:hidden", className)}>
      {/* Sol bölge: ek öğe (ör. bildirim rozeti) + chip'ler. Taşarsa sarar; başka öğenin altına girmez. */}
      <div className="flex min-w-[min(100%,16rem)] flex-1 flex-wrap items-center gap-1.5 max-sm:basis-full" data-testid="ust-serit-sol">
        {onEk && <div className="flex shrink-0 items-center">{onEk}</div>}
        {ozetler && ozetler.length > 0 && (
          <ul className="contents" data-testid="ust-serit-ozet">
            {ozetler.map((o) => (
              <li key={o.etiket} title={o.ipucu ?? `${o.etiket}: ${typeof o.deger === "string" ? o.deger : ""}`} className={cn("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs", TON[o.ton ?? "notr"])}>
                <span className="text-muted-foreground">{o.etiket}</span><strong className="font-semibold tabular-nums">{o.deger}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* Sağ bölge: arama + süzgeç + düğmeler; daralmaz. */}
      {children && <div className="flex items-center justify-end gap-2 sm:shrink-0 max-sm:basis-full" data-testid="ust-serit-sag">{children}</div>}
    </section>
  );
}
