"use client";
// KR-2: Excel benzeri kurulum ızgarası. Yeni paket yok: basit pencereleme (yalnız görünen satırlar çizilir), 2.000 satıra kadar akıcı.
import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AidatKurali, KurulumSatiri } from "@/lib/veri/kurulum-v2-tipler";
import { SUTUNLAR, SUTUN_INDEKS, TURLER, metinDeger, satirKodu, type Sutun } from "./yardimcilar";

const SATIR_Y = 44;
const GORUNUR_Y = 520;
const EYLEM_W = 92;
const SIRA_W = 48;
const TOPLAM_W = SIRA_W + EYLEM_W + SUTUNLAR.reduce((t, s) => t + s.w, 0);

export interface SatirBilgi { hata: Partial<Record<Sutun, string>>; uyari: Partial<Record<Sutun, string>>; anahtar: string }

interface SatirProps {
  satir: KurulumSatiri; r: number; bilgi: SatirBilgi | undefined; vurgulu: boolean; kural: AidatKurali; blokAdlari: string[];
  onDeger: (r: number, k: Sutun, v: string) => void; onEkle: (r: number) => void; onSil: (r: number) => void;
}

const SatirBileseni = React.memo(function SatirBileseni({ satir, r, bilgi, vurgulu, kural, blokAdlari, onDeger, onEkle, onSil }: SatirProps) {
  const ornek = !!satir.ornek;
  const kod = satirKodu(satir, r);
  return (
    <div role="row" aria-rowindex={r + 2} data-satir={r} data-ornek={ornek ? "1" : undefined} style={{ height: SATIR_Y, width: TOPLAM_W }}
      className={cn("flex border-b border-border", ornek ? "bg-muted/60 text-muted-foreground" : vurgulu ? "bg-accent-soft" : "bg-card")}>
      <div role="gridcell" style={{ width: SIRA_W }} className="flex shrink-0 items-center justify-center border-r border-border text-xs tabular-nums text-muted-foreground">
        {ornek ? <span className="rounded bg-muted px-1 text-[10px] font-semibold tracking-wide" title="Örnek satır: kurulumda atlanır">ÖRNEK</span> : r + 1}
      </div>
      {SUTUNLAR.map((s, c) => {
        const hata = bilgi?.hata[s.k];
        const uyari = bilgi?.uyari[s.k];
        const kilitli = ornek || (s.k === "aidatIstisna" && kural !== "SABIT");
        const deger = metinDeger(satir[s.k]);
        const ortak = {
          "data-r": r, "data-c": c, "data-testid": `hucre-${r}-${s.k}`, "aria-label": `${kod} ${s.ad}`,
          "aria-invalid": hata ? true : undefined, title: hata ?? uyari ?? (kilitli && !ornek ? "Yalnız sabit aidatta kullanılır" : undefined),
        } as const;
        const sinif = cn(
          "h-full w-full min-w-0 bg-transparent px-2 text-sm outline-none focus:bg-primary-soft focus:ring-2 focus:ring-inset focus:ring-ring disabled:opacity-60",
          s.sag && "text-right tabular-nums",
        );
        let girdi: React.ReactNode;
        if (s.tur === "metin") {
          girdi = <input {...ortak} className={sinif} value={deger} readOnly={kilitli} inputMode={s.inputMode} autoComplete="off" onChange={(e) => onDeger(r, s.k, e.target.value)} />;
        } else {
          const secenekler = s.tur === "blok" ? blokAdlari : s.tur === "tur" ? TURLER : ["B", "A"];
          const norm = s.tur === "ba" ? (deger.trim().toLocaleLowerCase("tr").startsWith("b") ? "B" : deger.trim().toLocaleLowerCase("tr").startsWith("a") ? "A" : deger) : deger;
          const liste = norm !== "" && !secenekler.includes(norm) ? [...secenekler, norm] : secenekler;
          girdi = (
            <select {...ortak} className={cn(sinif, "cursor-pointer")} value={norm} disabled={ornek} onChange={(e) => onDeger(r, s.k, e.target.value)}>
              <option value="">{s.tur === "ba" ? "—" : ""}</option>
              {liste.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          );
        }
        return (
          <div key={s.k} role="gridcell" style={{ width: s.w }} className={cn("relative shrink-0 border-r border-border", hata ? "bg-danger-soft shadow-[inset_0_0_0_2px_var(--color-danger)]" : uyari ? "bg-warning-soft" : "")}>
            {girdi}
          </div>
        );
      })}
      <div role="gridcell" style={{ width: EYLEM_W }} className="flex shrink-0 items-center justify-center gap-0.5">
        <button type="button" onClick={() => onEkle(r)} aria-label={`${kod} altına satır ekle`} title="Altına satır ekle" className="grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"><Plus className="size-4" /></button>
        {!ornek && <button type="button" onClick={() => onSil(r)} aria-label={`${kod} satırını sil`} title="Satırı sil" data-testid={`satir-sil-${r}`} className="grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-danger-soft hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"><Trash2 className="size-4" /></button>}
      </div>
    </div>
  );
}, (a, b) => a.satir === b.satir && a.r === b.r && a.bilgi?.anahtar === b.bilgi?.anahtar && a.vurgulu === b.vurgulu && a.kural === b.kural && a.blokAdlari === b.blokAdlari && a.onDeger === b.onDeger);

export interface TabloKancasi { git: (r: number, k: Sutun) => void }

export function KurulumTablosu({ satirlar, gorunen, bilgiler, vurgu, kural, blokAdlari, onDeger, onEkle, onSil, onYapistir, onAktif, kanca }: {
  satirlar: KurulumSatiri[]; gorunen: number[]; bilgiler: Map<number, SatirBilgi>; vurgu: Set<number> | null; kural: AidatKurali; blokAdlari: string[];
  onDeger: (r: number, k: Sutun, v: string) => void; onEkle: (r: number) => void; onSil: (r: number) => void;
  onYapistir: (r: number, c: number, metin: string) => void; onAktif: (a: { r: number; k: Sutun } | null) => void;
  kanca: React.MutableRefObject<TabloKancasi | null>;
}) {
  const kap = React.useRef<HTMLDivElement>(null);
  const [ust, setUst] = React.useState(0);
  const tumu = gorunen.length <= 100;
  const bas = tumu ? 0 : Math.max(0, Math.floor(ust / SATIR_Y) - 12);
  const son = tumu ? gorunen.length : Math.min(gorunen.length, bas + Math.ceil(GORUNUR_Y / SATIR_Y) + 26);
  const siraya = React.useRef(gorunen); siraya.current = gorunen;

  const git = React.useCallback((r: number, k: Sutun) => {
    const pozisyon = siraya.current.indexOf(r);
    if (pozisyon < 0) return;
    const el = kap.current;
    if (!el) return;
    const dene = (kalan: number) => {
      const h = el.querySelector<HTMLElement>(`[data-r="${r}"][data-c="${SUTUN_INDEKS[k]}"]`);
      if (h) { h.focus(); if (h instanceof HTMLInputElement) h.select(); h.scrollIntoView({ block: "nearest", inline: "nearest" }); return; }
      if (kalan > 0) setTimeout(() => dene(kalan - 1), 40);
    };
    const y = pozisyon * SATIR_Y;
    if (y < el.scrollTop || y > el.scrollTop + GORUNUR_Y - 2 * SATIR_Y) el.scrollTop = Math.max(0, y - 2 * SATIR_Y);
    dene(8);
  }, []);
  React.useEffect(() => { kanca.current = { git }; return () => { kanca.current = null; }; }, [git, kanca]);

  // Yapıştırma: yalnız ızgara içindeki odak için; çok hücreli (TSV) ise devralınır, tek değerde tarayıcı davranışı kalır.
  React.useEffect(() => {
    const dinle = (e: ClipboardEvent) => {
      const hedef = e.target as HTMLElement | null;
      if (!hedef || !kap.current?.contains(hedef) || hedef.dataset.r === undefined) return;
      const metin = e.clipboardData?.getData("text/plain") ?? "";
      if (!/\t|\n/.test(metin.replace(/\r?\n$/, ""))) return;
      e.preventDefault();
      onYapistir(Number(hedef.dataset.r), Number(hedef.dataset.c), metin);
    };
    document.addEventListener("paste", dinle);
    return () => document.removeEventListener("paste", dinle);
  }, [onYapistir]);

  function tus(e: React.KeyboardEvent<HTMLDivElement>) {
    const el = e.target as HTMLInputElement | HTMLSelectElement;
    if (el.dataset?.r === undefined) return;
    const r = Number(el.dataset.r), c = Number(el.dataset.c);
    const sec = el.tagName === "SELECT";
    const pozisyon = siraya.current.indexOf(r);
    let hp = pozisyon, hc = c;
    switch (e.key) {
      case "Enter": hp += e.shiftKey ? -1 : 1; break;
      case "ArrowDown": if (sec) return; hp += 1; break;
      case "ArrowUp": if (sec) return; hp -= 1; break;
      case "ArrowRight": { if (!sec) { const i = el as HTMLInputElement; if (i.selectionStart !== i.value.length || i.selectionEnd !== i.value.length) return; } hc += 1; break; }
      case "ArrowLeft": { if (!sec) { const i = el as HTMLInputElement; if (i.selectionStart !== 0 || i.selectionEnd !== 0) return; } hc -= 1; break; }
      default: return;
    }
    const hedefSatir = siraya.current[hp];
    const hedefSutun = SUTUNLAR[hc];
    if (hedefSatir === undefined || !hedefSutun) return;
    e.preventDefault();
    git(hedefSatir, hedefSutun.k);
  }

  return (
    <div
      ref={kap}
      role="grid" aria-label="Kurulum tablosu" aria-rowcount={satirlar.length + 1} aria-colcount={SUTUNLAR.length + 2} data-testid="tablo"
      style={{ maxHeight: GORUNUR_Y }}
      className="relative overflow-auto rounded-lg border border-border bg-card"
      onScroll={(e) => { if (!tumu) setUst((e.target as HTMLDivElement).scrollTop); }}
      onKeyDown={tus}
      onFocus={(e) => { const t = e.target as HTMLElement; if (t.dataset?.r !== undefined) onAktif({ r: Number(t.dataset.r), k: SUTUNLAR[Number(t.dataset.c)]!.k }); }}
    >
      <div role="row" aria-rowindex={1} style={{ width: TOPLAM_W, height: 40 }} className="sticky top-0 z-10 flex border-b border-border bg-muted text-xs font-semibold text-muted-foreground">
        <div role="columnheader" style={{ width: SIRA_W }} className="flex shrink-0 items-center justify-center border-r border-border">#</div>
        {SUTUNLAR.map((s) => (
          <div key={s.k} role="columnheader" style={{ width: s.w }} title={s.ad} className={cn("flex shrink-0 items-center border-r border-border px-2", s.sag && "justify-end")}>
            <span className="truncate">{s.kisa}</span>
          </div>
        ))}
        <div role="columnheader" style={{ width: EYLEM_W }} className="flex shrink-0 items-center justify-center"><span className="sr-only">Satır işlemleri</span></div>
      </div>
      <div style={{ height: bas * SATIR_Y }} aria-hidden />
      {gorunen.slice(bas, son).map((r) => (
        <SatirBileseni key={r} satir={satirlar[r]!} r={r} bilgi={bilgiler.get(r)} vurgulu={!!vurgu?.has(r)} kural={kural} blokAdlari={blokAdlari} onDeger={onDeger} onEkle={onEkle} onSil={onSil} />
      ))}
      <div style={{ height: Math.max(0, gorunen.length - son) * SATIR_Y }} aria-hidden />
      {gorunen.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Gösterilecek satır yok.</p>}
    </div>
  );
}
