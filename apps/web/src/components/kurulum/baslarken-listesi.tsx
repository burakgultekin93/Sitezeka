import Link from "next/link";
import { CheckCircle2, ChevronRight, Circle, FileSpreadsheet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { BaslarkenMadde } from "@/lib/veri/baslarken";

export function BaslarkenListesi({ yuzde, maddeler, demo = true }: { yuzde: number; maddeler: BaslarkenMadde[]; demo?: boolean }) {
  const tamam = maddeler.filter((m) => !m.yakinda && m.tamam).length;
  const toplam = maddeler.filter((m) => !m.yakinda).length;
  return (
    <div className="space-y-4" data-testid="baslarken">
      <Card>
        <CardContent className="space-y-3 p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-medium">{tamam} / {toplam} adım tamam</p>
            <p className="text-2xl font-semibold tabular-nums" data-testid="baslarken-yuzde">%{yuzde}</p>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={yuzde} aria-valuemin={0} aria-valuemax={100} aria-label="Kurulum ilerlemesi">
            <div className="h-full rounded-full bg-success transition-all" style={{ width: `${yuzde}%` }} />
          </div>
        </CardContent>
      </Card>

      <ol className="space-y-2">
        {maddeler.map((m) => {
          const icerik = (
            <>
              {m.tamam ? <CheckCircle2 className="size-6 shrink-0 text-success" aria-label="Tamamlandı" /> : <Circle className="size-6 shrink-0 text-muted-foreground" aria-label="Yapılacak" />}
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-semibold", m.tamam && "text-muted-foreground")}>
                  {m.baslik} {m.yakinda && <Badge tone="accent" className="ml-1 align-middle">Yakında</Badge>}
                </span>
                <span className="block text-sm text-muted-foreground">{m.aciklama}</span>
              </span>
              {m.href && !m.yakinda && <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
            </>
          );
          const sinif = "flex min-h-16 items-center gap-3 rounded-[var(--radius-card)] border border-border bg-card px-4 py-3 shadow-card";
          return (
            <li key={m.kod} data-testid={`madde-${m.kod}`} data-tamam={m.tamam ? "1" : "0"}>
              {m.href && !m.yakinda ? <Link href={m.href} className={cn(sinif, "hover:bg-muted")}>{icerik}</Link> : <div className={cn(sinif, m.yakinda && "opacity-70")}>{icerik}</div>}
            </li>
          );
        })}
      </ol>
      <Link href="/aktarim" data-testid="baslarken-excel" className="flex min-h-16 items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-border bg-card px-4 py-3 hover:bg-muted">
        <FileSpreadsheet className="size-6 shrink-0 text-primary" aria-hidden />
        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Excel&apos;den aktarın</span><span className="block text-sm text-muted-foreground">Daireler, malikler, devir bakiyeleri ve banka hareketlerini dosyadan tek seferde alın.</span></span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
      {demo && <p className="text-xs text-muted-foreground">Not: Demo sürümde bu adımların ekranları şimdilik demo siteyi gösterir; yeni sitenizle çalışması bir sonraki sürümde gelir.</p>}
    </div>
  );
}
