"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { demoSifirla } from "@/lib/veri/genel-kurul-actions";
import type { GenelKurulEkranVeri } from "@/lib/veri/genel-kurul-ekran";
import { AdimBelgeler } from "./adim-belgeler";
import { AdimHazirlik } from "./adim-hazirlik";
import { AdimHazirun } from "./adim-hazirun";
import { AdimOylama } from "./adim-oylama";
import { Bildirim } from "./ortak";

const ADIMLAR = ["Hazırlık", "Hazirun", "Oylama", "Belgeler"] as const;

export interface Haber { ok: boolean; mesaj: string }

export function Sihirbaz({ veri }: { veri: GenelKurulEkranVeri }) {
  const router = useRouter();
  const [adim, setAdim] = React.useState(0);
  const [haber, setHaber] = React.useState<Haber | null>(null);
  const [bekliyor, basla] = React.useTransition();

  /** Sunucu işlemini çalıştırır, sonucu bildirir, ekranı yeniler. */
  function calistir(is: () => Promise<{ ok: boolean; hata?: string; mesaj?: string }>, basariMesaji?: string) {
    basla(async () => {
      try {
        const s = await is();
        setHaber({ ok: s.ok, mesaj: s.ok ? (s.mesaj ?? basariMesaji ?? "Kaydedildi.") : (s.hata ?? "İşlem tamamlanamadı.") });
        sonraYenile(router);
      } catch {
        setHaber({ ok: false, mesaj: "İşlem tamamlanamadı. Hiçbir şey kaydedilmedi; tekrar deneyin." });
      }
    });
  }

  function git(n: number) { setAdim(n); setHaber(null); }
  const ortak = { veri, bekliyor, calistir };

  return (
    <div>
      <nav aria-label="Genel kurul adımları" className="mb-6">
        <ol className="grid grid-cols-4 gap-2">
          {ADIMLAR.map((ad, i) => {
            const aktif = i === adim;
            const gecti = i < adim;
            return (
              <li key={ad}>
                <button type="button" onClick={() => git(i)} aria-current={aktif ? "step" : undefined} data-testid={`adim-${i + 1}`}
                  className={`flex min-h-14 w-full flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors sm:flex-row sm:items-center sm:gap-3 sm:p-3 ${aktif ? "border-primary bg-primary-soft" : "border-border bg-card hover:bg-muted"}`}>
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold ${aktif ? "bg-primary text-primary-foreground" : gecti ? "bg-success text-white" : "bg-muted text-muted-foreground"}`}>
                    {gecti ? <Check className="size-4" aria-hidden /> : i + 1}
                  </span>
                  <span className={`text-sm font-medium ${aktif ? "text-primary" : "text-foreground"}`}>{ad}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {veri.gk5.bilgiAmacliSerit && (
        <div role="note" data-testid="bilgi-amacli-serit" className="mb-4 flex gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm font-medium text-warning-text">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{veri.gk5.bilgiAmacliSerit}
        </div>
      )}

      {haber && <Bildirim ok={haber.ok} mesaj={haber.mesaj} />}

      {adim === 0 && <AdimHazirlik {...ortak} />}
      {adim === 1 && <AdimHazirun {...ortak} setHaber={setHaber} />}
      {adim === 2 && <AdimOylama {...ortak} />}
      {adim === 3 && <AdimBelgeler {...ortak} />}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <div className="flex gap-2">
          <Button variant="outline" disabled={adim === 0} onClick={() => git(adim - 1)}><ArrowLeft /> Geri</Button>
          <Button disabled={adim === ADIMLAR.length - 1} onClick={() => git(adim + 1)} data-testid="ileri">İleri <ArrowRight /></Button>
        </div>
        {veri.demoMode && (
          <Button variant="ghost" size="sm" disabled={bekliyor} onClick={() => calistir(demoSifirla, "Demo verisi sıfırlandı.")}>
            <RotateCcw /> Demo verisini sıfırla
          </Button>
        )}
      </div>
    </div>
  );
}

export interface AdimProps {
  veri: GenelKurulEkranVeri;
  bekliyor: boolean;
  calistir: (is: () => Promise<{ ok: boolean; hata?: string; mesaj?: string }>, basariMesaji?: string) => void;
}
