"use client";
// V2-09 giriş formu. DEMO: kod ekranda gösterilir, SMS gitmez.
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { kodDogrulaAction, kodGonderAction } from "@/lib/oturum-actions";

export function GirisFormu({ git, demoKullanicilar, smsAktif = true }: { git?: string; smsAktif?: boolean; demoKullanicilar: { ad: string; telefon: string; not?: string }[] }) {
  const router = useRouter();
  const [telefon, setTelefon] = React.useState("");
  const [kod, setKod] = React.useState("");
  const [demoKod, setDemoKod] = React.useState<string | null>(null);
  const [adim, setAdim] = React.useState<"telefon" | "kod">("telefon");
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();

  const gonder = () => basla(async () => {
    setHata(null);
    const s = await kodGonderAction(telefon);
    if (!s.ok) return setHata(s.hata);
    setDemoKod(s.demoKod ?? null);
    setAdim("kod");
  });
  const dogrula = () => basla(async () => {
    setHata(null);
    const s = await kodDogrulaAction(telefon, kod);
    if (!s.ok) return setHata(s.hata);
    router.push(git && git.startsWith("/") && !git.startsWith("//") ? git : s.yonlendir);
    router.refresh();
  });

  return (
    <Card className="p-5" data-testid="giris-formu">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!bekliyor) (adim === "telefon" ? (telefon.trim() && gonder()) : (kod.length === 6 && dogrula())); }}>
        {adim === "telefon" ? (
          <>
            <div className="grid gap-1.5">
              <label className="text-sm font-medium" htmlFor="telefon">Telefon numaranız</label>
              <Input id="telefon" inputMode="tel" autoComplete="tel" placeholder="0555 000 00 01" value={telefon} onChange={(e) => setTelefon(e.target.value)} className="h-12 text-base" />
            </div>
            {!smsAktif && demoKullanicilar.length === 0 && <p className="text-sm text-muted-foreground" data-testid="kod-yonetici-not">Giriş kodunu site yöneticinizden alın.</p>}
            <Button type="submit" className="h-12 w-full text-base" disabled={bekliyor || !telefon.trim()}>Kod gönder</Button>
            {demoKullanicilar.length > 0 && (
              <div className="border-t border-border pt-4">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Demo için bir kullanıcı seçin</p>
                <ul className="grid gap-2" aria-label="Demo kullanıcılar">
                  {demoKullanicilar.map((k) => (
                    <li key={k.telefon}>
                      <button type="button" onClick={() => setTelefon(k.telefon)} aria-pressed={telefon === k.telefon}
                        className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-border px-3 text-left text-sm hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary-soft">
                        <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span className="min-w-0 flex-1"><span className="block font-medium">{k.ad}</span>{k.not && <span className="block text-xs text-muted-foreground">{k.not}</span>}</span>
                        <span className="text-xs tabular-nums text-muted-foreground">{k.telefon}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <>
            {demoKod && <p className="rounded-lg border border-accent/30 bg-accent-soft p-3 text-sm" data-testid="demo-kod">SMS gönderilmedi. Kodunuz <strong className="tracking-widest">{demoKod}</strong></p>}
            <div className="grid gap-1.5">
              <label className="text-sm font-medium" htmlFor="kod">6 haneli kod</label>
              <Input id="kod" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={kod} onChange={(e) => setKod(e.target.value.replace(/\D/g, ""))} className="h-12 text-center text-xl tracking-[0.5em]" autoFocus />
            </div>
            <Button type="submit" className="h-12 w-full text-base" disabled={bekliyor || kod.length !== 6}>Giriş yap</Button>
            <Button type="button" variant="ghost" className="w-full" onClick={() => { setAdim("telefon"); setKod(""); setHata(null); }}><ArrowLeft aria-hidden /> Numarayı değiştir</Button>
          </>
        )}
        {hata && <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      </form>
    </Card>
  );
}
