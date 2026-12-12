"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { UstSerit, type SeritOzeti } from "@/components/ortak/ust-serit";
import { cn } from "@/lib/utils";
import { gecisiTetikle } from "@/lib/istemci-yenile";
import { paraBicim, tutarMetniniCevir } from "@/lib/format";
import { IslemlerMenusu, type IslemlerGirdi } from "./islemler-menusu";

export interface Sekme { kod: string; ad: string; sayi: number }

/** Süzgeç durumu URL'dedir (paylaşılabilir, F5'te korunur). Değiştirince sayfa (sunucu) yeniden çizilir. */
export function useUrlFiltre() {
  const router = useRouter();
  const yol = usePathname();
  const sp = useSearchParams();
  const [bekliyor, basla] = React.useTransition();
  // Hızlı art arda süzgeç değişikliğinde (adres henüz güncellenmeden) önceki seçim kaybolmasın: bekleyen adres bir ref'te tutulur.
  const bekleyen = React.useRef<string>(sp.toString());
  React.useEffect(() => { bekleyen.current = sp.toString(); }, [sp]);
  const git = React.useCallback((degis: Record<string, string | undefined>) => {
    const p = new URLSearchParams(bekleyen.current);
    for (const [k, v] of Object.entries(degis)) { if (v) p.set(k, v); else p.delete(k); }
    p.delete("sayfa"); p.delete("daire");
    const s = p.toString();
    bekleyen.current = s;
    basla(() => router.replace(s ? `${yol}?${s}` : yol, { scroll: false }));
    gecisiTetikle();
  }, [router, yol]);
  return { git, bekliyor, sp };
}

export function ListeFiltreCubugu({ ozetler, aramaYer, arama, sekmeler, aktifSekme, bakiye, secili, seciliTemizle, islemler, eskiBilgi }: {
  ozetler: SeritOzeti[]; aramaYer: string; arama: string;
  sekmeler: Sekme[]; aktifSekme: string; bakiye: string;
  secili: number; seciliTemizle: () => void;
  islemler: Omit<IslemlerGirdi, "arama" | "bakiye" | "durum">;
  eskiBilgi?: string;
}) {
  const { git, bekliyor } = useUrlFiltre();
  const [q, setQ] = React.useState(arama);
  React.useEffect(() => { setQ(arama); }, [arama]);
  const ilk = React.useRef(true);
  React.useEffect(() => {
    if (ilk.current) { ilk.current = false; return; }
    if (q.trim() === arama) return;
    const t = setTimeout(() => git({ q: q.trim() || undefined }), 350);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const minKurus = /^MIN:(\d+)$/.exec(bakiye)?.[1];
  const [minMetin, setMinMetin] = React.useState(minKurus ? paraBicim(Number(minKurus)).replace(/\s?₺$/, "") : "");
  const [minHata, setMinHata] = React.useState(false);
  React.useEffect(() => { setMinMetin(minKurus ? paraBicim(Number(minKurus)).replace(/\s?₺$/, "") : ""); }, [minKurus]);
  function minUygula() {
    if (minMetin.trim() === "") { if (minKurus) git({ bakiye: undefined }); setMinHata(false); return; }
    const k = tutarMetniniCevir(minMetin);
    if (k === null || k <= 0) { setMinHata(true); return; }
    setMinHata(false); git({ bakiye: `MIN:${k}` });
  }

  const BAKIYE: { kod: string; ad: string }[] = [{ kod: "BORCLU", ad: "Borçlu" }, { kod: "ALACAKLI", ad: "Alacaklı" }, { kod: "BORCSUZ", ad: "Borcu olmayan" }];

  return (
    <div className={cn("transition-opacity", bekliyor && "opacity-70")} aria-busy={bekliyor} data-testid="liste-filtre">
      <UstSerit ozetler={ozetler} className="mb-2" onEk={secili > 0 ? (
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-primary/30 bg-primary-soft py-0.5 pl-2.5 pr-1 text-xs font-semibold text-primary" data-testid="secili-chip">
          {secili} seçili
          <button type="button" onClick={seciliTemizle} aria-label="Seçimi temizle" className="inline-flex size-7 items-center justify-center rounded-full hover:bg-primary/10"><X className="size-3.5" aria-hidden /></button>
        </span>
      ) : undefined}>
        <label className="relative min-w-0 flex-1 sm:max-w-64">
          <span className="sr-only">Listede ara</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={aramaYer} data-testid="liste-ara" className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm" />
        </label>
        <IslemlerMenusu {...islemler} durum={aktifSekme === "TUMU" ? undefined : aktifSekme} bakiye={bakiye || undefined} arama={arama || undefined} />
      </UstSerit>

      {sekmeler.length > 0 && <div className="mb-2 flex gap-1 overflow-x-auto border-b border-border pb-px" role="tablist" aria-label="Durum" data-testid="durum-sekmeleri">
        {sekmeler.map((s) => {
          const aktif = s.kod === aktifSekme;
          return (
            <button key={s.kod} type="button" role="tab" aria-selected={aktif} data-testid={`sekme-${s.kod}`} data-sayi={s.sayi} onClick={() => git({ sekme: s.kod === "TUMU" ? undefined : s.kod })}
              className={cn("-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors", aktif ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {s.ad}<span className={cn("rounded-full px-1.5 py-0.5 text-xs tabular-nums", aktif ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground")}>{s.sayi}</span>
            </button>
          );
        })}
      </div>}

      <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Bakiye süzgeci" data-testid="bakiye-filtre">
        <span className="text-xs font-medium text-muted-foreground">Bakiye:</span>
        {BAKIYE.map((b) => {
          const aktif = bakiye === b.kod;
          return <button key={b.kod} type="button" aria-pressed={aktif} data-testid={`bakiye-${b.kod}`} onClick={() => git({ bakiye: aktif ? undefined : b.kod })}
            className={cn("inline-flex min-h-11 items-center rounded-full border px-3.5 text-sm font-medium transition-colors", aktif ? "border-primary bg-primary-soft text-primary" : "border-border bg-card hover:bg-muted")}>{b.ad}</button>;
        })}
        <form onSubmit={(e) => { e.preventDefault(); minUygula(); }} className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border pl-3 pr-1", minKurus ? "border-primary bg-primary-soft" : "border-border bg-card", minHata && "border-danger")}>
          <label className="sr-only" htmlFor="min-borc">En az borç tutarı (₺)</label>
          <input id="min-borc" data-testid="bakiye-min" inputMode="decimal" placeholder="1.000" value={minMetin} onChange={(e) => { setMinMetin(e.target.value); setMinHata(false); }} onBlur={() => { if (minMetin.trim() !== "" || minKurus) minUygula(); }}
            aria-invalid={minHata} className="h-9 w-20 rounded-md border-0 bg-transparent px-1 text-right text-sm tabular-nums outline-none focus:bg-card" />
          <span className="text-sm">₺'den fazla borçlu</span>
          <button type="submit" className="min-h-9 rounded-full px-2.5 text-xs font-semibold text-primary hover:bg-primary/10" data-testid="bakiye-min-uygula">Uygula</button>
        </form>
        {bakiye && <button type="button" onClick={() => git({ bakiye: undefined })} className="inline-flex min-h-11 items-center px-2 text-sm text-primary underline underline-offset-2" data-testid="bakiye-temizle">Temizle</button>}
        {minHata && <span role="alert" className="text-xs text-danger">Tutarı 1.000,00 gibi yazın.</span>}
      </div>
      {eskiBilgi && <p className="mb-3 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground" data-testid="eski-bilgi">{eskiBilgi}</p>}
    </div>
  );
}
