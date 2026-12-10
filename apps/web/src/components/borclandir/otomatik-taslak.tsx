"use client";
import * as React from "react";
import { FileClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { otomatikTaslakAyarla } from "@/lib/veri/borclandirma-actions";
import { ayBicim } from "@/lib/format";

/** BR-3: bu ayın otomatik aidat taslağı hazırsa uyarı kartı. Tahakkuk yazılmamıştır; onay "Bekleyen taslaklar" sekmesindedir. */
export function OtomatikTaslakKarti({ taslak, onKontrol }: { taslak: { islemId: string; ad: string; donem: string }; onKontrol: () => void }) {
  return (
    <div role="status" data-testid="otomatik-taslak-karti" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-accent/40 bg-accent-soft p-4">
      <p className="flex items-start gap-2 text-sm">
        <FileClock className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span><strong>Bu ayın aidat taslağı hazır</strong> ({ayBicim(taslak.donem)}). Kontrol edip onaylayın; onaylamadıkça kimseye borç yazılmaz.</span>
      </p>
      <Button variant="outline" onClick={onKontrol} data-testid="otomatik-taslak-kontrol">Taslağı kontrol et</Button>
    </div>
  );
}

/** BR-3: aylık otomatik taslak anahtarı (küçük). */
export function OtomatikTaslakAnahtari({ acik }: { acik: boolean }) {
  const [deger, setDeger] = React.useState(acik);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  function degistir(yeni: boolean) {
    setHata(null);
    basla(async () => {
      const s = await otomatikTaslakAyarla(yeni);
      if (!s.ok) { setHata(s.hata); return; }
      setDeger(s.acik);
    });
  }
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm" data-testid="otomatik-taslak-ayar">
      <label className="flex items-center gap-2">
        <input type="checkbox" role="switch" checked={deger} disabled={bekliyor} onChange={(e) => degistir(e.target.checked)} data-testid="otomatik-taslak-anahtar" className="size-4" />
        Her ay aidat taslağını otomatik hazırla
      </label>
      <span className="text-muted-foreground">Yalnız taslak hazırlanır; siz onaylamadan borç yazılmaz.</span>
      {hata && <span role="alert" className="font-medium text-danger">{hata}</span>}
    </div>
  );
}
