"use client";

import { TarihAlani } from "@/components/ui/tarih-alani";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { odemeBildir } from "@/lib/veri/sakin-actions";

export function OdemeBildirFormu({ daire, bugun, salt = false }: { daire: string; bugun: string; salt?: boolean }) {
  const [acik, setAcik] = useState(false);
  const [tutar, setTutar] = useState("");
  const [tarih, setTarih] = useState(bugun);
  const [not, setNot] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [bekliyor, basla] = useTransition();
  const router = useRouter();

  if (mesaj) {
    return (
      <div role="status" data-testid="bildirim-mesaj" className="flex items-start gap-3 rounded-lg bg-success-soft p-4 text-success-text">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden />
        <p className="font-medium">{mesaj}</p>
      </div>
    );
  }
  if (salt) return <Button variant="outline" className="h-12 w-full text-base" disabled data-testid="odeme-bildir-kapali" title="Önizlemede kapalı">Ödedim, bildir (önizlemede kapalı)</Button>;
  if (!acik) {
    return <Button variant="outline" className="h-12 w-full text-base" onClick={() => setAcik(true)}>Ödedim, bildir</Button>;
  }
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        setHata(null);
        basla(async () => {
          const s = await odemeBildir(daire, tutar, tarih, not);
          if (!s.ok) { setHata(s.hata ?? "Bildirim gönderilemedi."); return; }
          setMesaj("Bildiriminiz yöneticiye iletildi; onaylanınca bakiyenize yansır.");
          sonraYenile(router);
        });
      }}
    >
      <label className="block text-sm font-medium">
        Ödediğiniz tutar (₺)
        <Input name="tutar" inputMode="decimal" placeholder="Örn. 1.500,00" value={tutar} onChange={(e) => setTutar(e.target.value)} required className="mt-1 h-12 text-base" />
      </label>
      <label className="block text-sm font-medium">
        Ödeme tarihi
        <TarihAlani name="tarih" max={bugun} value={tarih} onChange={(e) => setTarih(e.target.value)} required className="mt-1 h-12 text-base" />
      </label>
      <label className="block text-sm font-medium">
        Not (isteğe bağlı)
        <Input name="not" maxLength={300} placeholder="Örn. Havale, 3 kalem için" value={not} onChange={(e) => setNot(e.target.value)} className="mt-1 h-12 text-base" />
      </label>
      {hata && <p role="alert" className="text-sm font-medium text-warning-text">{hata}</p>}
      <div className="flex gap-2">
        <Button type="submit" className="h-12 flex-1 text-base" disabled={bekliyor}>{bekliyor ? "Gönderiliyor…" : "Bildirimi gönder"}</Button>
        <Button type="button" variant="ghost" className="h-12" onClick={() => setAcik(false)}>Vazgeç</Button>
      </div>
    </form>
  );
}
