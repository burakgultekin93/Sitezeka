"use client";
// PL-SIL: deneme sitesini kalıcı silme formu (en sade). Site adını birebir yazmadan düğme açılmaz; sunucu ayrıca doğrular.
import * as React from "react";
import { denemeSiteSilAction } from "@/app/platform/site-sil-actions";

export function DenemeSil({ siteId, siteAd, bitti }: { siteId: string; siteAd: string; bitti?: () => void }) {
  const [ad, setAd] = React.useState("");
  const [sonuc, setSonuc] = React.useState<{ ok: boolean; metin: string } | null>(null);
  const [bekliyor, basla] = React.useTransition();
  return (
    <form data-testid="deneme-sil-formu" className="space-y-2" onSubmit={(e) => {
      e.preventDefault();
      basla(async () => { const r = await denemeSiteSilAction(siteId, ad); setSonuc({ ok: r.ok, metin: r.ok ? r.mesaj : r.hata }); if (r.ok) bitti?.(); });
    }}>
      <p className="text-sm">Bu işlem <strong>geri alınamaz</strong>: sitenin tüm kayıtları silinir (öncesinde sunucuda yedek alınır). Onaylamak için site adını yazın: <strong>{siteAd}</strong></p>
      <label htmlFor="deneme-sil-ad" className="sr-only">Site adı</label>
      <input id="deneme-sil-ad" data-testid="deneme-sil-ad" value={ad} onChange={(e) => setAd(e.target.value)} autoComplete="off" className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm" />
      <button type="submit" data-testid="deneme-sil-dugme" disabled={bekliyor || ad !== siteAd} className="h-11 rounded-lg bg-red-600 px-4 text-sm font-medium text-white disabled:opacity-50">{bekliyor ? "Siliniyor…" : "Siteyi kalıcı sil"}</button>
      {sonuc && <p role={sonuc.ok ? "status" : "alert"} data-testid="deneme-sil-sonuc" className="text-sm">{sonuc.metin}</p>}
    </form>
  );
}
