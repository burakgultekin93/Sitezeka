import type { LucideIcon } from "lucide-react";
import { LinkButton } from "@/components/ui/button";

/**
 * Ortak boş durum: simge, başlık, tek cümle açıklama, birincil eylem (bağlantı), isteğe bağlı ikincil bağlantı.
 * "Henüz yok" yazıp bırakmayın; yöneticiye ne yapacağını söyleyin.
 */
export function BosDurum({
  ikon: Ikon,
  baslik,
  aciklama,
  eylem,
  ikincil,
  className,
  kucuk,
}: {
  ikon: LucideIcon;
  baslik: string;
  aciklama: string;
  eylem?: { href: string; etiket: string };
  ikincil?: { href: string; etiket: string };
  className?: string;
  /** Panel/kart içi küçük varyant: kutusuz tek satır, simge solda (tablo yerine). */
  kucuk?: boolean;
}) {
  if (kucuk) {
    return (
      <div data-testid="bos-durum" data-kucuk="true" className={`flex items-center gap-3 rounded-kontrol bg-muted/50 px-3 py-3 ${className ?? ""}`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><Ikon className="size-4" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{baslik}</p>
          {aciklama && <p className="text-xs text-muted-foreground">{aciklama}</p>}
        </div>
        {eylem && <LinkButton href={eylem.href} variant="ghost" size="sm" className="shrink-0">{eylem.etiket}</LinkButton>}
      </div>
    );
  }
  return (
    <div data-testid="bos-durum" className={`flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-12 text-center sm:py-16 ${className ?? ""}`}>
      <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary">
        <Ikon className="size-7" aria-hidden />
      </span>
      <h2 className="text-lg font-semibold">{baslik}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{aciklama}</p>
      {(eylem || ikincil) && (
        <div className="mt-2 flex flex-col items-center gap-2 sm:flex-row">
          {eylem && <LinkButton href={eylem.href} variant="outline">{eylem.etiket}</LinkButton>}
          {ikincil && <a href={ikincil.href} className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary">{ikincil.etiket}</a>}
        </div>
      )}
    </div>
  );
}
