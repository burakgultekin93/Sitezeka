import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { tarihBicim } from "@/lib/format";

/** Seçili dönemden SONRA girilmiş kayıt varsa sarı uyarı (K6). Tek tıkla "Bu yıl". */
export function DonemDisiBandi({ sonKayit, tur }: { sonKayit: string; tur: string }) {
  return (
    <div role="status" data-testid="donem-disi-bandi" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text print:hidden">
      <CalendarClock className="size-5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 basis-64">Seçili dönemden sonra girilmiş kayıtlar var (son: {tarihBicim(sonKayit)}). Görmek için dönemi değiştirin.</p>
      <Link href={`/raporlar/${tur}?donem=bu-yil`} prefetch={false} data-testid="bu-yila-gec" className="inline-flex h-11 items-center rounded-lg bg-card px-4 font-medium text-foreground shadow-card hover:bg-muted">Bu yıla geç</Link>
    </div>
  );
}
