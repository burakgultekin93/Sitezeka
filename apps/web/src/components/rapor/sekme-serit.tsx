import Link from "next/link";
import { raporBasligi } from "./rapor-katalog";
import { cn } from "@/lib/utils";

/** Aynı başlıktaki raporlar sekme olarak (ONAY-67 A). Dönem seçimi sekme değişince korunur. */
export function SekmeSerit({ tur, sorgu }: { tur: string; sorgu: string }) {
  const b = raporBasligi(tur);
  if (!b || b.raporlar.length < 2) return null;
  return (
    <nav aria-label={`${b.ad} raporları`} className="mb-4 flex gap-1 overflow-x-auto border-b border-border print:hidden" data-testid="rapor-sekmeleri">
      {b.raporlar.map((r) => (
        <Link key={r.tur} href={`/raporlar/${r.tur}${sorgu}`} prefetch={false} aria-current={r.tur === tur ? "page" : undefined} data-testid={`sekme-${r.tur}`}
          className={cn("-mb-px flex h-11 shrink-0 items-center border-b-2 px-4 text-sm font-medium", r.tur === tur ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{r.ad}</Link>
      ))}
    </nav>
  );
}
