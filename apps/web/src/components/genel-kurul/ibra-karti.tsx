"use client";
// GK-5: ibra maddesinde oy kullanamayacak (ibra edilen yönetici/denetçi) bölümlerin seçimi. Kayıt yönetici onayıyla yapılır.
import * as React from "react";
import { Button } from "@/components/ui/button";
import { ibraEdilenleriAyarla } from "@/lib/veri/genel-kurul-gk5-actions";
import type { AdimProps } from "./sihirbaz";

type Gundem = AdimProps["veri"]["toplanti"]["gundem"][number];

function Madde({ g, secenekler, bekliyor, calistir }: { g: Gundem; secenekler: { kod: string; ad: string }[] } & Pick<AdimProps, "bekliyor" | "calistir">) {
  const [secili, setSecili] = React.useState<string[]>(g.ibraEdilenDaireKodlari);
  const degisti = secili.slice().sort().join() !== g.ibraEdilenDaireKodlari.slice().sort().join();
  const ac = (kod: string) => setSecili((s) => (s.includes(kod) ? s.filter((x) => x !== kod) : [...s, kod]));
  return (
    <fieldset className="rounded-lg border border-border p-3" data-testid={`ibra-madde-${g.sira}`}>
      <legend className="px-1 text-sm font-semibold">{g.sira}. {g.baslik}</legend>
      <p className="mb-2 text-sm text-muted-foreground">İbra edilen yönetici/denetçi bölümlerini seçin. Seçilen bölümler bu maddede oy kullanamaz; oyları sayılmaz ve nisap paydasından düşülür.</p>
      <div className="grid max-h-56 gap-1 overflow-auto sm:grid-cols-2 lg:grid-cols-3">
        {secenekler.map((s) => (
          <label key={s.kod} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-muted">
            <input type="checkbox" className="size-5" checked={secili.includes(s.kod)} onChange={() => ac(s.kod)} data-testid={`ibra-${g.sira}-${s.kod}`} />
            <span className="font-medium">{s.kod}</span><span className="truncate text-muted-foreground">{s.ad}</span>
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button type="button" disabled={bekliyor || !degisti} data-testid={`ibra-kaydet-${g.sira}`} onClick={() => calistir(() => ibraEdilenleriAyarla(g.id, secili))}>İbra seçimini kaydet</Button>
        <span className="text-sm text-muted-foreground">{secili.length} bölüm seçili</span>
      </div>
    </fieldset>
  );
}

export function IbraKarti({ veri, bekliyor, calistir }: AdimProps) {
  const maddeler = veri.toplanti.gundem.filter((g) => g.ibra);
  if (maddeler.length === 0) return null;
  const secenekler = veri.malikler.map((m) => ({ kod: m.kod, ad: m.malikler.join("; ") || "—" }));
  return (
    <section aria-label="İbra edilecek bölümler" data-testid="ibra-karti" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h3 className="text-base font-semibold">İbra edilecek yönetici/denetçi bölümleri</h3>
      <div className="mt-3 grid gap-3">
        {maddeler.map((g) => <Madde key={`${g.id}-${g.ibraEdilenDaireKodlari.join()}`} g={g} secenekler={secenekler} bekliyor={bekliyor} calistir={calistir} />)}
      </div>
    </section>
  );
}
