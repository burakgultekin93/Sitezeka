"use client";
import { useBirim } from "@/components/birim-baglam";
import { CheckCircle2 } from "lucide-react";
import { paraBicim } from "@/lib/format";
import { ANAHTAR_ADI, type Anahtar, type OnizlemeSeti } from "@/lib/veri/fatura-tipler";
import { cn } from "@/lib/utils";

/** Dağıtım önizlemesi: anahtar seçimi, özet ve daire tablosu. Hesap sunucudadır; burada yalnızca gösterilir. */
export function DagitimTablosu({ set, anahtar, onAnahtar, fatura }: { set: OnizlemeSeti; anahtar: Anahtar; onAnahtar: (a: Anahtar) => void; fatura: number | null }) {
  const b = useBirim();
  if (!set) {
    return <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">Dağıtım önizlemesi için geçerli bir tutar girin.</p>;
  }
  const o = set[anahtar] ?? set.ESIT;
  return (
    <div data-testid="dagitim">
      <div role="radiogroup" aria-label="Dağıtım anahtarı" className="mb-4 grid grid-cols-2 gap-2 sm:max-w-md">
        {(Object.keys(ANAHTAR_ADI) as Anahtar[]).map((a) => (
          <button key={a} type="button" role="radio" aria-checked={anahtar === a} aria-disabled={!set[a]} disabled={!set[a]} onClick={() => onAnahtar(a)}
            className={cn("h-11 rounded-lg border px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
              anahtar === a ? "border-primary bg-primary-soft text-primary" : "border-border bg-card hover:bg-muted")}>
            {ANAHTAR_ADI[a]}
            <span className="block text-xs font-normal text-muted-foreground">{a === "ESIT" ? `Her ${b.kucukTekil} aynı` : "Arsa payına göre"}</span>
          </button>
        ))}
      </div>
      {set.arsaPayiNeden && <p data-testid="arsa-yok" className="-mt-2 mb-4 text-sm text-muted-foreground">{set.arsaPayiNeden}</p>}

      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-lg bg-muted p-4 text-sm sm:grid-cols-4">
        <div><dt className="text-muted-foreground">Dağıtılan toplam</dt><dd data-testid="dagitim-toplam" className="text-lg font-semibold tabular-nums">{paraBicim(o.toplamKurus)}</dd></div>
        <div><dt className="text-muted-foreground">En düşük</dt><dd className="font-medium tabular-nums">{paraBicim(o.ozet.minKurus)}</dd></div>
        <div><dt className="text-muted-foreground">En yüksek</dt><dd className="font-medium tabular-nums">{paraBicim(o.ozet.maxKurus)}</dd></div>
        <div><dt className="text-muted-foreground">Ortalama</dt><dd className="font-medium tabular-nums">{paraBicim(o.ozet.ortalamaKurus)}</dd></div>
      </dl>
      {fatura === o.toplamKurus && (
        <p className="mb-3 flex items-center gap-1.5 text-sm font-medium text-success-text">
          <CheckCircle2 className="size-4" aria-hidden /> Toplam fatura tutarına kuruşu kuruşuna eşit ({o.ozet.dahilSayisi} {b.kucukTekil}).
        </p>
      )}

      <div className="max-h-96 overflow-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <caption className="sr-only">{b.tekil} başı dağıtım</caption>
          <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
            <tr><th scope="col" className="px-3 py-2 font-medium">{b.tekil}</th><th scope="col" className="px-3 py-2 text-right font-medium">Pay</th><th scope="col" className="px-3 py-2 text-right font-medium">Tutar</th></tr>
          </thead>
          <tbody>
            {o.satirlar.map((s) => (
              <tr key={s.id} className="border-t border-border">
                <th scope="row" className="px-3 py-2 text-left font-medium">{s.kod}</th>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">%{s.yuzde}</td>
                <td className="px-3 py-2 text-right font-medium tabular-nums">{paraBicim(s.payKurus)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
