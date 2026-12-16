"use client";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { yapildiIsaretle } from "@/app/(yonetici)/takvim/actions";

/** "Yapıldı olarak işaretle": tarih + not + isteğe bağlı belge adı. */
export function YapildiFormu({ yukumlulukId, donem, bugun, onBitti, onIptal }: {
  yukumlulukId: string; donem: string; bugun: string;
  onBitti: (mesaj: string) => void; onIptal: () => void;
}) {
  const [tarih, setTarih] = React.useState(bugun);
  const [not, setNot] = React.useState("");
  const [belge, setBelge] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const kimlik = React.useId();

  function kaydet(e: React.FormEvent) {
    e.preventDefault();
    setHata(null);
    basla(async () => {
      try {
        const s = await yapildiIsaretle({ yukumlulukId, donem, tarih, not, belge });
        if (s.tamam) onBitti(s.mesaj); else setHata(s.mesaj);
      } catch {
        setHata("Kayıt tamamlanamadı. Hiçbir şey kaydedilmedi; tekrar deneyin.");
      }
    });
  }

  return (
    <form onSubmit={kaydet} className="mt-4 grid gap-3 rounded-lg border border-border bg-muted/50 p-4" aria-label="Yapıldı bilgileri">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <label htmlFor={`${kimlik}-t`} className="text-sm font-medium">Ne zaman yapıldı?</label>
          <TarihAlani id={`${kimlik}-t`} required value={tarih} max={bugun} onChange={(e) => setTarih(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={`${kimlik}-b`} className="text-sm font-medium">Belge adı <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></label>
          <Input id={`${kimlik}-b`} value={belge} maxLength={120} placeholder="ör. bakim-formu-kasim.pdf" onChange={(e) => setBelge(e.target.value)} />
        </div>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={`${kimlik}-n`} className="text-sm font-medium">Not <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></label>
        <Input id={`${kimlik}-n`} value={not} maxLength={300} placeholder="ör. Firma geldi, form imzalandı" onChange={(e) => setNot(e.target.value)} />
      </div>
      {hata && <p role="alert" className="text-sm font-medium text-warning-text">{hata}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={bekliyor}><Check /> {bekliyor ? "Kaydediliyor…" : "Kaydet"}</Button>
        <Button type="button" variant="ghost" disabled={bekliyor} onClick={onIptal}>Vazgeç</Button>
      </div>
    </form>
  );
}
