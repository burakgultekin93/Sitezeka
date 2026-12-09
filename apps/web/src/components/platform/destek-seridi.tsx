"use client";
// PL-K2: yönetici uygulamasında platform destek modu şeridi (üstte sabit, dikkat çekici). Yalnız destekModu=true iken çizilir.
import * as React from "react";
import { LifeBuoy, LogOut } from "lucide-react";
import { destekCikisAction } from "@/app/platform/kullanici-actions";

export function DestekSeridi({ destekModu, siteAd }: { destekModu: boolean; siteAd: string }) {
  const [bekle, basla] = React.useTransition();
  if (!destekModu) return null;
  const cik = () => basla(async () => { const r = await destekCikisAction(); window.location.assign(r.ok && r.yonlendir ? r.yonlendir : "/platform"); });
  return (
    <>
    {/* Şerit sabit kalırken yapışkan üst çubuk ve menü şeridin altına yapışır (üstüne binmesin). */}
    <style>{"header.sticky, aside > .sticky { top: 2.5rem !important; }"}</style>
    <div role="region" aria-label="Platform destek modu" data-testid="destek-seridi" className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-amber-500 px-4 py-1 text-sm font-semibold min-h-10 text-black print:hidden">
      <LifeBuoy className="size-4 shrink-0" aria-hidden />
      <span>Platform destek modu — <span data-testid="destek-site">{siteAd}</span></span>
      <button type="button" onClick={cik} disabled={bekle} data-testid="destek-cik" className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-black px-3 text-sm font-medium text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:opacity-60">
        <LogOut className="size-4" aria-hidden />{bekle ? "Çıkılıyor…" : "Çık"}
      </button>
    </div>
    </>
  );
}
