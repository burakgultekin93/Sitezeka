"use client";
// SG-1: /hesap/sifre formu. Mevcut şifre + yeni şifre x2 (en az 8 karakter). Başarıda panele gider.
import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sifreDegistir } from "@/lib/hesap-sifre";

export function SifreFormu({ zorunlu }: { zorunlu: boolean }) {
  const [mevcut, setMevcut] = React.useState("");
  const [yeni, setYeni] = React.useState("");
  const [tekrar, setTekrar] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [tamam, setTamam] = React.useState(false);
  const [bekliyor, basla] = React.useTransition();

  function gonder(e: React.FormEvent) {
    e.preventDefault();
    setHata(null);
    if (!mevcut) return setHata("Mevcut şifrenizi yazın.");
    if (yeni.length < 8) return setHata("Yeni şifre en az 8 karakter olmalı.");
    if (yeni !== tekrar) return setHata("Yeni şifreler aynı değil.");
    basla(async () => {
      const r = await sifreDegistir({ mevcut, yeni, yeniTekrar: tekrar });
      if (!r.ok) return setHata(r.hata);
      setTamam(true);
      window.location.assign("/panel");
    });
  }
  const alan = (id: string, etiket: string, deger: string, set: (v: string) => void, ac: string) => (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{etiket}</label>
      <Input id={id} data-testid={id} type="password" autoComplete={ac} value={deger} onChange={(e) => set(e.target.value)} className="h-12 text-base" />
    </div>
  );
  return (
    <form onSubmit={gonder} noValidate className="space-y-4" data-testid="sifre-formu" data-zorunlu={zorunlu}>
      {alan("sf-mevcut", "Mevcut şifre", mevcut, setMevcut, "current-password")}
      {alan("sf-yeni", "Yeni şifre (en az 8 karakter)", yeni, setYeni, "new-password")}
      {alan("sf-tekrar", "Yeni şifre (tekrar)", tekrar, setTekrar, "new-password")}
      {hata && <p role="alert" data-testid="sifre-hata" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      {tamam && <p role="status" data-testid="sifre-tamam" className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm text-success-text"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />Şifreniz değiştirildi.</p>}
      <Button type="submit" data-testid="sifre-kaydet" className="h-12 w-full text-base" disabled={bekliyor}>{bekliyor ? <><Loader2 className="animate-spin" aria-hidden /> Kaydediliyor</> : "Şifreyi değiştir"}</Button>
    </form>
  );
}
