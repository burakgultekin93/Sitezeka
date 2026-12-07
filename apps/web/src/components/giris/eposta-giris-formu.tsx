"use client";
// F1/SG-1: e-posta ya da telefon + şifre girişi -> POST /api/giris. Şifremi unuttum: e-posta servisi F2'ye kadar destek yönlendirmesi.
import * as React from "react";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function EpostaGirisFormu({ git }: { git?: string }) {
  const [eposta, setEposta] = React.useState("");
  const [sifre, setSifre] = React.useState("");
  const [goster, setGoster] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, setBekliyor] = React.useState(false);

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bekliyor) return;
    setHata(null);
    if (!eposta.trim() || !sifre) return setHata("E-posta (ya da telefon) ve şifrenizi yazın.");
    setBekliyor(true);
    try {
      const r = await fetch("/api/giris", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kimlik: eposta, sifre }) });
      const j = (await r.json().catch(() => null)) as { ok?: boolean; hata?: string; yonlendir?: string } | null;
      if (r.ok && j?.ok) {
        const hedef = git && git.startsWith("/") && !git.startsWith("//") ? git : (j.yonlendir ?? "/panel");
        window.location.assign(hedef);
        return;
      }
      setHata(j?.hata ?? "Giriş yapılamadı. Lütfen tekrar deneyin.");
    } catch { setHata("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin."); }
    setBekliyor(false);
  };

  return (
    <form onSubmit={gonder} noValidate className="space-y-4" data-testid="eposta-giris-formu">
      <div className="grid gap-1.5">
        <label htmlFor="g-eposta" className="text-sm font-medium">E-posta veya telefon</label>
        <Input id="g-eposta" type="text" inputMode="email" autoComplete="username" value={eposta} onChange={(e) => setEposta(e.target.value)} className="h-12 text-base" />
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="g-sifre" className="text-sm font-medium">Şifre</label>
        <div className="relative">
          <Input id="g-sifre" type={goster ? "text" : "password"} autoComplete="current-password" value={sifre} onChange={(e) => setSifre(e.target.value)} className="h-12 pr-12 text-base" />
          <button type="button" onClick={() => setGoster((g) => !g)} aria-label={goster ? "Şifreyi gizle" : "Şifreyi göster"} aria-pressed={goster} className="absolute right-1 top-1 flex size-10 items-center justify-center rounded-md text-muted-foreground hover:bg-muted">
            {goster ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </div>
      </div>
      {hata && <p role="alert" data-testid="eposta-giris-hata" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      <Button type="submit" className="h-12 w-full text-base" disabled={bekliyor}>{bekliyor ? <><Loader2 className="animate-spin" aria-hidden /> Giriş yapılıyor</> : "Giriş yap"}</Button>
      <p className="text-center text-sm text-muted-foreground" data-testid="sifremi-unuttum">Şifrenizi mi unuttunuz? Şimdilik destek ekibimizle iletişime geçin; şifre sıfırlama yakında e-posta ile yapılabilecek.</p>
    </form>
  );
}
