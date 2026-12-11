"use client";
// KR-2 mobil (≤640px): tablo yerine her daire bir kart. Yapıştırma ve toplu araçlar yok; "Excel'den doldur" üst çubukta.
import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AidatKurali, KurulumSatiri } from "@/lib/veri/kurulum-v2-tipler";
import type { SatirBilgi } from "./kurulum-tablosu";
import { TURLER, metinDeger, satirKodu, type Sutun } from "./yardimcilar";

const SAYFA = 30;

function Alan({ etiket, k, r, satir, bilgi, onDeger, kilitli, mod, sinif }: { etiket: string; k: Sutun; r: number; satir: KurulumSatiri; bilgi?: SatirBilgi; onDeger: (r: number, k: Sutun, v: string) => void; kilitli?: boolean; mod?: "numeric" | "decimal" | "tel"; sinif?: string }) {
  const id = `m-${r}-${k}`;
  const hata = bilgi?.hata[k];
  const uyari = bilgi?.uyari[k];
  return (
    <div className={cn("space-y-1", sinif)}>
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">{etiket}</label>
      <Input id={id} data-testid={`kart-${r}-${k}`} value={metinDeger(satir[k])} inputMode={mod} readOnly={kilitli} aria-invalid={hata ? true : undefined}
        onChange={(e) => onDeger(r, k, e.target.value)} className={cn(hata && "border-danger bg-danger-soft", !hata && uyari && "bg-warning-soft")} />
      {(hata || uyari) && <p role={hata ? "alert" : undefined} className={cn("text-xs font-medium", hata ? "text-danger" : "text-warning-text")}>{hata ?? uyari}</p>}
    </div>
  );
}

