"use client";
import * as React from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { paraBicim } from "@/lib/format";

/**
 * UI-1 ortak bildirim (toast). Her yerden `bildir({...})`; kabukta tek `BildirimSaglayici` çizer.
 * Metin kalıbı: ne oldu · nesne · tutar · bağlantı. Hata: ne oldu + neden + ne yapılır (genel "İşlemde hata oluştu" yasak).
 * "Geri al" YALNIZ sistemin gerçekten ters fiş / İPTAL verdiği eylemlerde (ör. tahsilat iptali) ve ilgili izin varken verilir.
 * Sağ alt (mobilde alt orta), aynı anda en çok 3, 5 sn (geri al varsa 8 sn; hata kapanmaz). Açık bir katman varsa onun içinde çizilir
 * (modal <dialog> arkasındaki sayfa tıklanamaz; bildirim üstte kalmalı).
 */
export interface BildirimGirdi {
  tur?: "basari" | "hata" | "bilgi";
  /** Ne oldu: "Tahsilat işlendi". */
  baslik: string;
  /** Nesne: "B-15 · Makbuz 2026-000259". */
  nesne?: string;
  tutarKurus?: number;
  /** Hata: neden ve ne yapılır. */
  aciklama?: string;
  baglanti?: { href: string; etiket: string; yeniSekme?: boolean };
  geriAl?: { etiket?: string; calistir: () => Promise<{ ok: true } | { ok: false; hata: string }> };
  testid?: string;
}
interface Kayit extends BildirimGirdi { id: number }

const dinleyiciler = new Set<(g: Kayit) => void>();
let sayac = 0;
/** Bildirim göster. İstemci bileşenlerinden çağrılır. */
export function bildir(g: BildirimGirdi) {
  const k: Kayit = { ...g, id: ++sayac };
  dinleyiciler.forEach((d) => d(k));
}

function enUstKatman(): HTMLElement {
  const acik = document.querySelectorAll<HTMLDialogElement>("dialog[open]");
  // En üstteki modal: açık olanların sonuncusu (iç içe onay penceresi varsa o).
  return (acik.length ? acik[acik.length - 1]! : document.body) as HTMLElement;
}

export function BildirimSaglayici() {
  const [liste, setListe] = React.useState<Kayit[]>([]);
  const [hedef, setHedef] = React.useState<HTMLElement | null>(null);
  React.useEffect(() => {
    const d = (g: Kayit) => setListe((o) => [...o, g].slice(-3));
    dinleyiciler.add(d);
    return () => { dinleyiciler.delete(d); };
  }, []);
  const kapat = React.useCallback((id: number) => setListe((o) => o.filter((x) => x.id !== id)), []);
  // Hedef: açık modal varsa içi, yoksa body. Katman açılıp kapandıkça güncellenir.
  React.useEffect(() => {
    if (liste.length === 0) { setHedef(null); return; }
    const guncelle = () => setHedef((o) => { const y = enUstKatman(); return o === y ? o : y; });
    guncelle();
    const t = setInterval(guncelle, 150);
    document.addEventListener("close", guncelle, true);
    return () => { clearInterval(t); document.removeEventListener("close", guncelle, true); };
  }, [liste.length]);
  if (liste.length === 0 || !hedef) return null;
  return createPortal(
    <div role="region" aria-label="Bildirimler" data-testid="bildirim-alani" className="pointer-events-none fixed inset-x-3 bottom-3 z-[100] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:items-end">
      {liste.map((b) => <Kutu key={b.id} b={b} kapat={() => kapat(b.id)} />)}
    </div>,
    hedef,
  );
}

function Kutu({ b, kapat }: { b: Kayit; kapat: () => void }) {
  const tur = b.tur ?? "basari";
  const [durus, setDurus] = React.useState(false);
  const [bekliyor, basla] = React.useTransition();
  const [sonuc, setSonuc] = React.useState<string | null>(null);
  const sure = tur === "hata" ? 0 : b.geriAl ? 8000 : 5000;
  React.useEffect(() => {
    if (!sure || durus || bekliyor) return;
    const t = setTimeout(kapat, sure);
    return () => clearTimeout(t);
  }, [sure, durus, bekliyor, kapat]);
  const Ikon = tur === "hata" ? AlertCircle : tur === "bilgi" ? Info : CheckCircle2;
  return (
    <div
      role={tur === "hata" ? "alert" : "status"} data-testid={b.testid ?? "bildirim"} data-tur={tur}
      onMouseEnter={() => setDurus(true)} onMouseLeave={() => setDurus(false)} onFocus={() => setDurus(true)} onBlur={() => setDurus(false)}
      className={cn("bildirim-kutu pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-katman border bg-card p-3.5 text-sm shadow-yukseltilmis", tur === "hata" ? "border-danger/50" : tur === "basari" ? "border-success/40" : "border-border")}
    >
      <Ikon className={cn("mt-0.5 size-5 shrink-0", tur === "hata" ? "text-danger" : tur === "basari" ? "text-success-text" : "text-primary")} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">
          {b.baslik}
          {b.nesne && <span className="font-normal text-muted-foreground"> · {b.nesne}</span>}
          {typeof b.tutarKurus === "number" && <span className="font-medium tabular-nums"> · {paraBicim(b.tutarKurus)}</span>}
        </p>
        {b.aciklama && <p className="mt-0.5 text-muted-foreground">{b.aciklama}</p>}
        {sonuc && <p className="mt-1 text-danger" role="alert">{sonuc}</p>}
        {(b.baglanti || b.geriAl) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-1 gap-y-0.5">
            {b.baglanti && (
              b.baglanti.yeniSekme
                ? <a href={b.baglanti.href} target="_blank" rel="noopener" data-testid="bildirim-baglanti" className="-ml-2 inline-flex min-h-11 items-center rounded-kontrol px-2 font-medium text-primary hover:underline">{b.baglanti.etiket}</a>
                : <Link href={b.baglanti.href} prefetch={false} data-testid="bildirim-baglanti" className="-ml-2 inline-flex min-h-11 items-center rounded-kontrol px-2 font-medium text-primary hover:underline">{b.baglanti.etiket}</Link>
            )}
            {b.geriAl && (
              <button type="button" disabled={bekliyor} data-testid="bildirim-geri-al"
                onClick={() => basla(async () => { const r = await b.geriAl!.calistir(); if (r.ok) kapat(); else setSonuc(r.hata); })}
                className="inline-flex min-h-11 items-center rounded-kontrol px-2 font-medium text-primary hover:underline disabled:opacity-50">{bekliyor ? "Geri alınıyor…" : (b.geriAl.etiket ?? "Geri al")}</button>
            )}
          </div>
        )}
      </div>
      <button type="button" onClick={kapat} aria-label="Bildirimi gizle" className="-mr-1.5 -mt-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-kontrol text-muted-foreground hover:bg-muted"><X className="size-4" aria-hidden /></button>
    </div>
  );
}
