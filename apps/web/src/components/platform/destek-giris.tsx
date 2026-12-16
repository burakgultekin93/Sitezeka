"use client";
// PL-K2: "Siteye yönetici olarak gir" (destek modu). Çerez action'da kurulur; tam sayfa geçişle yönetici paneline gidilir.
import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { destekGirisiAction } from "@/app/platform/kullanici-actions";

export function DestekGirisi({ siteId, kisayol, ad }: { siteId: string; kisayol?: boolean; ad?: string }) {
  const [bekle, basla] = React.useTransition();
  const [hata, setHata] = React.useState<string | null>(null);
  const git = () => basla(async () => {
    const r = await destekGirisiAction(siteId);
    if (r.ok) window.location.assign(r.yonlendir ?? "/panel"); else setHata(r.hata);
  });
  if (kisayol) {
    return (
      <>
        <button type="button" onClick={git} disabled={bekle} data-testid="siteye-gir-kisayol" title="Siteye yönetici olarak gir (destek modu)" aria-label={`${ad ?? "Siteye"} yönetici olarak gir`}
          className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"><ShieldCheck className="size-3.5" aria-hidden /></button>
        {hata && <span role="alert" className="text-xs text-danger">{hata}</span>}
      </>
    );
  }
  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <Button onClick={git} disabled={bekle} data-testid="destek-girisi"><ShieldCheck className="size-4" aria-hidden />{bekle ? "Giriliyor…" : "Siteye yönetici olarak gir"}</Button>
      <span className="text-xs text-muted-foreground">Destek modu: işlemler izlenir, şerit görünür.</span>
      {hata && <span role="alert" className="text-xs text-danger">{hata}</span>}
    </div>
  );
}
