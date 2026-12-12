"use client";
import * as React from "react";
import { Keyboard, X } from "lucide-react";

/**
 * KART-2: kişi/daire kartı klavye kısayolları. Kart açıkken T (tahsilat formu), K (karşı kart), Y (yazdır), ? (liste), ← (kişiden daireye dön).
 * Yazı alanında (input, textarea, select, düzenlenebilir), sekme düğmesinde (ok tuşları sekme gezer), Ctrl/Alt/Cmd ile ve üstte başka pencere açıkken çalışmaz.
 * Her kısayol yalnız bir ekranı açar ya da bağlantıyı yeni sekmede açar; hiçbir kayıt kendiliğinden yapılmaz.
 */
export interface KartTuslari { t?: () => void; k?: () => void; y?: () => void; sol?: () => void }

const YAZI_ALANI = "input, textarea, select, [contenteditable=''], [contenteditable='true']";

export function useKartKlavye(aktif: boolean, tuslar: KartTuslari, yardimDegistir: () => void) {
  const ref = React.useRef({ tuslar, yardimDegistir });
  ref.current = { tuslar, yardimDegistir };
  React.useEffect(() => {
    if (!aktif) return;
    const isle = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const h = e.target instanceof HTMLElement ? e.target : null;
      if (h?.closest(YAZI_ALANI)) return;
      if (document.querySelector('dialog.katman-onay[open], dialog[data-katman="pencere"][open]')) return;
      const { tuslar: t, yardimDegistir: y } = ref.current;
      const tus = e.key.length === 1 ? e.key.toLocaleLowerCase("tr-TR") : e.key;
      let f: (() => void) | undefined;
      if (tus === "t") f = t.t;
      else if (tus === "k") f = t.k;
      else if (tus === "y") f = t.y;
      else if (tus === "?") f = y;
      else if (e.key === "ArrowLeft" && !h?.closest('[role="tab"]')) f = t.sol;
      if (!f) return;
      e.preventDefault();
      f();
    };
    document.addEventListener("keydown", isle);
    return () => document.removeEventListener("keydown", isle);
  }, [aktif]);
}

/** "?" ile açılan küçük kısayol listesi (panelin içinde; üst üste pencere açılmaz). */
export function KisayolYardimi({ acik, kapat, satirlar }: { acik: boolean; kapat: () => void; satirlar: { tus: string; ad: string }[] }) {
  if (!acik) return null;
  return (
    <section role="region" aria-label="Klavye kısayolları" data-testid="kisayol-yardim" className="rounded-[var(--radius-card)] border border-border bg-muted/50 p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><Keyboard className="size-4" aria-hidden /> Klavye kısayolları</h3>
        <button type="button" onClick={kapat} aria-label="Kısayol listesini kapat" className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"><X className="size-4" aria-hidden /></button>
      </div>
      <ul className="grid gap-1 text-sm sm:grid-cols-2">
        {satirlar.map((s) => <li key={s.tus} className="flex items-center gap-2"><kbd className="inline-flex min-w-7 justify-center rounded border border-border bg-card px-1.5 py-0.5 text-xs font-semibold">{s.tus}</kbd><span>{s.ad}</span></li>)}
        <li className="flex items-center gap-2"><kbd className="inline-flex min-w-7 justify-center rounded border border-border bg-card px-1.5 py-0.5 text-xs font-semibold">Esc</kbd><span>Kartı kapat</span></li>
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">Kısayollar yalnızca ilgili ekranı açar; hiçbir kayıt kendiliğinden yapılmaz. Yazı alanındayken çalışmaz.</p>
    </section>
  );
}

/** Tahsilat formu açıldıktan sonra odağı tutar alanına koyar (form geç çizilebilir; kısa süre yeniden dener). */
export function tutarAlaninaOdaklan() {
  let deneme = 0;
  const dene = () => {
    const el = document.querySelector<HTMLInputElement>('dialog[open] [data-testid="td-tutar"]');
    if (el) { el.focus(); return; }
    if (++deneme < 20) setTimeout(dene, 50);
  };
  setTimeout(dene, 0);
}
