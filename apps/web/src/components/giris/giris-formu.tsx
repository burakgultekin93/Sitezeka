"use client";
// V2-09 ham giriş formu (backend iskeleti; frontend görsel cilayı yapar). DEMO: kod ekranda gösterilir, SMS gitmez.
import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { kodDogrulaAction, kodGonderAction } from "@/lib/oturum-actions";

export function GirisFormu({ git, demoKullanicilar }: { git?: string; demoKullanicilar: { ad: string; telefon: string }[] }) {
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
    <div className="space-y-4" data-testid="giris-formu">
      {adim === "telefon" ? (
        <>
          <label className="block text-sm font-medium" htmlFor="telefon">Telefon numaranız</label>
          <Input id="telefon" inputMode="tel" autoComplete="tel" placeholder="0555 000 00 01" value={telefon} onChange={(e) => setTelefon(e.target.value)} />
          <Button className="w-full" disabled={bekliyor || !telefon.trim()} onClick={gonder}>Kod gönder</Button>
          {demoKullanicilar.length > 0 && (
            <ul className="space-y-1 text-sm text-muted-foreground" aria-label="Demo kullanıcılar">
              {demoKullanicilar.map((k) => (
                <li key={k.telefon}><button type="button" className="underline" onClick={() => setTelefon(k.telefon)}>{k.ad} · {k.telefon}</button></li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          {demoKod && <p className="rounded-lg border border-border bg-muted p-3 text-sm" data-testid="demo-kod">DEMO: SMS gönderilmedi. Kodunuz <strong className="tracking-widest">{demoKod}</strong></p>}
          <label className="block text-sm font-medium" htmlFor="kod">6 haneli kod</label>
          <Input id="kod" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={kod} onChange={(e) => setKod(e.target.value)} />
          <Button className="w-full" disabled={bekliyor || kod.length !== 6} onClick={dogrula}>Giriş yap</Button>
          <Button variant="ghost" className="w-full" onClick={() => { setAdim("telefon"); setKod(""); }}>Numarayı değiştir</Button>
        </>
      )}
      {hata && <p role="alert" className="text-sm text-destructive">{hata}</p>}
    </div>
  );
}
