import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { platformOturum } from "@/lib/platform/oturum";

export const dynamic = "force-dynamic";

// Savunma katmanı: middleware zaten oturumsuzu 404'ler; burada DB'de aktif PlatformYonetici de doğrulanır.
export default async function PanelDuzeni({ children }: { children: ReactNode }) {
  const o = await platformOturum();
  if (!o) notFound();
  const bag = "rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted whitespace-nowrap";
  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <span className="font-semibold">Platform</span>
          <nav aria-label="Platform menüsü" className="flex flex-1 gap-1 overflow-x-auto">
            <Link prefetch={false} href="/platform" className={bag}>Özet</Link>
            <Link prefetch={false} href="/platform/siteler" className={bag}>Siteler</Link>
            <Link prefetch={false} href="/platform/odemeler" className={bag}>Ödeme bildirimleri</Link>
            <Link prefetch={false} href="/platform/fiyatlar" className={bag}>Fiyatlar</Link>
          </nav>
          <form action="/api/platform/cikis" method="post" className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline" data-testid="platform-kullanici">{o.ad}</span>
            <Button type="submit" variant="outline" size="sm" data-testid="platform-cikis">Çıkış</Button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </>
  );
}
