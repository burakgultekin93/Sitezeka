"use client";
import * as React from "react";
import { X } from "lucide-react";

/** Geniş pencere: üst (başlık + özet) ve alt (düğmeler) sabit, orta kaydırılır. 640px altında tam ekran. Esc ile kapanır. */
export function BuyukPencere({ acik, kapat, baslik, ust, alt, children, testid }: {
  acik: boolean; kapat: () => void; baslik: string; ust?: React.ReactNode; alt: React.ReactNode; children: React.ReactNode; testid?: string;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const id = React.useId();
  React.useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (acik && !d.open) d.showModal();
    if (!acik && d.open) d.close();
  }, [acik]);
  return (
    <dialog ref={ref} onClose={kapat} aria-labelledby={id} data-testid={testid}
      className="m-auto w-[min(96vw,64rem)] max-w-none rounded-[var(--radius-card)] border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-black/40 max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:rounded-none max-sm:border-0">
      {acik && (
        <div className="flex max-h-[90dvh] flex-col max-sm:h-dvh max-sm:max-h-none">
          <div className="grid gap-3 border-b border-border p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 id={id} className="text-lg font-semibold">{baslik}</h2>
              <button type="button" onClick={kapat} aria-label="Pencereyi kapat" className="-m-2 inline-flex size-11 items-center justify-center rounded-lg hover:bg-muted"><X className="size-5" aria-hidden /></button>
            </div>
            {ust}
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-5" data-testid="pencere-orta">{children}</div>
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-card p-4 sm:px-5" data-testid="pencere-alt">{alt}</div>
        </div>
      )}
    </dialog>
  );
}
