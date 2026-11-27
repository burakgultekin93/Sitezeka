"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Home } from "lucide-react";
import { cn } from "@/lib/utils";
import { MENU } from "./menu";

function Gezinti({ onGit }: { onGit?: () => void }) {
  const yol = usePathname();
  return (
    <nav aria-label="Ana menü" className="flex flex-col gap-1 p-3">
      {MENU.map(({ href, ad, ikon: Ikon }) => {
        const aktif = yol === href || yol.startsWith(href + "/");
        const ai = href === "/asistan";
        return (
          <Link
            key={href}
            href={href}
            onClick={onGit}
            aria-current={aktif ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
              aktif ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
            )}
          >
            <Ikon className={cn("size-[18px]", !aktif && ai && "text-accent")} aria-hidden />
            {ad}
          </Link>
        );
      })}
    </nav>
  );
}

function Logo() {
  return (
    <Link href="/panel" className="flex h-16 items-center gap-2.5 px-5 text-base font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Home className="size-4" aria-hidden />
      </span>
      SiteZeka
    </Link>
  );
}

export function UygulamaKabugu({ siteAdi, children }: { siteAdi: string; children: React.ReactNode }) {
  const [acik, setAcik] = React.useState(false);
  return (
    <div className="min-h-screen lg:flex">
      {/* Arka plan sayfa sonuna kadar uzar; menü içeriği ekranda sabit kalır. */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block">
        <div className="sticky top-0 max-h-screen overflow-y-auto">
          <Logo />
          <Gezinti />
        </div>
      </aside>

      {acik && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menü">
          <button aria-label="Menüyü kapat" className="absolute inset-0 bg-black/40" onClick={() => setAcik(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85%] bg-card shadow-xl">
            <div className="flex items-center justify-between pr-2">
              <Logo />
              <button aria-label="Menüyü kapat" className="grid size-11 place-items-center rounded-lg hover:bg-muted" onClick={() => setAcik(false)}>
                <X className="size-5" />
              </button>
            </div>
            <Gezinti onGit={() => setAcik(false)} />
          </div>
        </div>
      )}

      <div className="lg:min-w-0 lg:flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-card/90 px-4 backdrop-blur sm:px-6">
          <button
            aria-label="Menüyü aç"
            aria-expanded={acik}
            className="grid size-11 place-items-center rounded-lg hover:bg-muted lg:hidden"
            onClick={() => setAcik(true)}
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1 truncate text-sm font-semibold sm:text-base">{siteAdi}</div>
          <span
            className="inline-flex items-center rounded-full border border-warning/40 bg-warning-soft px-3 py-1 text-xs font-semibold text-warning-text"
            title="Bu ekrandaki tüm veriler uydurmadır"
          >
            DEMO · sahte veri
          </span>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
