"use client";
import * as React from "react";
import { gecisiTetikle } from "@/lib/istemci-yenile";
import { useRouter } from "next/navigation";
import { Building2, CornerDownLeft, FileText, Loader2, Search, Sparkles, UserRound, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { GRUP_ADI, GRUP_SIRASI, type AramaGrubu, type AramaSonucu } from "@/lib/arama";
import { genelAra } from "@/lib/veri/arama-actions";

const IKON: Record<AramaGrubu, LucideIcon> = { daire: Building2, kisi: UserRound, islem: Zap, sayfa: FileText, ai: Sparkles };

/** Üst çubuktaki arama düğmesi + Ctrl+K / Cmd+K ile açılan komut çubuğu. Ok tuşları + Enter ile gezilir. */
export function KomutCubugu() {
  const router = useRouter();
  const [acik, setAcik] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [sonuclar, setSonuclar] = React.useState<AramaSonucu[]>([]);
  const [yukleniyor, setYukleniyor] = React.useState(false);
  const [hata, setHata] = React.useState(false);
  const [aktif, setAktif] = React.useState(0);
  const dlg = React.useRef<HTMLDialogElement>(null);
  const girdi = React.useRef<HTMLInputElement>(null);
  const liste = React.useRef<HTMLDivElement>(null);
  const istek = React.useRef(0);
  const listeId = React.useId();

  React.useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setAcik((a) => !a); }
    };
    document.addEventListener("keydown", tus);
    return () => document.removeEventListener("keydown", tus);
  }, []);

  React.useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (acik && !d.open) { d.showModal(); girdi.current?.focus(); }
    if (!acik && d.open) d.close();
    if (!acik) { setQ(""); setSonuclar([]); setAktif(0); }
  }, [acik]);

  // Yazdıkça sunucuda ara (kısa bekleme ile); eski cevap yenisinin üstüne yazmaz.
  React.useEffect(() => {
    if (!acik) return;
    const no = ++istek.current;
    setYukleniyor(true);
    const t = setTimeout(async () => {
      try {
        const s = await genelAra(q);
        if (no !== istek.current) return;
        setSonuclar(s); setHata(false); setAktif(0);
      } catch {
        if (no === istek.current) { setSonuclar([]); setHata(true); }
      } finally {
        if (no === istek.current) setYukleniyor(false);
      }
    }, q ? 120 : 0);
    return () => clearTimeout(t);
  }, [q, acik]);

  const gruplar = GRUP_SIRASI.map((g) => ({ g, ogeler: sonuclar.filter((s) => s.grup === g) })).filter((x) => x.ogeler.length > 0);
  const duz = gruplar.flatMap((x) => x.ogeler);

  React.useEffect(() => { liste.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" }); }, [aktif, sonuclar]);

  const git = (s: AramaSonucu | undefined) => { if (!s) return; setAcik(false); router.push(s.href); gecisiTetikle(); };
  const tusa = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setAktif((a) => (duz.length ? (a + 1) % duz.length : 0)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAktif((a) => (duz.length ? (a - 1 + duz.length) % duz.length : 0)); }
    else if (e.key === "Enter" && !e.nativeEvent.isComposing && !yukleniyor) { e.preventDefault(); git(duz[aktif]); }
  };
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

  return (
    <>
      <button type="button" onClick={() => setAcik(true)} aria-label="Ara ve komut ver" aria-keyshortcuts="Control+K Meta+K" data-testid="komut-ac"
        className="flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm text-muted-foreground hover:bg-muted md:min-w-48">
        <Search className="size-[18px]" aria-hidden />
        <span className="hidden md:inline">Ara…</span>
        <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] font-medium md:inline">{mac ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      <dialog ref={dlg} onClose={() => setAcik(false)} aria-label="Ara ve komut ver" data-testid="komut-penceresi"
        onClick={(e) => { if (e.target === dlg.current) setAcik(false); }}
        className="mx-auto mt-[10vh] w-[min(94vw,40rem)] rounded-[var(--radius-card)] border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/40">
        {acik && (
          <div onKeyDown={tusa}>
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <input ref={girdi} value={q} onChange={(e) => setQ(e.target.value)} autoFocus role="combobox" aria-expanded aria-controls={listeId}
                aria-activedescendant={duz[aktif] ? `${listeId}-${duz[aktif]!.id}` : undefined} aria-autocomplete="list" autoComplete="off"
                placeholder="Daire (B-7), kişi, işlem (tahsilat gir) veya sayfa yazın" data-testid="komut-girdi"
                className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
              {yukleniyor && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Aranıyor" />}
            </div>
            <div ref={liste} id={listeId} role="listbox" aria-label="Arama sonuçları" className="max-h-[55vh] overflow-y-auto p-2" data-testid="komut-sonuclar">
              {hata && <p role="alert" className="px-3 py-6 text-center text-sm text-muted-foreground">Arama şu an yapılamadı. Biraz sonra yeniden deneyin.</p>}
              {!hata && duz.length === 0 && !yukleniyor && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Sonuç bulunamadı. Başka bir sözcük deneyin.</p>}
              {gruplar.map(({ g, ogeler }) => (
                <div key={g} role="group" aria-label={GRUP_ADI[g]} data-testid={`komut-grup-${g}`}>
                  <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{GRUP_ADI[g]}</p>
                  {ogeler.map((s) => {
                    const i = duz.indexOf(s);
                    const Ikon = IKON[g];
                    return (
                      <div key={s.id} id={`${listeId}-${s.id}`} role="option" aria-selected={i === aktif} data-testid="komut-sonuc"
                        onMouseMove={() => setAktif(i)} onClick={() => git(s)}
                        className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm", i === aktif ? "bg-primary-soft text-foreground" : "hover:bg-muted", g === "ai" && "text-accent")}>
                        <Ikon className="size-[18px] shrink-0" aria-hidden />
                        <span className="min-w-0 flex-1"><span className="block truncate font-medium">{s.baslik}</span>{s.alt && <span className="block truncate text-xs text-muted-foreground">{s.alt}</span>}</span>
                        {i === aktif && <CornerDownLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-4 py-2 text-xs text-muted-foreground">
              <span>↑ ↓ ile gezin</span><span>Enter ile aç</span><span>Esc ile kapat</span>
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}
