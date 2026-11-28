"use client";
import * as React from "react";

/** Klavye ile kapanan (Esc), odağı hapseden onay penceresi (yerel <dialog>). */
export function Pencere({ acik, kapat, baslik, children, testid }: { acik: boolean; kapat: () => void; baslik: string; children: React.ReactNode; testid?: string }) {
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
      className="m-auto w-[min(92vw,32rem)] rounded-[var(--radius-card)] border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-black/40">
      {acik && (
        <div className="p-6">
          <h2 id={id} className="text-lg font-semibold">{baslik}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
