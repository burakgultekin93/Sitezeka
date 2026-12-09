"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, ChevronDown, Check, PlusCircle, LogOut, LogIn, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { menuRoleGore, ustCubukRoleGore, type MenuRol, type RozetAnahtar } from "./menu";
import { TemaSecici } from "./tema";
import { cikisAction } from "@/lib/oturum-actions";
import type { KullaniciGostergesi } from "@/lib/oturum";
import { KomutCubugu } from "./komut-cubugu";
import { DestekSeridi } from "@/components/platform/destek-seridi";
import { siteSec } from "@/lib/veri/kurulum-actions";
import { YetkiSaglayici } from "@/components/duzeltme/yetki-baglami";
import { GizlilikKapisi } from "@/components/duzeltme/gizlilik-kapisi";
import type { SiteKisa } from "@/lib/veri/site-secim";

function Gezinti({ rol, izinler, rozetler, onGit }: { rol: MenuRol; izinler: readonly string[]; rozetler: Partial<Record<RozetAnahtar, number>>; onGit?: () => void }) {
  const yol = usePathname();
  const gruplar = menuRoleGore(rol, izinler);
  // En uzun eşleşen madde etkin sayılır (/tahsilat/bildirimler açıkken /tahsilat vurgulanmaz).
  const tumHref = gruplar.flatMap((g) => g.maddeler.map((m) => m.href.split("?")[0]!));
  const eslesen = tumHref.filter((h) => yol === h || yol.startsWith(h + "/")).sort((a, b) => b.length - a.length)[0];
  const aktifMi = (href: string) => href.split("?")[0] === eslesen;
  const aktifGrupId = gruplar.find((g) => g.maddeler.some((m) => aktifMi(m.href)))?.id ?? null;
  // Akordeon: aynı anda tek başlık açık; sayfa değişince bulunulan sayfanın başlığı açılır.
  const [acikGrup, setAcikGrup] = React.useState<string | null>(aktifGrupId);
  React.useEffect(() => { setAcikGrup(aktifGrupId); }, [aktifGrupId]);
  return (
    <nav aria-label="Ana menü" className="flex flex-col gap-1 p-3">
      {gruplar.map((g) => {
        const sayi = g.rozet ? rozetler[g.rozet.anahtar] ?? 0 : 0;
        const tek = g.maddeler.length === 1 ? g.maddeler[0]! : null;
        const Ikon = g.ikon;
        const aktifGrup = g.id === aktifGrupId;
        const acik = acikGrup === g.id;
        const rozet = g.rozet && sayi > 0 ? (
          <Link
            href={g.rozet.href}
            onClick={onGit}
            title={g.rozet.metin(sayi)}
            aria-label={g.rozet.metin(sayi)}
            data-testid={`rozet-${g.rozet.anahtar}`}
            className="absolute right-8 top-1/2 inline-flex min-w-6 -translate-y-1/2 items-center justify-center rounded-full bg-amber-300 px-2 py-0.5 text-xs font-bold text-amber-950 hover:bg-amber-200"
          >
            {sayi}
          </Link>
        ) : null;
        const satir = cn(
          "flex h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm font-medium transition-colors",
          aktifGrup ? "text-sidebar-foreground" : "text-sidebar-muted hover:text-sidebar-foreground",
          "hover:bg-sidebar-hover",
        );
        const kutu = <span className={cn("grid size-7 shrink-0 place-items-center rounded-md text-white shadow-sm", g.renk)} aria-hidden><Ikon className="size-4" /></span>;
        if (tek) {
          return (
            <div key={g.id} data-testid={`menu-grup-${g.id}`} className="relative">
              <Link href={tek.href} onClick={onGit} aria-current={aktifMi(tek.href) ? "page" : undefined}
                className={cn(satir, aktifMi(tek.href) && "bg-sidebar-active !text-sidebar-active-foreground hover:bg-sidebar-active")}>
                {kutu}<span className="min-w-0 flex-1 truncate">{tek.ad}</span>
              </Link>
              {rozet}
            </div>
          );
        }
        const altId = `menu-alt-${g.id}`;
        return (
          <div key={g.id} data-testid={`menu-grup-${g.id}`}>
            <div className="relative">
            <button type="button" aria-expanded={acik} aria-controls={altId} onClick={() => setAcikGrup(acik ? null : g.id)}
              className={cn(satir, acik && "bg-sidebar-hover")}>
              {kutu}
              <span className={cn("min-w-0 flex-1 truncate", rozet && "pr-11")}>{g.ad}</span>
              <ChevronDown className={cn("size-4 shrink-0 opacity-70 transition-transform duration-200", acik && "rotate-180")} aria-hidden />
            </button>
            {rozet}
            </div>
            {acik && (
              <div id={altId} className="ml-[1.375rem] mt-0.5 mb-1 flex flex-col gap-0.5 border-l border-sidebar-line pl-3 animate-in fade-in slide-in-from-top-1 duration-150">
                {g.maddeler.map(({ href, ad, rozet: mr }) => {
                  const aktif = aktifMi(href);
                  const msayi = mr ? rozetler[mr] ?? 0 : 0;
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={onGit}
                      aria-current={aktif ? "page" : undefined}
                      className={cn(
                        "flex h-10 items-center justify-between gap-2 rounded-lg px-3 text-sm transition-colors",
                        aktif ? "bg-sidebar-active font-semibold text-sidebar-active-foreground" : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground",
                      )}
                    >
                      <span className="min-w-0 truncate">{ad}</span>
                      {mr && msayi > 0 && (
                        <span data-testid={`rozet-${mr}`} title={`${msayi} bekleyen`} className="inline-flex min-w-6 items-center justify-center rounded-full bg-amber-300 px-2 py-0.5 text-xs font-bold text-amber-950">{msayi}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function UstCubukKisayol({ rol, izinler }: { rol: MenuRol; izinler: readonly string[] }) {
  const yol = usePathname();
  return (
    <>
      {ustCubukRoleGore(rol, izinler).map(({ href, ad, ikon: Ikon }) => {
        const aktif = yol === href || yol.startsWith(href + "/");
        return (
          <Link key={href} href={href} title={ad} aria-label={ad} data-testid={`ust-${href.slice(1)}`}
            className={cn("flex h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium hover:bg-muted", aktif ? "bg-primary-soft text-primary" : "text-foreground", href === "/asistan" && !aktif && "text-accent")}>
            <Ikon className="size-[18px]" aria-hidden /><span className="hidden md:inline">{ad}</span>
          </Link>
        );
      })}
    </>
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
          <p className="text-sm font-medium" data-testid="kullanici-ad">{k.giris ? k.ad : k.demo ? "Demo yönetici" : "Yönetici"}</p>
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

function Logo({ siteAd }: { siteAd?: string | null }) {
  return (
    <Link href="/panel" title={siteAd ? `${siteAd} · Doku Yönetim` : "Doku Yönetim"} className="flex h-16 min-w-0 items-center gap-2.5 px-5 text-sidebar-foreground">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marka/logo-ikon.png" alt="" width={32} height={32} className="size-8 shrink-0 rounded-lg bg-white p-0.5 shadow" />
      {siteAd ? (
        <span className="min-w-0 leading-tight" data-testid="menu-site-adi">
          <span className="block truncate text-base font-semibold tracking-tight" title={siteAd}>{siteAd}</span>
          <span className="block text-[11px] font-medium text-sidebar-muted">Doku Yönetim</span>
        </span>
      ) : (
        <span className="text-base font-semibold tracking-tight">Doku Yönetim</span>
      )}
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

export function UygulamaKabugu({ siteler, aktif, kullanici, rozetler = {}, izinler = [], children }: { siteler: SiteKisa[]; aktif: SiteKisa; kullanici: KullaniciGostergesi; rozetler?: Partial<Record<RozetAnahtar, number>>; /** KY-F: etkin izin anahtarları (menü + düzeltme düğmesi gösterimi). */ izinler?: readonly string[]; children: React.ReactNode }) {
  const [acik, setAcik] = React.useState(false);
  const rol: MenuRol = kullanici.gercekRol;
  const yol = usePathname();
  // Sayfa değişince mobil menü kapanır.
  React.useEffect(() => { setAcik(false); }, [yol]);
  // Mobil menü açıkken arka sayfa kaymaz; Esc ile kapanır.
  React.useEffect(() => {
    if (!acik) return;
    const onceki = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tus = (e: KeyboardEvent) => { if (e.key === "Escape") setAcik(false); };
    document.addEventListener("keydown", tus);
    return () => { document.body.style.overflow = onceki; document.removeEventListener("keydown", tus); };
  }, [acik]);
  return (
    <YetkiSaglayici deger={{ rol, izinler }}>
    <DestekSeridi destekModu={kullanici.destekModu} siteAd={aktif.ad} />
    <div className="min-h-screen lg:flex">
      {/* Arka plan sayfa sonuna kadar uzar; menü içeriği ekranda sabit kalır. */}
      <aside className="hidden print:!hidden w-72 shrink-0 border-r border-sidebar-line bg-gradient-to-b from-sidebar to-sidebar-2 lg:block">
        <div className="sticky top-0 max-h-screen overflow-y-auto">
          <Logo siteAd={kullanici.giris ? aktif.ad : null} />
          <Gezinti rol={rol} izinler={izinler} rozetler={rozetler} />
        </div>
      </aside>

      {acik && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menü">
          <button aria-label="Menüyü kapat" className="absolute inset-0 bg-black/40" onClick={() => setAcik(false)} />
          <div data-testid="mobil-menu" className="absolute inset-y-0 left-0 flex w-80 max-w-[88%] flex-col bg-gradient-to-b from-sidebar to-sidebar-2 shadow-xl animate-in slide-in-from-left duration-200">
            <div className="flex shrink-0 items-center justify-between border-b border-sidebar-line pr-2">
              <Logo siteAd={kullanici.giris ? aktif.ad : null} />
              <button aria-label="Menüyü kapat" className="grid size-11 place-items-center rounded-lg text-sidebar-foreground hover:bg-sidebar-hover" onClick={() => setAcik(false)}>
                <X className="size-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]" data-testid="mobil-menu-kaydir">
              <Gezinti rol={rol} izinler={izinler} rozetler={rozetler} onGit={() => setAcik(false)} />
            </div>
          </div>
        </div>
      )}

      <div className="lg:min-w-0 lg:flex-1">
        <header className="sticky top-0 z-20 flex print:!hidden h-16 items-center gap-1 border-b border-border border-t-[3px] border-t-primary bg-card/90 px-3 backdrop-blur sm:gap-3 sm:px-6">
          <button
            aria-label="Menüyü aç"
            aria-expanded={acik}
            className="grid size-11 place-items-center rounded-lg hover:bg-muted lg:hidden"
            onClick={() => setAcik(true)}
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1"><SiteSecici siteler={siteler} aktif={aktif} /></div>
          {rol !== "SAKIN" && <KomutCubugu />}
          <UstCubukKisayol rol={rol} izinler={izinler} />
          <TemaSecici />
          {kullanici.demo && (
            <span
              className="inline-flex items-center rounded-full border border-warning/40 bg-warning-soft px-3 py-1 text-xs font-semibold text-warning-text"
              title="Bu ekrandaki tüm veriler uydurmadır"
            >
              DEMO · sahte veri
            </span>
          )}
          <KullaniciMenusu k={kullanici} />
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
          {kullanici.demo && <SecimUyarisi aktif={aktif} />}
          {children}
        </main>
      </div>
      {rol === "KULLANICI" && <GizlilikKapisi anahtar={kullanici.telefon ?? kullanici.ad} />}
    </div>
    </YetkiSaglayici>
  );
}
