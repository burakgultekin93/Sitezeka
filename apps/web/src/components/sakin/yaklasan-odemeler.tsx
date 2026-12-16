import { CalendarCheck, CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { paraBicim, tarihBicim } from "@/lib/format";
import type { YaklasanOdemeler } from "@/lib/veri/ileri-tarihli";

/** Sakin portalı: vadesi henüz gelmemiş ödemeler. Borç kartından AYRIDIR; tahmin satırı içermez (veri katmanı süzer). */
export function YaklasanOdemelerKarti({ veri }: { veri: YaklasanOdemeler }) {
  const ilk = veri.satirlar.slice(0, 5);
  const kalan = veri.satirlar.slice(5);
  const satir = (o: YaklasanOdemeler["satirlar"][number], i: number) => (
    <li key={`${o.vade}-${o.kalem}-${i}`} className="flex items-center justify-between gap-3 px-4 py-3" data-testid="yaklasan-satir">
      <div className="min-w-0">
        <p className="font-medium">{o.ad}{o.taksit ? ` ${o.taksit}` : ""}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">Vade {tarihBicim(o.vade)} <Badge tone="primary">Vadesi gelmedi</Badge></p>
      </div>
      <span className="whitespace-nowrap text-lg font-semibold tabular-nums">{paraBicim(o.tutarKurus)}</span>
    </li>
  );
  return (
    <section aria-labelledby="yaklasan-baslik" data-testid="yaklasan-odemeler">
      <h2 id="yaklasan-baslik" className="flex items-center gap-2 text-lg font-semibold"><CalendarClock className="size-5 text-primary" aria-hidden /> Yaklaşan ödemeler</h2>
      <Card className="mt-2 overflow-hidden">
        {veri.bos ? (
          <div className="flex flex-col items-center gap-2 px-5 py-8 text-center" data-testid="yaklasan-bos">
            <span className="grid size-12 place-items-center rounded-full bg-success-soft text-success-text"><CalendarCheck className="size-6" aria-hidden /></span>
            <p className="text-base font-semibold">Kesinleşmiş yaklaşan ödemeniz yok.</p>
            <p className="max-w-xs text-sm text-muted-foreground">Yeni aidat oluştuğunda burada görünür.</p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border" aria-label="Yaklaşan ödemeler">{ilk.map(satir)}</ul>
            {kalan.length > 0 && (
              <details className="border-t border-border">
                <summary className="flex min-h-12 cursor-pointer items-center px-4 font-medium text-primary">Tümünü gör ({veri.toplamSatir})</summary>
                <ul className="divide-y divide-border border-t border-border">{kalan.map((o, i) => satir(o, i + 5))}</ul>
              </details>
            )}
            <div className="flex items-center justify-between gap-3 border-t border-border bg-muted px-4 py-3">
              <span className="text-sm font-medium">Yaklaşan toplam</span>
              <span className="text-lg font-semibold tabular-nums" data-testid="yaklasan-toplam" data-kurus={veri.yaklasanToplamKurus}>{paraBicim(veri.yaklasanToplamKurus)}</span>
            </div>
          </>
        )}
        <p className="px-4 py-3 text-xs text-muted-foreground">{veri.bos ? "" : "Bu tutarlar güncel borcunuza dahil değildir. "}{veri.not}</p>
      </Card>
    </section>
  );
}
