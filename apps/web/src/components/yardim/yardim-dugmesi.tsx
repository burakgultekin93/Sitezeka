"use client";
import * as React from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { yardimBul } from "@/lib/yardim";

/** Sayfa başlığının yanındaki "?" düğmesi: sağdan açılan yardım paneli. İçerik: lib/yardim.ts */
export function YardimDugmesi({ yol }: { yol?: string }) {
  const pathname = usePathname();
  const icerik = yardimBul(yol ?? pathname);
  const [acik, setAcik] = React.useState(false);
  const dlg = React.useRef<HTMLDialogElement>(null);
  const baslikId = React.useId();
  React.useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (acik && !d.open) d.showModal();
    if (!acik && d.open) d.close();
  }, [acik]);
  if (!icerik) return null;
  return (
    <>
      <button type="button" onClick={() => setAcik(true)} aria-label="Bu sayfa için yardım" aria-haspopup="dialog" title="Bu sayfa için yardım" data-testid="yardim-ac"
        className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-card text-base font-semibold text-primary hover:bg-primary-soft print:hidden">
        ?
      </button>
      <dialog ref={dlg} onClose={() => setAcik(false)} aria-labelledby={baslikId} data-testid="yardim-paneli"
        onClick={(e) => { if (e.target === dlg.current) setAcik(false); }}
        className="m-0 ml-auto h-full max-h-none w-[min(92vw,26rem)] border-l border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-black/40">
        {acik && (
          <div className="flex h-full flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-border p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Yardım</p>
                <h2 id={baslikId} className="mt-1 text-lg font-semibold">{icerik.baslik}</h2>
              </div>
              <button type="button" onClick={() => setAcik(false)} aria-label="Yardımı kapat" autoFocus className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-muted">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto p-5 text-sm leading-relaxed">
              <section>
                <h3 className="text-sm font-semibold">Bu sayfa ne işe yarar?</h3>
                <p className="mt-1.5 text-muted-foreground">{icerik.neIseYarar}</p>
              </section>
              <section>
                <h3 className="text-sm font-semibold">3 adımda nasıl?</h3>
                <ol className="mt-2 space-y-3">
                  {icerik.adimlar.map((a, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-primary" aria-hidden>{i + 1}</span>
                      <span className="pt-0.5">{a}</span>
                    </li>
                  ))}
                </ol>
              </section>
              {icerik.video && (
                <section data-testid="yardim-video">
                  <h3 className="text-sm font-semibold">Videoyla izleyin</h3>
                  <video controls preload="none" src={icerik.video.kaynak} aria-label={icerik.video.baslik} className="mt-2 w-full rounded-lg border border-border" />
                </section>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
