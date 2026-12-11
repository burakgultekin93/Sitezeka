"use client";
// RP-3c: her rapor sayfasının ortak üst şeridi: dönem seçici (children) · esas rozeti · "Veri: gg.aa.yyyy ss:dd" · Yenile · Excel/Word · Yazdır.
import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, FileText, RefreshCw, Sheet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { RaporYazdirDugmesi } from "./yazdir-dugmesi";
import { raporYenileAction } from "@/lib/rapor-yenile-actions";

export function UstSerit({ esas, esasEtiketi, veriMetni, excelHref, wordHref, children }: {
  esas?: "NAKIT" | "TAHAKKUK" | "ANLIK";
  esasEtiketi?: string;
  veriMetni?: string;
  excelHref?: string;
  wordHref?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const [yenilendi, setYenilendi] = React.useState(false);
  function yenile() {
    basla(async () => {
      await raporYenileAction(); // sunucu önbelleğini atla
      router.refresh();
      setYenilendi(true);
      setTimeout(() => setYenilendi(false), 2500);
    });
  }
  return (
    <div className="mb-5 flex flex-col gap-3 rounded-[var(--radius-card)] border border-border bg-card p-3 print:hidden" data-testid="ust-serit">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {esasEtiketi && <Badge tone={esas === "NAKIT" ? "success" : esas === "TAHAKKUK" ? "primary" : "neutral"} data-testid="esas-rozeti" title="Rakamların hangi yöntemle hesaplandığı">{esasEtiketi}</Badge>}
        {veriMetni && <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground" data-testid="veri-zamani"><Clock className="size-4" aria-hidden /> Veri: {veriMetni}</span>}
        <Button variant="outline" size="sm" className="h-11 sm:h-9" onClick={yenile} disabled={bekliyor} data-testid="rapor-yenile" aria-label="Raporu yenile: veriyi baştan oku">
          {yenilendi ? <Check aria-hidden /> : <RefreshCw className={bekliyor ? "animate-spin" : ""} aria-hidden />} {bekliyor ? "Yenileniyor…" : yenilendi ? "Yenilendi" : "Yenile"}
        </Button>
        <span role="status" className="sr-only">{yenilendi ? "Rapor yenilendi" : ""}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {excelHref && <a href={excelHref} data-testid="excel-indir" className={buttonVariants({ variant: "outline" })}><Sheet aria-hidden /> Excel</a>}
          {wordHref && <a href={wordHref} data-testid="word-indir" className={buttonVariants({ variant: "default" })}><FileText aria-hidden /> Word olarak indir</a>}
          <RaporYazdirDugmesi />
        </div>
      </div>
      {children}
    </div>
  );
}
