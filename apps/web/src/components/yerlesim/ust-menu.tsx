"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, MoreHorizontal, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { menuRoleGore, type MenuGrup, type MenuRol, type RozetAnahtar } from "./menu";
import { KUTU_RENK, rozetMetni } from "./menu-renk";

/**
 * UM-1: üst menü (yatay, açılır alt sekmeli). W3C APG "Disclosure Navigation" kalıbı: role="menu" yok;
 * başlık = <button aria-expanded aria-controls>, panel = normal bağlantı listesi.
 * Hover niyeti: açılış 80 ms, kapanış 200 ms (başlıktan panele çaprazlama kapanmaz: panel başlığın <li> kabı içindedir);
 * bir panel açıkken komşu başlığa geçiş gecikmesizdir. Tıklama sabitler (dokunmatik/tablet); Esc/dışarı tıklama kapatır.
 * Sığmayan en sağdaki başlıklar "Daha fazla" altına taşınır (en az 5 başlık görünür).
 */
const ACILIS_MS = 80;
const KAPANIS_MS = 200;
const EN_AZ_GORUNUR = 5;
const DAHA_FAZLA = "daha-fazla";

type Rozetler = Partial<Record<RozetAnahtar, number>>;

function aktifBul(gruplar: MenuGrup[], yol: string) {
  // En uzun eşleşen madde etkin sayılır (/tahsilat/bildirimler açıkken /tahsilat vurgulanmaz).
  const tum = gruplar.flatMap((g) => g.maddeler.map((m) => m.href.split("?")[0]!));
  const eslesen = tum.filter((h) => yol === h || yol.startsWith(h + "/")).sort((a, b) => b.length - a.length)[0];
  return {
    aktifMi: (href: string) => href.split("?")[0] === eslesen,
    aktifGrupId: gruplar.find((g) => g.maddeler.some((m) => m.href.split("?")[0] === eslesen))?.id ?? null,
  };
}

const BASLIK_SINIF = "group relative flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[13.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-foreground focus-visible:ring-offset-0";

