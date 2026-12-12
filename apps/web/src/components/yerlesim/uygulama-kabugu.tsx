"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, ChevronDown, Check, PlusCircle, LogOut, LogIn, UserRound, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { menuRoleGore, ustCubukRoleGore, type MenuRol, type RozetAnahtar } from "./menu";
import { TemaSecici } from "./tema";
import { cikisAction } from "@/lib/oturum-actions";
import type { KullaniciGostergesi } from "@/lib/oturum";
import { KomutCubugu } from "./komut-cubugu";
import { UstMenu } from "./ust-menu";
import { MenuKonumuDugmesi, type MenuKonumu } from "./menu-konumu-anahtari";
import { menuKonumuKaydet } from "@/lib/veri/menu-tercih-actions";
import { BildirimSaglayici } from "@/components/ortak/bildirim";
import { DestekSeridi } from "@/components/platform/destek-seridi";
import { siteSec } from "@/lib/veri/kurulum-actions";
import { YetkiSaglayici } from "@/components/duzeltme/yetki-baglami";
import { GizlilikKapisi } from "@/components/duzeltme/gizlilik-kapisi";
import type { SiteKisa } from "@/lib/veri/site-secim";

import { KUTU_RENK, rozetMetni } from "./menu-renk";
const ROZET_SINIF = "inline-flex min-w-6 items-center justify-center rounded-full bg-sidebar-hover px-2 py-0.5 text-xs font-bold text-sidebar-foreground ring-1 ring-sidebar-line";

