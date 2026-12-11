"use client";
import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Sağdan açılan geniş panel (masaüstü ~720px, mobilde tam ekran). Yerel <dialog>: Esc ile kapanır, odağı hapseder.
 * İçerik yalnız açıkken çizilir (gereksiz veri çekilmez).
 */
export function YanPanel({ acik, kapat, baslik, altBaslik, children, testid, genislik = "720px" }: {
  acik: boolean; kapat: () => void; baslik: React.ReactNode; altBaslik?: React.ReactNode; children: React.ReactNode; testid?: string; genislik?: string;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const id = React.useId();
  React.useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (acik && !d.open) { d.showModal(); (d.querySelector("h2") as HTMLElement | null)?.focus(); }
    if (!acik && d.open) d.close();
  }, [acik]);
  return (
    <dialog
      ref={ref} onClose={kapat} aria-labelledby={id} data-testid={testid}
      onClick={(e) => { if (e.target === ref.current) kapat(); }}
      style={{ ["--yan-panel-genislik" as string]: genislik }}
      className={cn("yan-panel m-0 ml-auto h-dvh max-h-none w-full max-w-none border-l border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/40 sm:w-[min(100vw,var(--yan-panel-genislik))]", "print:hidden")}
    >
      {acik && (
        <div className="flex h-full flex-col">
          <header className="flex items-start justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <h2 id={id} tabIndex={-1} className="truncate text-lg font-semibold tracking-tight outline-none">{baslik}</h2>
              {altBaslik && <p className="mt-0.5 truncate text-sm text-muted-foreground">{altBaslik}</p>}
            </div>
            <button type="button" onClick={kapat} aria-label="Paneli kapat" data-testid="panel-kapat" className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><X className="size-5" aria-hidden /></button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