export function UstMenu({ rol, izinler, rozetler }: { rol: MenuRol; izinler: readonly string[]; rozetler: Rozetler }) {
  const yol = usePathname();
  const gruplar = React.useMemo(() => menuRoleGore(rol, izinler), [rol, izinler]);
  const { aktifMi, aktifGrupId } = aktifBul(gruplar, yol);

  const [acik, setAcik] = React.useState<string | null>(null);
  const [sabit, setSabit] = React.useState(false);
  const acikRef = React.useRef<string | null>(null);
  acikRef.current = acik;
  const sabitRef = React.useRef(false);
  sabitRef.current = sabit;
  const zamanlayici = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const nav = React.useRef<HTMLElement>(null);
  const baslikRef = React.useRef(new Map<string, HTMLElement>());
  const kapRef = React.useRef(new Map<string, HTMLElement>());
  const bekleyenOdak = React.useRef<{ id: string; hedef: "ilk" | "son" } | null>(null);

  // ---- sığmama: ölçüm kabı (görünmez) tüm başlıkların doğal genişliğini verir
  const [gorunur, setGorunur] = React.useState<number>(gruplar.length);
  const olcum = React.useRef<HTMLUListElement>(null);
  React.useLayoutEffect(() => {
    const hesapla = () => {
      const kap = nav.current; const ol = olcum.current;
      if (!kap || !ol) return;
      const genislik = kap.clientWidth - 24; // yatay iç boşluk
      const w = Array.from(ol.children).map((c) => (c as HTMLElement).offsetWidth + 2);
      const toplam = w.reduce((a, b) => a + b, 0);
      if (toplam <= genislik) { setGorunur(w.length); return; }
      const dfw = 118; // "Daha fazla" düğmesi
      let kullanilan = dfw; let n = 0;
      for (const x of w) { if (kullanilan + x > genislik) break; kullanilan += x; n++; }
      setGorunur(Math.max(Math.min(EN_AZ_GORUNUR, w.length), n));
    };
    hesapla();
    const ro = new ResizeObserver(hesapla);
    if (nav.current) ro.observe(nav.current);
    if (typeof document !== "undefined" && document.fonts?.ready) void document.fonts.ready.then(hesapla);
    return () => ro.disconnect();
  }, [gruplar, rozetler]);
  const sigan = gruplar.slice(0, gorunur);
  const tasan = gruplar.slice(gorunur);
  const basliklar = [...sigan.map((g) => g.id), ...(tasan.length ? [DAHA_FAZLA] : [])];

  const zamanTemizle = () => { if (zamanlayici.current) { clearTimeout(zamanlayici.current); zamanlayici.current = null; } };
  const ac = React.useCallback((id: string, sabitle = false) => { zamanTemizle(); setAcik(id); setSabit(sabitle); }, []);
  const kapat = React.useCallback(() => { zamanTemizle(); setAcik(null); setSabit(false); }, []);

  // Sayfa değişince kapanır.
  React.useEffect(() => { kapat(); }, [yol, kapat]);
  React.useEffect(() => () => zamanTemizle(), []);

  // Dışarı tıklama ve Esc.
  React.useEffect(() => {
    if (!acik) return;
    const disari = (e: MouseEvent) => { if (!nav.current?.contains(e.target as Node)) kapat(); };
    const tus = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const id = acikRef.current;
      kapat();
      if (id && nav.current?.contains(document.activeElement)) baslikRef.current.get(id)?.focus();
    };
    document.addEventListener("mousedown", disari);
    document.addEventListener("keydown", tus);
    return () => { document.removeEventListener("mousedown", disari); document.removeEventListener("keydown", tus); };
  }, [acik, kapat]);

  // Klavyeyle açılınca odak ilk/son maddeye geçer.
  React.useEffect(() => {
    const b = bekleyenOdak.current;
    if (!b || acik !== b.id) return;
    bekleyenOdak.current = null;
    const baglar = Array.from(kapRef.current.get(b.id)?.querySelectorAll<HTMLElement>("a[href]") ?? []);
    (b.hedef === "son" ? baglar[baglar.length - 1] : baglar[0])?.focus();
  }, [acik]);

  // Panel görünüm dışına taşmasın: sağa hizala.
  const [sagaHizali, setSagaHizali] = React.useState<Record<string, boolean>>({});
  React.useLayoutEffect(() => {
    if (!acik) return;
    const li = kapRef.current.get(acik);
    if (!li) return;
    const r = li.getBoundingClientRect();
    const sag = r.left + 340 > window.innerWidth - 16;
    setSagaHizali((o) => (o[acik] === sag ? o : { ...o, [acik]: sag }));
  }, [acik]);

  const girdi = (id: string) => {
    zamanTemizle();
    if (acikRef.current === id) return;
    if (acikRef.current) { setAcik(id); setSabit(false); return; } // komşuya geçiş gecikmesiz
    zamanlayici.current = setTimeout(() => { setAcik(id); setSabit(false); }, ACILIS_MS);
  };
  const cikti = () => {
    if (sabitRef.current) return;
    zamanTemizle();
    zamanlayici.current = setTimeout(() => { if (!sabitRef.current) setAcik(null); }, KAPANIS_MS);
  };
  const fareOlaylari = (id: string) => ({
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === "mouse") girdi(id); },
    onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === "mouse") cikti(); },
  });

  // Tıklama: açık ve sabitse kapatır; değilse açar ve sabitler. Klavye (Enter/Boşluk, detail=0) odağı ilk maddeye taşır.
  const tikla = (id: string, panelAcik: boolean, klavye: boolean) => {
    if (panelAcik && sabitRef.current) { kapat(); return; }
    if (klavye) bekleyenOdak.current = { id, hedef: "ilk" };
    ac(id, true);
    if (klavye && panelAcik) { bekleyenOdak.current = null; kapRef.current.get(id)?.querySelector<HTMLElement>("a[href]")?.focus(); }
  };
  const komsuyaGec = (id: string, yon: 1 | -1) => {
    const i = basliklar.indexOf(id);
    const hedef = basliklar[(i + yon + basliklar.length) % basliklar.length]!;
    const acikdi = acikRef.current !== null;
    baslikRef.current.get(hedef)?.focus();
    if (acikdi) { const tekMi = hedef !== DAHA_FAZLA && gruplar.find((g) => g.id === hedef)?.maddeler.length === 1; setAcik(tekMi ? null : hedef); }
  };

  const baslikTus = (e: React.KeyboardEvent, id: string, panelVar: boolean) => {
    if (e.key === "ArrowRight") { e.preventDefault(); komsuyaGec(id, 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); komsuyaGec(id, -1); }
    else if (panelVar && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      bekleyenOdak.current = { id, hedef: e.key === "ArrowUp" ? "son" : "ilk" };
      if (acikRef.current === id) { bekleyenOdak.current = null; const b = Array.from(kapRef.current.get(id)?.querySelectorAll<HTMLElement>("a[href]") ?? []); (e.key === "ArrowUp" ? b[b.length - 1] : b[0])?.focus(); }
      else ac(id, true);
    }
  };
  const panelTus = (e: React.KeyboardEvent, id: string) => {
    const baglar = Array.from(kapRef.current.get(id)?.querySelectorAll<HTMLElement>("a[href]") ?? []);
    const i = baglar.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") { e.preventDefault(); baglar[(i + 1) % baglar.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); baglar[(i - 1 + baglar.length) % baglar.length]?.focus(); }
    else if (e.key === "Home") { e.preventDefault(); baglar[0]?.focus(); }
    else if (e.key === "End") { e.preventDefault(); baglar[baglar.length - 1]?.focus(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); komsuyaGec(id, 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); komsuyaGec(id, -1); }
  };
  // Odak kabın dışına çıkınca (Tab) panel kapanır.
  const odakCikti = (e: React.FocusEvent, id: string) => {
    const hedef = e.relatedTarget as Node | null;
    if (hedef && !kapRef.current.get(id)?.contains(hedef) && acikRef.current === id) kapat();
  };

  const baslikIcerik = (g: MenuGrup, panelAcik: boolean, olcumMu = false) => {
    const Ikon = g.ikon;
    const renk = KUTU_RENK[g.renk] ?? KUTU_RENK["bg-slate-500"]!;
    const sayi = g.rozet ? rozetler[g.rozet.anahtar] ?? 0 : 0;
    return (
      <>
        <Ikon className={cn("size-[18px] shrink-0", renk.soluk)} aria-hidden />
        <span>{g.ad}</span>
        {g.maddeler.length > 1 && <ChevronDown className={cn("size-3 shrink-0 opacity-60 transition-transform duration-200 motion-reduce:transition-none", panelAcik && "rotate-180")} aria-hidden />}
        {g.rozet && sayi > 0 && (
          <span data-testid={olcumMu ? undefined : `rozet-${g.rozet.anahtar}`} title={olcumMu ? undefined : g.rozet.metin(sayi)} className="ml-0.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-sidebar-foreground px-1 text-[10.5px] font-bold leading-[18px] text-sidebar">{rozetMetni(sayi)}</span>
        )}
      </>
    );
  };
  const baslikSinif = (aktif: boolean, panelAcik: boolean) => cn(
    BASLIK_SINIF,
    aktif ? "text-sidebar-foreground" : "text-sidebar-muted hover:text-sidebar-foreground",
    (panelAcik || aktif) ? "bg-sidebar-hover" : "hover:bg-sidebar-hover",
    // aktif başlığın altı çizgisi
    aktif && "after:absolute after:inset-x-2 after:-bottom-[5px] after:h-[3px] after:rounded-full after:bg-sidebar-foreground",
  );

  const panelGovde = (g: MenuGrup, baslikGoster: boolean) => {
    const sayi = g.rozet ? rozetler[g.rozet.anahtar] ?? 0 : 0;
    const renk = KUTU_RENK[g.renk] ?? KUTU_RENK["bg-slate-500"]!;
    const Ikon = g.ikon;
    return (
      <div key={g.id} className={cn(baslikGoster && "border-t border-border pt-1.5 first:border-t-0 first:pt-0")}>
        {baslikGoster && (
          <p className="flex items-center gap-2 px-3 pb-1 pt-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <span className={cn("grid size-5 place-items-center rounded-md", renk.dolgun)} aria-hidden><Ikon className="size-3" /></span>{g.ad}
          </p>
        )}
        {g.rozet && sayi > 0 && (
          <Link href={g.rozet.href} data-testid={`rozet-uyari-${g.rozet.anahtar}`}
            className="mx-1 mb-1 flex min-h-10 items-center justify-between gap-2 rounded-lg bg-warning-soft px-3 text-sm font-medium text-warning-text outline-none ring-warning/40 hover:brightness-95 focus-visible:ring-2">
            <span>{g.rozet.metin(sayi)}</span><ArrowRight className="size-4 shrink-0" aria-hidden />
          </Link>
        )}
        <ul className="flex flex-col gap-0.5">
          {g.maddeler.map(({ href, ad, ikon: MIkon, rozet: mr, aciklama }) => {
            const aktif = aktifMi(href);
            const msayi = mr ? rozetler[mr] ?? 0 : 0;
            return (
              <li key={href}>
                <Link href={href} aria-current={aktif ? "page" : undefined}
                  className={cn(
                    "group/madde relative flex items-center gap-3 rounded-lg px-3 py-2 outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-primary",
                    aciklama ? "min-h-[3.25rem]" : "min-h-11",
                    aktif && "bg-primary-soft before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary",
                  )}>
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition-colors", aktif ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground group-hover/madde:bg-primary-soft group-hover/madde:text-primary group-focus-visible/madde:text-primary")} aria-hidden><MIkon className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-sm", aktif ? "font-semibold text-primary" : "font-medium text-foreground")}>{ad}</span>
                    {aciklama && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{aciklama}</span>}
                  </span>
                  {mr && msayi > 0 && <span data-testid={`rozet-${mr}`} title={`${msayi} bekleyen`} className="inline-flex min-w-6 items-center justify-center rounded-full bg-warning-soft px-2 py-0.5 text-xs font-bold text-warning-text">{rozetMetni(msayi)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  const panelKabi = (id: string, panelId: string, icerik: React.ReactNode) => (
    <div className={cn("absolute top-full z-30 pt-2", sagaHizali[id] ? "right-0" : "left-0")}>
      <div id={panelId} data-testid="ust-menu-panel" data-grup={id} onKeyDown={(e) => panelTus(e, id)}
        className="max-h-[calc(100vh-9rem)] w-[22rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-katman border border-border bg-card p-1.5 text-foreground shadow-katman animate-in fade-in slide-in-from-top-1 duration-150 motion-reduce:animate-none">
        {icerik}
      </div>
    </div>
  );

  return (
    <nav ref={nav} aria-label="Ana menü" data-testid="ust-menu" className="relative mx-auto w-full max-w-[100rem] px-3">
      <ul className="flex items-center gap-0.5">
        {sigan.map((g) => {
          const tek = g.maddeler.length === 1 ? g.maddeler[0]! : null;
          const aktif = g.id === aktifGrupId;
          const panelAcik = acik === g.id;
          if (tek) {
            return (
              <li key={g.id} className="relative" data-testid={`menu-grup-${g.id}`} {...fareOlaylari(g.id)}>
                <Link href={tek.href} data-testid={`ust-menu-baslik-${g.id}`} aria-current={aktifMi(tek.href) ? "page" : undefined} data-aktif={aktif}
                  ref={(el) => { if (el) baslikRef.current.set(g.id, el); else baslikRef.current.delete(g.id); }}
                  onKeyDown={(e) => baslikTus(e, g.id, false)} className={baslikSinif(aktif, false)}>
                  {baslikIcerik(g, false)}
                </Link>
              </li>
            );
          }
          const panelId = `ust-menu-panel-${g.id}`;
          return (
            <li key={g.id} className="relative" data-testid={`menu-grup-${g.id}`} ref={(el) => { if (el) kapRef.current.set(g.id, el); else kapRef.current.delete(g.id); }}
              {...fareOlaylari(g.id)} onBlur={(e) => odakCikti(e, g.id)}>
              <button type="button" data-testid={`ust-menu-baslik-${g.id}`} data-aktif={aktif} aria-expanded={panelAcik} aria-controls={panelId}
                ref={(el) => { if (el) baslikRef.current.set(g.id, el); else baslikRef.current.delete(g.id); }}
                onClick={(e) => tikla(g.id, panelAcik, e.detail === 0)}
                onKeyDown={(e) => baslikTus(e, g.id, true)} className={baslikSinif(aktif, panelAcik)}>
                {baslikIcerik(g, panelAcik)}
              </button>
              {panelAcik && panelKabi(g.id, panelId, panelGovde(g, false))}
            </li>
          );
        })}
        {tasan.length > 0 && (
          <li className="relative" ref={(el) => { if (el) kapRef.current.set(DAHA_FAZLA, el); else kapRef.current.delete(DAHA_FAZLA); }}
            {...fareOlaylari(DAHA_FAZLA)} onBlur={(e) => odakCikti(e, DAHA_FAZLA)}>
            <button type="button" data-testid="ust-menu-daha-fazla" aria-expanded={acik === DAHA_FAZLA} aria-controls="ust-menu-panel-daha-fazla"
              ref={(el) => { if (el) baslikRef.current.set(DAHA_FAZLA, el); else baslikRef.current.delete(DAHA_FAZLA); }}
              onClick={(e) => tikla(DAHA_FAZLA, acik === DAHA_FAZLA, e.detail === 0)}
              onKeyDown={(e) => baslikTus(e, DAHA_FAZLA, true)}
              className={baslikSinif(tasan.some((g) => g.id === aktifGrupId), acik === DAHA_FAZLA)}>
              <MoreHorizontal className="size-[18px] shrink-0" aria-hidden /><span>Daha fazla</span>
              <ChevronDown className={cn("size-3 shrink-0 opacity-60 transition-transform duration-200 motion-reduce:transition-none", acik === DAHA_FAZLA && "rotate-180")} aria-hidden />
              {tasan.some((g) => g.rozet && (rozetler[g.rozet.anahtar] ?? 0) > 0) && <span className="ml-0.5 size-2 rounded-full bg-sidebar-foreground" aria-label="Bekleyen iş var" />}
            </button>
            {acik === DAHA_FAZLA && panelKabi(DAHA_FAZLA, "ust-menu-panel-daha-fazla", tasan.map((g) => panelGovde(g, true)))}
          </li>
        )}
      </ul>
      {/* Ölçüm kabı: tüm başlıkların doğal genişliği (görünmez, erişilebilirlik ağacında yok). */}
      <ul ref={olcum} aria-hidden className="pointer-events-none invisible absolute left-0 top-0 -z-10 flex h-0 w-max overflow-hidden">
        {gruplar.map((g) => (
          <li key={g.id}><span className={cn(BASLIK_SINIF, "relative")}>{baslikIcerik(g, false, true)}</span></li>
        ))}
      </ul>
    </nav>
  );
}
