"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, Home, ChevronDown, Check, PlusCircle, LogOut, LogIn, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { menuRoleGore, type MenuRol } from "./menu";
import { cikisAction } from "@/lib/oturum-actions";
import type { KullaniciGostergesi } from "@/lib/oturum";
import { siteSec } from "@/lib/veri/kurulum-actions";
import type { SiteKisa } from "@/lib/veri/site-secim";

function Gezinti({ rol, onGit }: { rol: MenuRol; onGit?: () => void }) {
  const yol = usePathname();
  const MENU = menuRoleGore(rol);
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

function KullaniciMenusu({ k }: { k: KullaniciGostergesi }) {
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const cik = () => basla(async () => { await cikisAction(); router.push("/giris"); router.refresh(); });
  return (
    <div className="flex items-center gap-1" data-testid="kullanici-gostergesi">
      <div className="hidden items-center gap-2 sm:flex">
        <span className="grid size-9 place-items-center rounded-full bg-primary-soft text-primary" aria-hidden><UserRound className="size-4" /></span>
        <div className="leading-tight">
          <p className="text-sm font-medium" data-testid="kullanici-ad">{k.giris ? k.ad : "Demo yönetici"}</p>
          <p className="text-xs text-muted-foreground" data-testid="kullanici-rol">{k.rolAdi}</p>
        </div>
      </div>
      {k.giris ? (
        <button type="button" onClick={cik} disabled={bekliyor} aria-label="Çıkış yap" data-testid="cikis" className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50">
          <LogOut className="size-[18px]" aria-hidden />
        </button>
      ) : (
        <Link href="/giris" aria-label="Giriş yap" title="Giriş yap" className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
          <LogIn className="size-[18px]" aria-hidden />
        </Link>
      )}
    </div>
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

function SiteSecici({ siteler, aktif }: { siteler: SiteKisa[]; aktif: SiteKisa }) {
  const router = useRouter();
  const [acik, setAcik] = React.useState(false);
  const [bekliyor, basla] = React.useTransition();
  const kutu = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!acik) return;
    const kapat = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !kutu.current?.contains(e.target as Node)) setAcik(false); };
    document.addEventListener("mousedown", kapat);
    document.addEventListener("keydown", kapat);
    return () => { document.removeEventListener("mousedown", kapat); document.removeEventListener("keydown", kapat); };
  }, [acik]);
  const sec = (s: SiteKisa) => basla(async () => {
    await siteSec(s.demo ? null : s.id);
    setAcik(false);
    router.push(s.demo ? "/panel" : "/baslarken");
    router.refresh();
  });
  return (
    <div ref={kutu} className="relative min-w-0">
      <button type="button" aria-haspopup="listbox" aria-expanded={acik} onClick={() => setAcik((a) => !a)} data-testid="site-secici" className="flex h-11 max-w-full items-center gap-2 rounded-lg px-2 text-sm font-semibold hover:bg-muted sm:text-base">
        <span className="truncate">{aktif.ad}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>
      {acik && (
        <div className="absolute left-0 top-12 z-30 w-72 max-w-[85vw] rounded-[var(--radius-card)] border border-border bg-card p-1.5 shadow-xl">
          <p className="px-3 py-1.5 text-xs font-medium text-muted-foreground">Siteler</p>
          <ul role="listbox" aria-label="Siteler">
            {siteler.map((s) => (
              <li key={s.id || "demo"} role="option" aria-selected={s.id === aktif.id}>
                <button type="button" disabled={bekliyor} onClick={() => sec(s)} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-muted">
                  <span className="min-w-0 flex-1 truncate">{s.ad}{s.demo && <span className="ml-1.5 text-xs text-muted-foreground">(demo)</span>}</span>
                  {s.id === aktif.id && <Check className="size-4 text-primary" aria-label="Seçili" />}
                </button>
              </li>
            ))}
          </ul>
          <Link href="/kurulum" onClick={() => setAcik(false)} className="mt-1 flex min-h-11 items-center gap-2 rounded-lg border-t border-border px-3 text-sm font-medium text-primary hover:bg-muted">
            <PlusCircle className="size-4" aria-hidden /> Yeni site kur
          </Link>
        </div>
      )}
    </div>
  );
}

/** Demo notu: yeni site seçiliyken diğer ekranlar henüz demo siteyi gösterir (çoklu site: V2-09). */
function SecimUyarisi({ aktif }: { aktif: SiteKisa }) {
  const yol = usePathname();
  if (aktif.demo || yol.startsWith("/baslarken") || yol.startsWith("/kurulum")) return null;
  return (
    <div role="status" data-testid="site-uyari" className="mb-5 print:hidden flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text">
      <span><strong>{aktif.ad}</strong> seçili, ama bu ekran şimdilik demo siteyi gösteriyor. Yeni sitenizin ekranları bir sonraki sürümde.</span>
      <Link href="/baslarken" className="font-semibold underline">Başlarken sayfasına git</Link>
    </div>
  );
}

export function UygulamaKabugu({ siteler, aktif, kullanici, children }: { siteler: SiteKisa[]; aktif: SiteKisa; kullanici: KullaniciGostergesi; children: React.ReactNode }) {
  const [acik, setAcik] = React.useState(false);
  const rol: MenuRol = kullanici.rol;
  return (
    <div className="min-h-screen lg:flex">
      {/* Arka plan sayfa sonuna kadar uzar; menü içeriği ekranda sabit kalır. */}
      <aside className="hidden print:!hidden w-64 shrink-0 border-r border-border bg-card lg:block">
        <div className="sticky top-0 max-h-screen overflow-y-auto">
          <Logo />
          <Gezinti rol={rol} />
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
            <Gezinti rol={rol} onGit={() => setAcik(false)} />
          </div>
        </div>
      )}

      <div className="lg:min-w-0 lg:flex-1">
        <header className="sticky top-0 z-20 flex print:!hidden h-16 items-center gap-3 border-b border-border bg-card/90 px-4 backdrop-blur sm:px-6">
          <button
            aria-label="Menüyü aç"
            aria-expanded={acik}
            className="grid size-11 place-items-center rounded-lg hover:bg-muted lg:hidden"
            onClick={() => setAcik(true)}
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1"><SiteSecici siteler={siteler} aktif={aktif} /></div>
          <span
            className="inline-flex items-center rounded-full border border-warning/40 bg-warning-soft px-3 py-1 text-xs font-semibold text-warning-text"
            title="Bu ekrandaki tüm veriler uydurmadır"
          >
            DEMO · sahte veri
          </span>
          <KullaniciMenusu k={kullanici} />
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
          <SecimUyarisi aktif={aktif} />
          {children}
        </main>
      </div>
    </div>
  );
}
