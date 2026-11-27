import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", {
  variants: {
    tone: {
      neutral: "bg-muted text-muted-foreground",
      success: "bg-success-soft text-success-text",
      warning: "bg-warning-soft text-warning-text",
      primary: "bg-primary-soft text-primary",
      accent: "bg-accent-soft text-accent",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}

export type OdemeDurumu = "ODENDI" | "KISMI" | "GECIKMIS" | "BEKLIYOR";
const durumEtiket: Record<OdemeDurumu, { ad: string; tone: "success" | "warning" | "neutral" | "primary" }> = {
  ODENDI: { ad: "Ödendi", tone: "success" },
  KISMI: { ad: "Kısmi", tone: "primary" },
  GECIKMIS: { ad: "Gecikmiş", tone: "warning" },
  BEKLIYOR: { ad: "Bekliyor", tone: "neutral" },
};
export function DurumRozeti({ durum }: { durum: OdemeDurumu }) {
  const d = durumEtiket[durum];
  return <Badge tone={d.tone}>{d.ad}</Badge>;
}
