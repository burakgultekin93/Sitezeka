"use client";
// PL-K2: platform eylemleri için onay penceresi. Neden isteğe bağlı; "son yönetici" uyarısında "Yine de yap" (zorla) sunar.
import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pencere } from "@/components/ui/pencere";
import type { KullaniciEylemSonuc } from "@/app/platform/kullanici-actions";

export interface EylemSecenek { neden?: string; zorla?: boolean }

export function EylemPenceresi({ acik, kapat, baslik, aciklama, dugme, calistir, tamam, children, testid }: {
  acik: boolean; kapat: () => void; baslik: string; aciklama?: React.ReactNode; dugme: string;
  calistir: (s: EylemSecenek) => Promise<KullaniciEylemSonuc>; tamam: (r: Extract<KullaniciEylemSonuc, { ok: true }>) => void; children?: React.ReactNode; testid?: string;
}) {
  const [neden, setNeden] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [uyari, setUyari] = React.useState(false);
  const [bekle, basla] = React.useTransition();
  const gonder = (zorla: boolean) => basla(async () => {
    const r = await calistir({ neden: neden.trim() || undefined, ...(zorla ? { zorla: true } : {}) });
    if (r.ok) { setNeden(""); setHata(null); setUyari(false); tamam(r); return; }
    setHata(r.hata); setUyari(!!r.uyari);
  });
  const kapatTemiz = () => { setHata(null); setUyari(false); setNeden(""); kapat(); };
  return (
    <Pencere acik={acik} kapat={kapatTemiz} baslik={baslik} testid={testid}>
      <form className="mt-3 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); gonder(false); }}>
        {aciklama && <div className="text-sm text-muted-foreground">{aciklama}</div>}
        {children}
        <label className="flex flex-col gap-1 text-sm font-medium">Neden (isteğe bağlı)
          <input value={neden} onChange={(e) => setNeden(e.target.value)} maxLength={300} data-testid="eylem-neden" className="h-11 rounded-lg border border-border bg-card px-3 text-sm font-normal" placeholder="Boş bırakılırsa “Platform yönetimi” yazılır" />
        </label>
        {hata && (
          <div role="alert" data-testid="eylem-hata" className={`flex items-start gap-2 rounded-lg p-3 text-sm ${uyari ? "bg-warning-soft text-warning-text" : "bg-danger-soft text-danger"}`}>
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /><span>{hata}</span>
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={kapatTemiz}>Vazgeç</Button>
          {uyari ? <Button type="button" variant="accent" disabled={bekle} onClick={() => gonder(true)} data-testid="eylem-zorla">Yine de yap</Button>
            : <Button type="submit" disabled={bekle} data-testid="eylem-onay">{bekle ? "Yapılıyor…" : dugme}</Button>}
        </div>
      </form>
    </Pencere>
  );
}
