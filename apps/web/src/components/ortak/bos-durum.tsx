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
}: {
  ikon: LucideIcon;
  baslik: string;
  aciklama: string;
  eylem?: { href: string; etiket: string };
  ikincil?: { href: string; etiket: string };
  className?: string;
}) {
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