function Secim({ etiket, k, r, satir, secenekler, onDeger, bos, sinif }: { etiket: string; k: Sutun; r: number; satir: KurulumSatiri; secenekler: string[]; onDeger: (r: number, k: Sutun, v: string) => void; bos?: string; sinif?: string }) {
  const id = `m-${r}-${k}`;
  const v = metinDeger(satir[k]);
  const norm = k.endsWith("BA") ? (v.trim().toLocaleLowerCase("tr").startsWith("b") ? "B" : v.trim().toLocaleLowerCase("tr").startsWith("a") ? "A" : v) : v;
  const liste = norm !== "" && !secenekler.includes(norm) ? [...secenekler, norm] : secenekler;
  return (
    <div className={cn("space-y-1", sinif)}>
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">{etiket}</label>
      <select id={id} data-testid={`kart-${r}-${k}`} value={norm} onChange={(e) => onDeger(r, k, e.target.value)} className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm">
        <option value="">{bos ?? ""}</option>
        {liste.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

export function KurulumKartlari({ satirlar, gorunen, bilgiler, vurgu, kural, blokAdlari, onDeger, onEkle, onSil, ilkHataSira }: {
  satirlar: KurulumSatiri[]; gorunen: number[]; bilgiler: Map<number, SatirBilgi>; vurgu: Set<number> | null; kural: AidatKurali; blokAdlari: string[];
  onDeger: (r: number, k: Sutun, v: string) => void; onEkle: (r: number) => void; onSil: (r: number) => void; ilkHataSira: number | null;
}) {
  const [adet, setAdet] = React.useState(SAYFA);
  const hataliyaGit = () => {
    if (ilkHataSira === null) return;
    const poz = gorunen.indexOf(ilkHataSira);
    if (poz < 0) return;
    setAdet((a) => Math.max(a, poz + 5));
    setTimeout(() => document.querySelector(`[data-kart="${ilkHataSira}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 60);
  };
  const liste = gorunen.slice(0, adet);
  return (
    <div className="space-y-3" data-testid="kartlar">
      {ilkHataSira !== null && <Button variant="outline" className="w-full" onClick={hataliyaGit} data-testid="hataliya-git">Hata olan satıra git</Button>}
      {liste.map((r) => {
        const s = satirlar[r]!;
        const b = bilgiler.get(r);
        const ornek = !!s.ornek;
        const dolu = (...k: Sutun[]) => k.some((x) => metinDeger(s[x]).trim() !== "");
        const malikYok = !ornek && !dolu("malikAd");
        return (
          <article key={r} data-kart={r} aria-label={satirKodu(s, r)} className={cn("rounded-[var(--radius-card)] border bg-card p-4 shadow-card", vurgu?.has(r) ? "border-accent bg-accent-soft" : "border-border", b && Object.keys(b.hata).length > 0 && "border-danger", ornek && "bg-muted/60")}>
            <header className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold">{satirKodu(s, r)} <span className="font-normal text-muted-foreground">· {metinDeger(s.tur) || "Tür yok"}</span> {ornek && <Badge tone="neutral" className="ml-1">ÖRNEK</Badge>}</h3>
              <div className="flex gap-1">
                <button type="button" onClick={() => onEkle(r)} aria-label={`${satirKodu(s, r)} altına satır ekle`} className="grid size-11 place-items-center rounded-md border border-border"><Plus className="size-4" /></button>
                {!ornek && <button type="button" onClick={() => onSil(r)} aria-label={`${satirKodu(s, r)} satırını sil`} className="grid size-11 place-items-center rounded-md border border-border text-danger"><Trash2 className="size-4" /></button>}
              </div>
            </header>
            <fieldset disabled={ornek} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Secim etiket="Blok" k="blok" r={r} satir={s} secenekler={blokAdlari} onDeger={onDeger} />
                <Alan etiket="Daire no" k="no" r={r} satir={s} bilgi={b} onDeger={onDeger} />
                <Secim etiket="Tür" k="tur" r={r} satir={s} secenekler={TURLER} onDeger={onDeger} />
                <Alan etiket="Kat" k="kat" r={r} satir={s} bilgi={b} onDeger={onDeger} />
                <Alan etiket="m²" k="m2" r={r} satir={s} bilgi={b} onDeger={onDeger} mod="decimal" />
                <Alan etiket="Arsa payı" k="pay" r={r} satir={s} bilgi={b} onDeger={onDeger} mod="numeric" />
              </div>
              <details className="rounded-lg border border-border p-3" open={dolu("malikAd", "malikTel", "malikAcilis") || undefined}>
                <summary className="flex min-h-11 cursor-pointer items-center justify-between text-sm font-semibold">Malik {malikYok ? <Badge tone="warning">Malik bilgisi girilmedi</Badge> : <span className="truncate font-normal text-muted-foreground">{metinDeger(s.malikAd)}</span>}</summary>
                <div className="mt-2 grid gap-3">
                  <Alan etiket="Ad soyad" k="malikAd" r={r} satir={s} bilgi={b} onDeger={onDeger} />
                  <Alan etiket="Telefon" k="malikTel" r={r} satir={s} bilgi={b} onDeger={onDeger} mod="tel" />
                  <div className="grid grid-cols-[1fr_5rem] gap-3">
                    <Alan etiket="Açılış bakiyesi" k="malikAcilis" r={r} satir={s} bilgi={b} onDeger={onDeger} mod="decimal" />
                    <Secim etiket="B/A" k="malikBA" r={r} satir={s} secenekler={["B", "A"]} onDeger={onDeger} bos="—" />
                  </div>
                </div>
              </details>
              <details className="rounded-lg border border-border p-3" open={dolu("kiraciAd", "kiraciTel", "kiraciAcilis") || undefined}>
                <summary className="flex min-h-11 cursor-pointer items-center justify-between text-sm font-semibold">Kiracı (varsa) <span className="truncate font-normal text-muted-foreground">{metinDeger(s.kiraciAd)}</span></summary>
                <div className="mt-2 grid gap-3">
                  <Alan etiket="Ad soyad" k="kiraciAd" r={r} satir={s} bilgi={b} onDeger={onDeger} />
                  <Alan etiket="Telefon" k="kiraciTel" r={r} satir={s} bilgi={b} onDeger={onDeger} mod="tel" />
                  <div className="grid grid-cols-[1fr_5rem] gap-3">
                    <Alan etiket="Açılış bakiyesi" k="kiraciAcilis" r={r} satir={s} bilgi={b} onDeger={onDeger} mod="decimal" />
                    <Secim etiket="B/A" k="kiraciBA" r={r} satir={s} secenekler={["B", "A"]} onDeger={onDeger} bos="—" />
                  </div>
                </div>
              </details>
              {kural === "SABIT" && <Alan etiket="Aidat istisnası (boşsa genel aidat)" k="aidatIstisna" r={r} satir={s} bilgi={b} onDeger={onDeger} mod="decimal" />}
            </fieldset>
          </article>
        );
      })}
      {gorunen.length > adet && <Button variant="outline" className="w-full" onClick={() => setAdet((a) => a + SAYFA)}>Daha fazla göster ({gorunen.length - adet} daire daha)</Button>}
      {gorunen.length === 0 && <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Henüz daire yok. “Satır ekle” ile başlayın.</p>}
    </div>
  );
}
