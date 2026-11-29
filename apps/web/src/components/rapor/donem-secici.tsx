import Link from "next/link";
import { DONEM_SECENEKLERI, type DonemKodu } from "@/lib/rapor-donem";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function DonemSecici({ tur, aktif, baslangic, bitis, tekTarih }: { tur: string; aktif: DonemKodu; baslangic: string; bitis: string; tekTarih?: boolean }) {
  return (
    <div className="flex flex-col gap-3 print:hidden" data-testid="donem-secici">
      <nav aria-label="Dönem" className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1 self-start">
        {DONEM_SECENEKLERI.map((d) => (
          <Link key={d.v} href={`/raporlar/${tur}?donem=${d.v}${d.v === "ozel" ? `&baslangic=${baslangic}&bitis=${bitis}` : ""}`} aria-current={d.v === aktif ? "page" : undefined} data-testid={`donem-${d.v}`}
            className={cn("flex h-10 items-center rounded-md px-4 text-sm font-medium", d.v === aktif ? "bg-card shadow-card" : "text-muted-foreground hover:text-foreground")}>{d.ad}</Link>
        ))}
      </nav>
      {aktif === "ozel" && (
        <form method="get" className="flex flex-wrap items-end gap-3" data-testid="ozel-donem-formu">
          <input type="hidden" name="donem" value="ozel" />
          {!tekTarih && (
            <label className="grid gap-1 text-sm font-medium">Başlangıç
              <input type="date" name="baslangic" defaultValue={baslangic} className="h-11 rounded-lg border border-border bg-card px-3 text-sm" />
            </label>
          )}
          <label className="grid gap-1 text-sm font-medium">{tekTarih ? "Hangi güne göre" : "Bitiş"}
            <input type="date" name="bitis" defaultValue={bitis} className="h-11 rounded-lg border border-border bg-card px-3 text-sm" />
          </label>
          <Button type="submit">Raporu getir</Button>
        </form>
      )}
    </div>
  );
}
