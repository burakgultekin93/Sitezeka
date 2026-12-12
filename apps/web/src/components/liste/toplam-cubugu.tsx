import { paraBicim } from "@/lib/format";

export interface ToplamKalemi { etiket: string; kurus: number }

/** Listelerin altındaki ortak "Toplam" satırı. Tutarlar çağıran tarafından kurusToplam (decimal.js) ile toplanır. */
export function ToplamCubugu({ adet, toplamlar }: { adet: number; toplamlar: ToplamKalemi[] }) {
  if (toplamlar.length === 0 || adet === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center justify-end gap-x-6 gap-y-1 rounded-lg border-t-2 border-foreground/30 bg-primary-soft px-4 py-3 text-sm font-semibold" data-testid="liste-toplam">
      <span className="mr-auto">Toplam ({adet} kayıt)</span>
      {toplamlar.map((t) => <span key={t.etiket} className="tabular-nums" data-kurus={t.kurus}><span className="font-normal text-muted-foreground">{t.etiket}: </span>{paraBicim(t.kurus)}</span>)}
    </div>
  );
}
