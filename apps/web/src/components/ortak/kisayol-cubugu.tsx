"use client";
import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Kısayol çubuğundaki tek simge. `onClick` ya da `href` verilir; izni olmayan öğe hiç eklenmez (üretici filtreler). */
export interface Kisayol {
  id: string;
  /** Üstüne gelince çıkan ve ekran okuyucunun okuduğu Türkçe ad ("Tahsilat gir"). */
  etiket: string;
  ikon: LucideIcon;
  onClick?: () => void;
  href?: string;
  yeniSekme?: boolean;
  /** Ana eylem: açık renk dolgu. Çubukta en çok bir tane. */
  vurgu?: boolean;
  testid?: string;
  /** Ekran okuyucu için nesne: "B-7: Tahsilat gir". Boşsa yalnız etiket. */
  nesne?: string;
  /** Erişilebilir adı tümüyle değiştirmek için (ör. eski testlerin aradığı "B-12 bakiyesini aç"). */
  ariaEtiket?: string;
}

/**
 * KS-1 ortak simge kısayol çubuğu: kişi kartı, daire kartı, daire/cari/bakiye listesi satırı.
 * `genis`: kart başlığı altında (44 px dokunma hedefi, mobilde de sığar). `satir`: tablo satırında (40 px, yalnız md ve üstü;
 * mobilde satırın kartı açılır ve kısayollar kartta durur).
 */
export function KisayolCubugu({ ogeler, boyut = "genis", etiket = "Hızlı işlemler", className, testid = "kisayol-cubugu" }: {
  ogeler: Kisayol[]; boyut?: "genis" | "satir"; etiket?: string; className?: string; testid?: string;
}) {
  if (ogeler.length === 0) return null;
  const satir = boyut === "satir";
  const dugme = cn(
    "relative inline-flex shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors",
    "hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100",
    satir ? "size-10 [&_svg]:size-[18px]" : "size-11 [&_svg]:size-5",
  );
  return (
    <div role="toolbar" aria-label={etiket} data-testid={testid} data-boyut={boyut}
      className={cn(satir ? "hidden items-center gap-0.5 md:inline-flex" : "flex max-w-full flex-wrap items-center gap-1 rounded-[var(--radius-card)] border border-border bg-card p-1 w-fit", className)}>
      {ogeler.map((o) => {
        const Ikon = o.ikon;
        const ad = o.ariaEtiket ?? (o.nesne ? `${o.nesne}: ${o.etiket}` : o.etiket);
        const sinif = cn(dugme, o.vurgu && "bg-primary-soft text-primary");
        return o.href ? (
          <a key={o.id} href={o.href} {...(o.yeniSekme ? { target: "_blank", rel: "noopener noreferrer" } : {})} title={o.etiket} aria-label={ad} data-testid={o.testid ?? `kisayol-${o.id}`} className={sinif}><Ikon aria-hidden /></a>
        ) : (
          <button key={o.id} type="button" onClick={o.onClick} title={o.etiket} aria-label={ad} data-testid={o.testid ?? `kisayol-${o.id}`} className={sinif}><Ikon aria-hidden /></button>
        );
      })}
    </div>
  );
}
