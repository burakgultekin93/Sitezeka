import type { LucideIcon } from "lucide-react";
import { LinkButton } from "@/components/ui/button";

export function BosDurum({
  ikon: Ikon,
  baslik,
  aciklama,
  eylem,
}: {
  ikon: LucideIcon;
  baslik: string;
  aciklama: string;
  eylem?: { href: string; etiket: string };
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary">
        <Ikon className="size-7" aria-hidden />
      </span>
      <h2 className="text-lg font-semibold">{baslik}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{aciklama}</p>
      {eylem && (
        <LinkButton href={eylem.href} variant="outline" className="mt-2">
          {eylem.etiket}
        </LinkButton>
      )}
    </div>
  );
}