function Gezinti({ rol, izinler, rozetler, onGit, dar = false }: { rol: MenuRol; izinler: readonly string[]; rozetler: Partial<Record<RozetAnahtar, number>>; onGit?: () => void; /** MN-1: daraltılmış (yalnız simge) görünüm. */ dar?: boolean }) {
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
  // Daraltılmış görünüm: hover ipucu (tek öğe, fixed) ve tıklayınca açılan küçük alt menü paneli (fixed; kaydırma kabı kırpmasın).
  const [ipucu, setIpucu] = React.useState<{ metin: string; top: number } | null>(null);
  const [acilir, setAcilir] = React.useState<{ id: string; top: number } | null>(null);
  React.useEffect(() => { setAcilir(null); setIpucu(null); }, [yol, dar]);
  React.useEffect(() => {
    if (!acilir) return;
    const kapat = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as HTMLElement).closest?.("[data-menu-acilir],[data-menu-simge]")) setAcilir(null); };
    document.addEventListener("mousedown", kapat); document.addEventListener("keydown", kapat);
    return () => { document.removeEventListener("mousedown", kapat); document.removeEventListener("keydown", kapat); };
  }, [acilir]);
  const ipucuGoster = (el: HTMLElement, metin: string) => { const r = el.getBoundingClientRect(); setIpucu({ metin, top: r.top + r.height / 2 }); };

  if (dar) {
    const acilirGrup = acilir ? gruplar.find((g) => g.id === acilir.id) : null;
    return (
      <nav aria-label="Ana menü" className="flex flex-col items-center gap-1 px-2 py-3" data-testid="menu-dar">
        {gruplar.map((g) => {
          const sayi = g.rozet ? rozetler[g.rozet.anahtar] ?? 0 : 0;
          const tek = g.maddeler.length === 1 ? g.maddeler[0]! : null;
          const Ikon = g.ikon;
          const aktifGrup = g.id === aktifGrupId;
          const renk = KUTU_RENK[g.renk] ?? KUTU_RENK["bg-slate-500"]!;
          const rozetMeta = g.rozet && sayi > 0 ? g.rozet : null;
          const kutuSinif = cn("grid size-11 place-items-center rounded-lg bg-sidebar-hover transition-colors", renk.soluk, renk.hover, aktifGrup && renk.dolgun);
          const ad = tek ? tek.ad : g.ad;
          const ipucuMetni = rozetMeta ? `${ad} · ${rozetMeta.metin(sayi)}` : ad;
          const ortak = { onMouseEnter: (e: React.MouseEvent<HTMLElement>) => ipucuGoster(e.currentTarget, ipucuMetni), onMouseLeave: () => setIpucu(null), onFocus: (e: React.FocusEvent<HTMLElement>) => ipucuGoster(e.currentTarget, ipucuMetni), onBlur: () => setIpucu(null) };
          return (
            <div key={g.id} data-testid={`menu-grup-${g.id}`} className="group relative">
              {tek ? (
                <Link href={tek.href} onClick={onGit} aria-label={ad} aria-current={aktifMi(tek.href) ? "page" : undefined} data-menu-simge {...ortak} className={kutuSinif}><Ikon className="size-5" aria-hidden /></Link>
              ) : (
                <button type="button" aria-label={ad} aria-haspopup="menu" aria-expanded={acilir?.id === g.id} data-menu-simge {...ortak}
                  onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setIpucu(null); setAcilir((o) => (o?.id === g.id ? null : { id: g.id, top: r.top })); }} className={cn(kutuSinif, acilir?.id === g.id && renk.dolgun)}>
                  <Ikon className="size-5" aria-hidden />
                </button>
              )}
              {rozetMeta && (
                <Link href={rozetMeta.href} onClick={onGit} title={rozetMeta.metin(sayi)} aria-label={rozetMeta.metin(sayi)} data-testid={`rozet-${rozetMeta.anahtar}`}
                  className="absolute -right-1 -top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-sidebar-foreground px-1 text-[10px] font-bold leading-4 text-sidebar ring-2 ring-sidebar">{rozetMetni(sayi)}</Link>
              )}
            </div>
          );
        })}
        {ipucu && <span role="tooltip" data-testid="menu-ipucu" style={{ top: ipucu.top, left: 70 }} className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-lg bg-foreground px-3 py-1.5 text-sm font-medium text-background shadow-yukseltilmis">{ipucu.metin}</span>}
        {acilirGrup && acilir && (
          <div role="menu" aria-label={acilirGrup.ad} data-menu-acilir data-testid="menu-acilir" style={{ top: Math.max(8, Math.min(acilir.top, (typeof window !== "undefined" ? window.innerHeight : 800) - acilirGrup.maddeler.length * 44 - 64)), left: 70 }}
            className="fixed z-50 w-64 rounded-katman border border-border bg-card p-1.5 text-foreground shadow-katman">
            <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{acilirGrup.ad}</p>
            {acilirGrup.maddeler.map(({ href, ad, rozet: mr }) => {
              const msayi = mr ? rozetler[mr] ?? 0 : 0;
              return (
                <Link key={href} href={href} role="menuitem" onClick={() => { setAcilir(null); onGit?.(); }} aria-current={aktifMi(href) ? "page" : undefined}
                  className={cn("flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 text-sm hover:bg-muted", aktifMi(href) && "bg-primary-soft font-semibold text-primary")}>
                  <span className="min-w-0 truncate">{ad}</span>
                  {mr && msayi > 0 && <span title={`${msayi} bekleyen`} className="inline-flex min-w-6 items-center justify-center rounded-full bg-muted px-2 py-0.5 text-xs font-bold">{rozetMetni(msayi)}</span>}
                </Link>
              );
            })}
          </div>
        )}
      </nav>
    );
  }

  return (
    <nav aria-label="Ana menü" className="flex flex-col gap-1 p-3">
      {gruplar.map((g) => {
        const sayi = g.rozet ? rozetler[g.rozet.anahtar] ?? 0 : 0;
        const tek = g.maddeler.length === 1 ? g.maddeler[0]! : null;
        const Ikon = g.ikon;
        const aktifGrup = g.id === aktifGrupId;
        const acik = acikGrup === g.id;
        const renk = KUTU_RENK[g.renk] ?? KUTU_RENK["bg-slate-500"]!;
        // Rozetin adresi (sorgusuyla) grubun kendi bir maddesiyle birebir aynıysa ve grup açıksa (madde zaten görünür) rozet bağlantı değil düz işaret olur:
        // aynı adrese iki bağlantı (erişilebilirlik + strict) olmasın.
        const maddeyleAyni = !!g.rozet && g.maddeler.some((m) => m.href === g.rozet!.href);
        const rozetMeta = g.rozet && sayi > 0 ? g.rozet : null;
        const rozetSinif = cn(ROZET_SINIF, "absolute right-8 top-1/2 -translate-y-1/2");
        const rozet = rozetMeta ? (
          maddeyleAyni && (acik || tek) ? (
            <span title={rozetMeta.metin(sayi)} data-testid={`rozet-${rozetMeta.anahtar}`} className={rozetSinif}>{rozetMetni(sayi)}</span>
          ) : (
            <Link href={rozetMeta.href} onClick={onGit} title={rozetMeta.metin(sayi)} aria-label={rozetMeta.metin(sayi)} data-testid={`rozet-${rozetMeta.anahtar}`} className={cn(rozetSinif, "hover:bg-sidebar-line")}>{rozetMetni(sayi)}</Link>
          )
        ) : null;
        const satir = cn(
          "group flex h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm font-medium transition-colors",
          aktifGrup ? "text-sidebar-foreground" : "text-sidebar-muted hover:text-sidebar-foreground",
          "hover:bg-sidebar-hover",
        );
        const kutu = <span className={cn("grid size-7 shrink-0 place-items-center rounded-md bg-sidebar-hover transition-colors", renk.soluk, renk.hover, (aktifGrup || acik) && renk.dolgun)} aria-hidden><Ikon className="size-4" /></span>;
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
                        <span data-testid={`rozet-${mr}`} title={`${msayi} bekleyen`} className={ROZET_SINIF}>{rozetMetni(msayi)}</span>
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

function Logo({ siteAd, dar }: { siteAd?: string | null; dar?: boolean }) {
  if (dar) {
    return (
      <Link href="/panel" title={siteAd ? `${siteAd} · Doku Yönetim` : "Doku Yönetim"} aria-label="Doku Yönetim ana sayfa" className="grid h-16 place-items-center text-sidebar-foreground">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marka/logo-ikon.png" alt="" width={32} height={32} className="size-8 shrink-0 rounded-lg bg-white p-0.5 shadow" />
      </Link>
    );
  }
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

const MENU_TERCIH = "sz-menu-daraltilmis";
/** UM-1: menü konumu tarayıcı önbelleği (titreme önleyici; asıl kayıt sunucuda, kullanıcı başına). */
const KONUM_ONBELLEK = "sz-menu-konumu";

export function UygulamaKabugu({ siteler, aktif, kullanici, rozetler = {}, izinler = [], menuKonumu = "SOL", demoModu = true, children }: { siteler: SiteKisa[]; aktif: SiteKisa; kullanici: KullaniciGostergesi; rozetler?: Partial<Record<RozetAnahtar, number>>; /** KY-F: etkin izin anahtarları (menü + düzeltme düğmesi gösterimi). */ izinler?: readonly string[]; /** UM-1: sunucudan gelen menü konumu (kullanıcı seçimi ya da site varsayılanı). */ menuKonumu?: MenuKonumu; /** KART-2: sunucudan DEMO_MODE (false = pilot). */ demoModu?: boolean; children: React.ReactNode }) {
  const [acik, setAcik] = React.useState(false);
  // MN-1: sol menü daraltılabilir. Tercih yalnız bu arayüz ayarıdır (localStorage; kişisel veri değil). Kayıt yoksa <1280px'te daraltılmış başlar.
  const [dar, setDar] = React.useState(false);
  React.useEffect(() => {
    let kayitli: string | null = null;
    try { kayitli = window.localStorage.getItem(MENU_TERCIH); } catch { /* özel mod: varsayılan */ }
    setDar(kayitli === "1" ? true : kayitli === "0" ? false : window.innerWidth < 1280);
  }, []);
  const darDegistir = () => setDar((o) => { const y = !o; try { window.localStorage.setItem(MENU_TERCIH, y ? "1" : "0"); } catch { /* yoksay */ } return y; });
  // UM-1: menü konumu. Giriş yapmış kullanıcıda sunucu değeri esastır (önbellek yalnız ona eşitlenir); oturumsuz demoda yalnız tarayıcı önbelleği.
  const [konum, setKonum] = React.useState<MenuKonumu>(menuKonumu);
  React.useEffect(() => {
    try {
      if (kullanici.giris) window.localStorage.setItem(KONUM_ONBELLEK, menuKonumu);
      else { const k = window.localStorage.getItem(KONUM_ONBELLEK); if (k === "UST" || k === "SOL") setKonum(k); }
    } catch { /* özel mod: yoksay */ }
  }, [menuKonumu, kullanici.giris]);
  const konumDegistir = (k: MenuKonumu) => {
    setKonum(k);
    try { window.localStorage.setItem(KONUM_ONBELLEK, k); } catch { /* yoksay */ }
    void menuKonumuKaydet(k);
  };
  const ust = konum === "UST";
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
    <YetkiSaglayici deger={{ rol, izinler, demoModu }}>
    <DestekSeridi destekModu={kullanici.destekModu} siteAd={aktif.ad} />
    <div className={cn("min-h-screen", !ust && "lg:flex")} data-menu-konumu={konum}>
      {/* Arka plan sayfa sonuna kadar uzar; menü içeriği ekranda sabit kalır. */}
      {!ust && <aside data-testid="yan-menu" data-dar={dar ? "true" : "false"} className={cn("hidden print:!hidden shrink-0 border-r border-sidebar-line bg-gradient-to-b from-sidebar to-sidebar-2 transition-[width] duration-200 motion-reduce:transition-none lg:block", dar ? "w-16" : "w-72")}>
        <div className="sticky top-0 max-h-screen overflow-y-auto overflow-x-hidden">
          {dar ? (
            <>
              <Logo siteAd={kullanici.giris ? aktif.ad : null} dar />
              <div className="flex justify-center pb-1">
                <button type="button" onClick={darDegistir} aria-label="Menüyü genişlet" aria-expanded={false} title="Menüyü genişlet" data-testid="menu-daralt" className="grid size-11 place-items-center rounded-lg text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground"><PanelLeftOpen className="size-5" aria-hidden /></button>
              </div>
            </>
          ) : (
            <div className="flex items-center pr-2">
              <div className="min-w-0 flex-1"><Logo siteAd={kullanici.giris ? aktif.ad : null} /></div>
              <button type="button" onClick={darDegistir} aria-label="Menüyü daralt" aria-expanded title="Menüyü daralt" data-testid="menu-daralt" className="grid size-11 shrink-0 place-items-center rounded-lg text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground"><PanelLeftClose className="size-5" aria-hidden /></button>
            </div>
          )}
          <Gezinti rol={rol} izinler={izinler} rozetler={rozetler} dar={dar} />
          <MenuKonumuDugmesi hedef="UST" onSec={konumDegistir} bicim="kenar" dar={dar} />
        </div>
      </aside>}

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

      <div className={cn(!ust && "lg:min-w-0 lg:flex-1")}>
        <div className={cn(ust && "sticky top-0 z-20 print:!hidden")}>
        <header className={cn("z-20 flex print:!hidden h-16 items-center gap-1 border-b border-border border-t-[3px] border-t-primary bg-card/90 px-3 backdrop-blur sm:gap-3 sm:px-6", !ust && "sticky top-0")}>
          <button
            aria-label="Menüyü aç"
            aria-expanded={acik}
            className="grid size-11 place-items-center rounded-lg hover:bg-muted lg:hidden"
            onClick={() => setAcik(true)}
          >
            <Menu className="size-5" />
          </button>
          {ust && (
            <Link href="/panel" aria-label="Doku Yönetim ana sayfa" title="Doku Yönetim" data-testid="ust-logo" className="hidden shrink-0 items-center gap-2 rounded-lg pr-2 lg:flex">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marka/logo-ikon.png" alt="" width={32} height={32} className="size-8 shrink-0 rounded-lg bg-white p-0.5 shadow ring-1 ring-border" />
              <span className="hidden text-sm font-semibold tracking-tight xl:inline">Doku Yönetim</span>
            </Link>
          )}
          <div className="min-w-0 flex-1"><SiteSecici siteler={siteler} aktif={aktif} /></div>
          {rol !== "SAKIN" && <KomutCubugu />}
          <UstCubukKisayol rol={rol} izinler={izinler} />
          {ust && <MenuKonumuDugmesi hedef="SOL" onSec={konumDegistir} bicim="baslik" />}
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
        {ust && (
          <div data-testid="ust-menu-seridi" className="hidden border-b border-sidebar-line bg-gradient-to-r from-sidebar to-sidebar-2 shadow-baslik lg:block">
            <div className="flex h-12 items-center"><UstMenu rol={rol} izinler={izinler} rozetler={rozetler} /></div>
          </div>
        )}
        </div>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
      {rol === "KULLANICI" && <GizlilikKapisi anahtar={kullanici.telefon ?? kullanici.ad} />}
    </div>
    <BildirimSaglayici />
    </YetkiSaglayici>
  );
}
