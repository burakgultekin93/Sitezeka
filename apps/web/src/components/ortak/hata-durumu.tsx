"use client";
import { AlertTriangle, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Ortak hata durumu. Nedensiz genel metin ("İşlemde hata oluştu") YASAK: üç parça zorunludur.
 *  ne      : ne olamadı ("Borç dökümü okunamadı")
 *  neden   : neden (sunucunun verdiği mesaj ya da bilinen sebep)
 *  yapilacak: kullanıcı ne yapsın ("Yeniden deneyin; sürerse sayfayı yenileyin.")
 */
export function HataDurumu({ ne, neden, yapilacak = "Yeniden deneyin; sürerse sayfayı yenileyin.", yenidenDene, kucuk, className, testid = "hata-durumu" }: {
  ne: string; neden: string; yapilacak?: string; yenidenDene?: () => void; kucuk?: boolean; className?: string; testid?: string;
}) {
  return (
    <div role="alert" data-testid={testid} className={cn("flex items-start gap-3 rounded-[var(--radius-card)] border border-warning/40 bg-warning-soft text-warning-text", kucuk ? "p-3" : "p-5", className)}>
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{ne}</p>
        <p className="mt-0.5 text-sm">{neden} {yapilacak}</p>
        {yenidenDene && (
          <button type="button" onClick={yenidenDene} data-testid="hata-yeniden-dene" className="mt-2 inline-flex h-11 items-center gap-2 rounded-lg border border-warning/50 bg-card px-4 text-sm font-medium text-foreground hover:bg-muted"><RotateCw className="size-4" aria-hidden /> Yeniden dene</button>
        )}
      </div>
    </div>
  );
}
