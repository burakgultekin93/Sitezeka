"use client";
import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { MoreHorizontal } from "lucide-react";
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
export function KisayolCubugu({ ogeler, diger = [], boyut = "genis", etiket = "Hızlı işlemler", className, testid = "kisayol-cubugu" }: {
  ogeler: Kisayol[]; /** KART-2: "⋯ Diğer" menüsünde yazılı satırlar olarak durur (kartlarda en çok 3 simge + ⋯). */ diger?: Kisayol[]; boyut?: "genis" | "satir"; etiket?: string; className?: string; testid?: string;
}) {
  if (ogeler.length === 0 && diger.length === 0) return null;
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
      {diger.length > 0 && <DigerMenusu ogeler={diger} dugme={dugme} />}
    </div>
  );
}

/** "⋯ Diğer": açılır küçük menü. Esc yalnız menüyü kapatır (panel açık kalır); dışarı tıklayınca kapanır. */
function DigerMenusu({ ogeler, dugme }: { ogeler: Kisayol[]; dugme: string }) {
  const [acik, setAcik] = React.useState(false);
  const kap = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!acik) return;
    const tus = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setAcik(false); } };
    const tik = (e: MouseEvent) => { if (kap.current && !kap.current.contains(e.target as Node)) setAcik(false); };
    document.addEventListener("keydown", tus, true);
    document.addEventListener("mousedown", tik);
    return () => { document.removeEventListener("keydown", tus, true); document.removeEventListener("mousedown", tik); };
  }, [acik]);
  const oge = "flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-foreground hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:text-muted-foreground";
  return (
    <div ref={kap} className="relative">
      <button type="button" onClick={() => setAcik((a) => !a)} aria-haspopup="menu" aria-expanded={acik} title="Diğer işlemler" aria-label="Diğer işlemler" data-testid="kisayol-diger" className={cn(dugme, acik && "bg-primary-soft text-primary")}><MoreHorizontal aria-hidden /></button>
      {acik && (
        <div role="menu" aria-label="Diğer işlemler" data-testid="kisayol-diger-menu" className="absolute left-0 top-full z-20 mt-1 w-64 max-w-[calc(100vw-3rem)] rounded-[var(--radius-card)] border border-border bg-card p-1 shadow-katman">
          {ogeler.map((o) => {
            const Ikon = o.ikon;
            const ad = o.ariaEtiket ?? (o.nesne ? `${o.nesne}: ${o.etiket}` : o.etiket);
            return o.href ? (
              <a key={o.id} role="menuitem" href={o.href} {...(o.yeniSekme ? { target: "_blank", rel: "noopener noreferrer" } : {})} aria-label={ad} data-testid={o.testid ?? `kisayol-${o.id}`} onClick={() => setAcik(false)} className={oge}><Ikon aria-hidden />{o.etiket}</a>
            ) : (
              <button key={o.id} role="menuitem" type="button" aria-label={ad} data-testid={o.testid ?? `kisayol-${o.id}`} onClick={() => { setAcik(false); o.onClick?.(); }} className={oge}><Ikon aria-hidden />{o.etiket}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}
