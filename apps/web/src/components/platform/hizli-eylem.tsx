"use client";
// PL-G: liste satırından askıya al / yeniden aç. Neden zorunlu (sunucu da doğrular); sonuç satır içinde gösterilir.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PauseCircle, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { askiyaAlAction, yenidenAcAction } from "@/app/platform/actions";

export function HizliEylem({ siteId, durum }: { siteId: string; durum: string | null }) {
  const router = useRouter();
  const [acik, setAcik] = useState(false);
  const [neden, setNeden] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekle, basla] = useTransition();
  if (!durum) return null;
  const askida = durum === "ASKIDA" || durum === "IPTAL";
  const gonder = () => basla(async () => {
    const r = await (askida ? yenidenAcAction(siteId, neden) : askiyaAlAction(siteId, neden));
    if (r.ok) { setAcik(false); setNeden(""); setHata(null); router.refresh(); } else setHata(r.hata);
  });
  if (!acik) {
    return <Button variant="ghost" size="sm" onClick={() => setAcik(true)} data-testid="hizli-ac">{askida ? <PlayCircle className="size-4" aria-hidden /> : <PauseCircle className="size-4" aria-hidden />}{askida ? "Yeniden aç" : "Askıya al"}</Button>;
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-2" role="group" aria-label={askida ? "Yeniden açma nedeni" : "Askıya alma nedeni"}>
      <input value={neden} onChange={(e) => setNeden(e.target.value)} placeholder="Neden (zorunlu)" aria-label="Neden" autoFocus
        className="h-11 w-full min-w-48 rounded-lg border border-border bg-card px-3 text-sm" />
      <div className="flex gap-2">
        <Button size="sm" variant={askida ? "default" : "outline"} disabled={bekle} onClick={gonder}>{askida ? "Aç" : "Askıya al"}</Button>
        <Button size="sm" variant="ghost" onClick={() => { setAcik(false); setHata(null); }}>Vazgeç</Button>
      </div>
      {hata && <p role="alert" className="text-xs text-danger">{hata}</p>}
    </div>
  );
}
