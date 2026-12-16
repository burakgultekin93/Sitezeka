"use client";
// F1: /giris için iki yöntem: telefon+kod (pilot/sakin) ve e-posta+şifre (ticari hesap).
import * as React from "react";
import { cn } from "@/lib/utils";
import { GirisFormu } from "./giris-formu";
import { EpostaGirisFormu } from "./eposta-giris-formu";

type Demo = { ad: string; telefon: string; not?: string };

export function GirisSekmeleri({ git, demoKullanicilar, baslangic = "telefon", smsAktif = true }: { git?: string; demoKullanicilar: Demo[]; baslangic?: "telefon" | "eposta"; smsAktif?: boolean }) {
  const [sekme, setSekme] = React.useState<"telefon" | "eposta">(baslangic);
  const SEKMELER = [["telefon", "Telefon ile giriş"], ["eposta", "Şifre ile giriş"]] as const;
  return (
    <div className="grid gap-4">
      <div role="tablist" aria-label="Giriş yöntemi" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {SEKMELER.map(([k, e]) => (
          <button key={k} type="button" role="tab" id={`sekme-${k}`} aria-selected={sekme === k} aria-controls={`panel-${k}`} data-testid={`sekme-${k}`} onClick={() => setSekme(k)}
            className={cn("min-h-11 rounded-lg px-3 text-sm font-semibold transition-colors", sekme === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{e}</button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${sekme}`} aria-labelledby={`sekme-${sekme}`}>
        {sekme === "telefon" ? <GirisFormu git={git} demoKullanicilar={demoKullanicilar} smsAktif={smsAktif} /> : <div className="rounded-xl border border-border bg-card p-5"><EpostaGirisFormu git={git} /></div>}
      </div>
    </div>
  );
}
