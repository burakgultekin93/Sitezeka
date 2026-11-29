import type { Rapor, RaporSutun } from "@sitezeka/muhasebe";
import { paraBicim, tarihBicim, yuzdeBicim } from "@/lib/format";
import { cn } from "@/lib/utils";

const sagaMi = (s: RaporSutun) => s.tur === "TUTAR" || s.tur === "SAYI" || s.tur === "YUZDE";

function hucreMetni(s: RaporSutun, v: string | number | null | undefined): string {
  if (v === null || v === undefined || v === "") return "";
  if (s.tur === "TUTAR" && typeof v === "number") return paraBicim(Math.round(v));
  if (s.tur === "TARIH" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return tarihBicim(v);
  if (s.tur === "YUZDE" && typeof v === "number") return yuzdeBicim(v);
  return String(v);
}

export function RaporTablo({ rapor }: { rapor: Rapor }) {
  const kalin = new Set(rapor.kalinSatirlar ?? []);
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border bg-card print:rounded-none print:border-0">
      <table className="w-full border-collapse text-[13px]" data-testid="rapor-tablo">
        <caption className="sr-only">{rapor.baslik}</caption>
        <thead>
          <tr className="border-b border-border bg-muted/60">
            {rapor.sutunlar.map((s) => (
              <th key={s.anahtar} scope="col" className={cn("h-11 px-3 text-xs font-semibold text-muted-foreground", sagaMi(s) ? "text-right" : "text-left")}>{s.ad}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rapor.satirlar.map((satir, i) => (
            <tr key={i} data-testid="rapor-satir" className={cn("border-b border-border last:border-0 hover:bg-muted/40", kalin.has(i) && "bg-muted/40 font-semibold")}>
              {rapor.sutunlar.map((s) => (
                <td key={s.anahtar} className={cn("min-h-11 px-3 py-2.5", sagaMi(s) ? "whitespace-nowrap text-right tabular-nums" : "text-left")}>{hucreMetni(s, satir[s.anahtar])}</td>
              ))}
            </tr>
          ))}
        </tbody>
        {rapor.toplamlar && (
          <tfoot>
            <tr className="border-t-2 border-foreground/30 bg-primary-soft font-bold" data-testid="rapor-toplam">
              {rapor.sutunlar.map((s) => (
                <td key={s.anahtar} className={cn("px-3 py-3", sagaMi(s) ? "whitespace-nowrap text-right tabular-nums" : "text-left")} data-kolon={s.anahtar}
                  data-kurus={s.tur === "TUTAR" && typeof rapor.toplamlar![s.anahtar] === "number" ? String(rapor.toplamlar![s.anahtar]) : undefined}>
                  {hucreMetni(s, rapor.toplamlar![s.anahtar])}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
