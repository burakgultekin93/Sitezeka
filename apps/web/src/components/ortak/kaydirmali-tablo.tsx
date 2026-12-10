"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Kaydırmalı tablo kabı (UX-1).
 * - Sağda/solda/üstte/altta taşma varsa kenarda gölge ipucu.
 * - `ilkSutunSabit`: ilk sütun yatay kaydırmada yerinde kalır.
 * - Başlık satırı (thead) dikey kaydırmada sabit; dikey kaydırma için `maxYukseklik` verin (örn. "32rem").
 * - Mobilde "← kaydırın →" ipucu ilk kaydırmada kaybolur.
 * İçine <THead>/<TBody> koyun; <table> bu bileşenin içinde.
 */
export function KaydirmaliTablo({
  children,
  etiket,
  ilkSutunSabit = false,
  maxYukseklik,
  className,
  tabloClassName,
  tabloTestId,
}: {
  children: React.ReactNode;
  /** Ekran okuyucu için tablonun adı. */
  etiket: string;
  ilkSutunSabit?: boolean;
  maxYukseklik?: string;
  className?: string;
  tabloClassName?: string;
  tabloTestId?: string;
}) {
  const kap = React.useRef<HTMLDivElement>(null);
  const [kenar, setKenar] = React.useState({ sol: false, sag: false, ust: false, alt: false });
  const [dokundu, setDokundu] = React.useState(false);
  const [satir, setSatir] = React.useState(0);

  const olc = React.useCallback(() => {
    const el = kap.current;
    if (!el) return;
    setSatir(el.querySelectorAll("tbody tr").length);
    const e = 2;
    setKenar({
      sol: el.scrollLeft > e,
      sag: el.scrollLeft + el.clientWidth < el.scrollWidth - e,
      ust: el.scrollTop > e,
      alt: el.scrollTop + el.clientHeight < el.scrollHeight - e,
    });
  }, []);

  React.useEffect(() => {
    olc();
    const el = kap.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(olc);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [olc]);

  const yatayTasma = kenar.sol || kenar.sag;
  return (
    <div className={cn("relative min-w-0 max-w-full rounded-lg", className)} data-testid="kaydirmali-tablo">
      <div
        ref={kap}
        role="region"
        aria-label={`${etiket} (kaydırılabilir tablo)`}
        tabIndex={0}
        onScroll={() => { olc(); if (!dokundu) setDokundu(true); }}
        style={maxYukseklik ? { maxHeight: maxYukseklik } : undefined}
        className={cn(
          "w-full max-w-full overflow-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          "[&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-20 [&_thead_th]:bg-card",
          ilkSutunSabit && "[&_tbody_td:first-child]:sticky [&_tbody_td:first-child]:left-0 [&_tbody_td:first-child]:z-10 [&_tbody_td:first-child]:bg-card [&_thead_th:first-child]:left-0 [&_thead_th:first-child]:z-30",
          ilkSutunSabit && kenar.sol && "[&_tbody_td:first-child]:shadow-[2px_0_4px_-2px_rgba(0,0,0,0.18)] [&_thead_th:first-child]:shadow-[2px_0_4px_-2px_rgba(0,0,0,0.18)]",
        )}
      >
        <table data-testid={tabloTestId} className={cn("w-full border-collapse text-[13px]", tabloClassName)}>{children}</table>
      </div>
      {kenar.sag && <span aria-hidden data-testid="kaydir-golge-sag" className="pointer-events-none absolute inset-y-0 right-0 z-40 w-8 rounded-r-lg bg-gradient-to-l from-foreground/15 to-transparent" />}
      {kenar.sol && !ilkSutunSabit && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-40 w-8 rounded-l-lg bg-gradient-to-r from-foreground/15 to-transparent" />}
      {kenar.alt && <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-8 rounded-b-lg bg-gradient-to-t from-foreground/15 to-transparent" />}
      {kenar.ust && <span aria-hidden className="pointer-events-none absolute inset-x-0 top-10 z-40 h-4 bg-gradient-to-b from-foreground/10 to-transparent" />}
      {(yatayTasma || kenar.alt) && !dokundu && (
        <p aria-hidden data-testid="kaydir-ipucu" className="pointer-events-none absolute bottom-2 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground/80 px-3 py-1 text-xs font-medium text-background sm:hidden">{yatayTasma ? "← kaydırın →" : `${satir} satır · aşağı kaydırın`}</p>
      )}
    </div>
  );
}
