"use client";
// PL-K2: site detayında "Deneme sitesi" bölümü: işaret anahtarı (pilotta devre dışı) + deneme ise kırmızı tehlike bölgesi (DenemeSil).
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { DenemeSil } from "./deneme-sil";
import { denemeIsaretleAction } from "@/app/platform/site-sil-actions";

export function DenemeBolumu({ siteId, siteAd, deneme, pilot }: { siteId: string; siteAd: string; deneme: boolean; pilot: boolean }) {
  const router = useRouter();
  const [bekle, basla] = React.useTransition();
  const [sonuc, setSonuc] = React.useState<{ ok: boolean; metin: string } | null>(null);
  const degistir = () => basla(async () => { const r = await denemeIsaretleAction(siteId, !deneme); setSonuc({ ok: r.ok, metin: r.ok ? r.mesaj : r.hata }); if (r.ok) router.refresh(); });
  return (
    <div className="flex flex-col gap-4" data-testid="deneme-bolumu">
      <div className="flex items-start justify-between gap-4">
        <div className="text-sm"><p className="font-medium">Bu site bir deneme sitesi</p>
          <p className="text-muted-foreground">{pilot ? "Pilot site deneme olarak işaretlenemez ve silinemez." : "İşaretli siteler, yönetim onayıyla kalıcı silinebilir. Gerçek müşteri sitelerini işaretlemeyin."}</p></div>
        <button type="button" role="switch" aria-checked={deneme} aria-label="Deneme sitesi" data-testid="deneme-anahtar" disabled={pilot || bekle} onClick={degistir}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${deneme ? "bg-primary" : "bg-border"}`}>
          <span className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${deneme ? "translate-x-6" : "translate-x-1"}`} />
        </button>
      </div>
      {sonuc && <p role={sonuc.ok ? "status" : "alert"} data-testid="deneme-sonuc" className={`text-sm ${sonuc.ok ? "text-success-text" : "text-danger"}`}>{sonuc.metin}</p>}
      {deneme && !pilot && (
        <div className="rounded-xl border-2 border-red-300 bg-danger-soft p-4" data-testid="tehlike-bolgesi">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-danger"><AlertTriangle className="size-4" aria-hidden />Tehlike bölgesi</h3>
          <DenemeSil siteId={siteId} siteAd={siteAd} bitti={() => window.location.assign("/platform/siteler")} />
        </div>
      )}
    </div>
  );
}
