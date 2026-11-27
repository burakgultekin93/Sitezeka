"use client";
import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { OlayDurumu } from "@sitezeka/takvim";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ayBicim, tarihBicim } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DURUM, DurumRozet } from "./durum";

const GUNLER = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const kaydir = (ay: string, n: number) => {
  const [y, m] = ay.split("-").map(Number) as [number, number];
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
};

/** Masaüstü/tablet: ay ızgarası. Mobil: gün sırasıyla liste. */
export function AyGorunumu({ olaylar, baslangicAy, ilkAy, sonAy, bugun }: { olaylar: OlayDurumu[]; baslangicAy: string; ilkAy: string; sonAy: string; bugun: string }) {
  const [ay, setAy] = React.useState(baslangicAy);
  const buAy = olaylar.filter((o) => o.donem === ay).sort((a, b) => a.vade.localeCompare(b.vade) || a.ad.localeCompare(b.ad, "tr"));
  const [y, m] = ay.split("-").map(Number) as [number, number];
  const gunSayisi = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const bosluk = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Pazartesi = 0
  const hucre = Array.from({ length: Math.ceil((bosluk + gunSayisi) / 7) * 7 }, (_, i) => i - bosluk + 1);

  return (
    <section aria-label="Ay görünümü">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold" aria-live="polite" data-testid="ay-baslik">{ayBicim(ay)}</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" aria-label="Önceki ay" disabled={ay <= ilkAy} onClick={() => setAy(kaydir(ay, -1))}><ChevronLeft /></Button>
          {ay !== baslangicAy && <Button variant="outline" onClick={() => setAy(baslangicAy)}>Bu ay</Button>}
          <Button variant="outline" size="icon" aria-label="Sonraki ay" disabled={ay >= sonAy} onClick={() => setAy(kaydir(ay, 1))}><ChevronRight /></Button>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-2" aria-label="Renk anlamları">
        {(Object.keys(DURUM) as (keyof typeof DURUM)[]).map((d) => <DurumRozet key={d} durum={d} />)}
      </div>

      {buAy.length === 0 ? (
        <Card className="px-6 py-10 text-center text-sm text-muted-foreground">Bu ay için takip edilen bir iş yok.</Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block" data-testid="ay-izgara">
            <div className="grid grid-cols-7 border-b border-border bg-muted text-center text-xs font-semibold text-muted-foreground">
              {GUNLER.map((g) => <div key={g} className="py-2">{g}</div>)}
            </div>
            <div className="grid grid-cols-[repeat(7,minmax(0,1fr))]">
              {hucre.map((g, i) => {
                const gecerli = g >= 1 && g <= gunSayisi;
                const tarih = `${ay}-${String(g).padStart(2, "0")}`;
                const gunOlaylari = gecerli ? buAy.filter((o) => o.vade === tarih) : [];
                return (
                  <div key={i} className={cn("min-h-24 min-w-0 overflow-hidden border-b border-r border-border p-1.5", !gecerli && "bg-muted/40", tarih === bugun && "bg-primary-soft")}>
                    {gecerli && <div className={cn("mb-1 text-xs tabular-nums text-muted-foreground", tarih === bugun && "font-bold text-primary")}>{g}</div>}
                    <div className="grid gap-1">
                      {gunOlaylari.map((o) => {
                        const Ikon = DURUM[o.durum].ikon;
                        return (
                          <div key={o.yukumlulukId + o.donem} title={`${o.ad} · ${DURUM[o.durum].ad}`}
                            className={cn("flex items-center gap-1 rounded border px-1.5 py-1 text-xs font-medium leading-tight", DURUM[o.durum].sinif)}>
                            <Ikon className="size-3 shrink-0" aria-hidden />
                            <span className="truncate">{o.ad}</span>
                            <span className="sr-only"> {DURUM[o.durum].ad}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <ul className="grid gap-2 md:hidden" data-testid="ay-liste">
            {buAy.map((o) => (
              <li key={o.yukumlulukId + o.donem} className={cn("flex items-center gap-3 rounded-lg border p-3", DURUM[o.durum].sinif)}>
                <span className="w-14 shrink-0 text-center text-xs font-semibold tabular-nums">{tarihBicim(o.vade).slice(0, 5)}</span>
                <span className="min-w-0 flex-1 text-sm font-medium">{o.ad}</span>
                <DurumRozet durum={o.durum} className="bg-card" />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
