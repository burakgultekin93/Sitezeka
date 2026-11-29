import type { ReactNode } from "react";
import { Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { siteGetir } from "@/lib/veri/daireler";

export default async function SakinYerlesimi({ children }: { children: ReactNode }) {
  const SITE_ADI = (await siteGetir()).ad;
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold leading-tight">{SITE_ADI}</p>
            <p className="text-xs text-muted-foreground">Sakin portalı</p>
          </div>
          <Badge tone="accent">DEMO · sahte veri</Badge>
        </div>
      </header>
      <main className="mx-auto max-w-md px-4 pb-16 pt-5">{children}</main>
    </div>
  );
}
