"use client";
// PL-G: platform paneli kabuğu (yönetici uygulamasının menüsünden bağımsız). Sol sabit menü (masaüstü), üstte arama; mobilde yatay menü.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Building2, CreditCard, LayoutDashboard, LogOut, Search, ShieldCheck, Tag, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

const MENU = [
  { yol: "/platform", ad: "Özet", ikon: LayoutDashboard, tam: true },
  { yol: "/platform/siteler", ad: "Siteler", ikon: Building2 },
  { yol: "/platform/kullanicilar", ad: "Kullanıcılar", ikon: Users },
  { yol: "/platform/odemeler", ad: "Ödemeler", ikon: CreditCard },
  { yol: "/platform/fiyatlar", ad: "Fiyatlar", ikon: Tag },
] as const;

export function PlatformKabugu({ kullaniciAd, bekleyenOdeme, children }: { kullaniciAd: string; bekleyenOdeme: number; children: ReactNode }) {
  const yol = usePathname();
  const aktif = (m: (typeof MENU)[number]) => ("tam" in m && m.tam ? yol === m.yol : yol === m.yol || yol.startsWith(`${m.yol}/`));
  return (
    <div className="min-h-dvh lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-[var(--color-sidebar)] text-[var(--color-sidebar-foreground)] lg:flex" aria-label="Platform menüsü">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-white/15"><ShieldCheck className="size-5" aria-hidden /></span>
          <div className="leading-tight"><p className="text-sm font-semibold">Doku Yönetim</p><p className="text-xs text-[var(--color-sidebar-muted)]">Kontrol merkezi</p></div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3 py-2">
          {MENU.map((m) => {
            const a = aktif(m);
            return (
              <Link key={m.yol} prefetch={false} href={m.yol} aria-current={a ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${a ? "bg-[var(--color-sidebar-active)] text-[var(--color-sidebar-active-foreground)]" : "text-[var(--color-sidebar-muted)] hover:bg-[var(--color-sidebar-hover)] hover:text-white"}`}>
                <m.ikon className="size-[18px]" aria-hidden />
                <span className="flex-1">{m.ad}</span>
                {m.yol === "/platform/odemeler" && bekleyenOdeme > 0 && <span className="rounded-full bg-warning px-2 py-0.5 text-xs font-semibold text-white" aria-label={`${bekleyenOdeme} bekleyen`}>{bekleyenOdeme}</span>}
              </Link>
            );
          })}
        </nav>
        <p className="px-5 py-4 text-xs text-[var(--color-sidebar-muted)]">Yalnız platform sahibi görür.</p>
      </aside>

      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-2.5 lg:px-8">
          <span className="flex items-center gap-2 text-sm font-semibold lg:hidden"><ShieldCheck className="size-5 text-primary" aria-hidden />Platform</span>
          <form action="/platform/ara" method="get" role="search" className="relative ml-auto flex-1 sm:max-w-md lg:ml-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input name="ara" type="search" aria-label="Site veya kullanıcı ara" placeholder="Site, kullanıcı, telefon veya e-posta ara" data-testid="platform-arama"
              className="h-11 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-primary" />
          </form>
          <form action="/api/platform/cikis" method="post" className="ml-auto flex items-center gap-3 lg:ml-auto">
            <span className="hidden text-sm text-muted-foreground sm:inline" data-testid="platform-kullanici">{kullaniciAd}</span>
            <Button type="submit" variant="outline" size="sm" data-testid="platform-cikis"><LogOut className="size-4" aria-hidden /><span className="sr-only sm:not-sr-only">Çıkış</span></Button>
          </form>
        </div>
        <nav aria-label="Platform menüsü (mobil)" className="flex gap-1 overflow-x-auto border-t border-border px-3 py-1.5 lg:hidden">
          {MENU.map((m) => (
            <Link key={m.yol} prefetch={false} href={m.yol} aria-current={aktif(m) ? "page" : undefined}
              className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium ${aktif(m) ? "bg-primary-soft text-primary" : "text-muted-foreground hover:bg-muted"}`}>
              <m.ikon className="size-4" aria-hidden />{m.ad}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 lg:px-8">{children}</main>
    </div>
  );
}
