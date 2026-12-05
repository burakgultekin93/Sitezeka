"use client";
// A1: davet bağlantısıyla giriş. DEMO: kod ekranda gösterilir, gerçek SMS gitmez.
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { sakinDavetGirisYap, sakinDavetKodIste } from "@/lib/veri/sakin-davet-actions";

export function DavetGirisi({ jeton, telefonMaskeli }: { jeton: string; telefonMaskeli: string }) {
  const router = useRouter();
  const [adim, setAdim] = React.useState<"kod-iste" | "giris">("kod-iste");
  const [demoKod, setDemoKod] = React.useState<string | null>(null);
  const [daire, setDaire] = React.useState("");
  const [kod, setKod] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [mesgul, basla] = React.useTransition();

  const kodIste = () => basla(async () => {
    setHata(null);
    const s = await sakinDavetKodIste(jeton);
    if (!s.ok) return setHata(s.hata);
    setDemoKod(s.demoKod ?? null);
    setAdim("giris");
  });
  const girisYap = () => basla(async () => {
    setHata(null);
    const s = await sakinDavetGirisYap(jeton, daire.trim(), kod);
    if (!s.ok) return setHata(s.hata);
    router.push(s.yonlendir);
    router.refresh();
  });

  return (
    <Card className="p-5" data-testid="davet-girisi">
      <div className="mb-4 flex items-center gap-3 rounded-lg bg-muted p-3">
        <Phone className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <div>
          <p className="text-xs text-muted-foreground">Kod şu numaraya gönderilir</p>
          <p className="text-lg font-semibold tabular-nums" data-testid="davet-telefon">{telefonMaskeli}</p>
        </div>
      </div>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (mesgul) return; if (adim === "kod-iste") kodIste(); else if (daire.trim() && kod.length === 6) girisYap(); }}>
        {adim === "kod-iste" ? (
          <Button type="submit" className="h-14 w-full text-base" disabled={mesgul} data-testid="kod-gonder">Kod gönder</Button>
        ) : (
          <>
            {demoKod && <p className="rounded-lg border border-accent/30 bg-accent-soft p-3 text-sm" data-testid="demo-kod">Demo kodu: <strong className="text-base tracking-widest">{demoKod}</strong><span className="block text-xs text-muted-foreground">Demoda gerçek SMS gönderilmez; kod burada görünür.</span></p>}
            <div className="grid gap-1.5">
              <label className="text-sm font-medium" htmlFor="daire-kod">Daire kodunuz</label>
              <Input id="daire-kod" placeholder="Örn. B-7" autoComplete="off" autoCapitalize="characters" value={daire} onChange={(e) => setDaire(e.target.value)} className="h-12 text-base" data-testid="daire-kod" />
              <p className="text-xs text-muted-foreground">Blok harfi ve daire numarası. Yanlış kişiye gitmemesi için sizden isteriz.</p>
            </div>
            <div className="grid gap-1.5">
              <label className="text-sm font-medium" htmlFor="giris-kodu">6 haneli kod</label>
              <Input id="giris-kodu" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={kod} onChange={(e) => setKod(e.target.value.replace(/\D/g, ""))} className="h-12 text-center text-xl tracking-[0.5em]" data-testid="giris-kodu" />
            </div>
            <Button type="submit" className="h-14 w-full text-base" disabled={mesgul || !daire.trim() || kod.length !== 6} data-testid="giris-yap">Giriş yap</Button>
          </>
        )}
        {hata && <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      </form>
    </Card>
  );
}
