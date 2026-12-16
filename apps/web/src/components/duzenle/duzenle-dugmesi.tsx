"use client";
// DZ-1: ortak "Düzenle" (kalem simgesi) düğmesi + düzenleme katmanı (components/ortak/katman.tsx üzerinden Pencere).
//  - Yalnız `kayit.iptal` izni olanda çizilir (asıl yetki sunucuda: duzenle-actions.ts). >=44px dokunma alanı, ipuçlu.
//  - İçerik (form) yalnız açıkken bağlanır; kapatınca durum sıfırlanır.
import * as React from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pencere } from "@/components/ui/pencere";
import { PanelAltCubuk } from "@/components/ortak/katman";
import { useYetki } from "@/components/duzeltme/yetki-baglami";

export function DuzenleDugmesi({ ozet, testid, baslik = "Düzenle", genislik, children }: {
  /** Ekran okuyucu ve pencerede: "Kalevar Asansör gideri · 1.250,00 ₺". */
  ozet: string; testid: string; baslik?: string; genislik?: string;
  children: (a: { kapat: () => void }) => React.ReactNode;
}) {
  const { izinVar } = useYetki();
  const [acik, setAcik] = React.useState(false);
  if (!izinVar("kayit.iptal")) return null;
  return (
    <>
      <button type="button" aria-label={`Düzenle: ${ozet}`} title="Düzenle" data-testid={`${testid}-dugme`} onClick={() => setAcik(true)}
        className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><Pencil className="size-4" aria-hidden /></button>
      <Pencere acik={acik} kapat={() => setAcik(false)} baslik={baslik} testid={`${testid}-pencere`} genislik={genislik}>
        {acik && children({ kapat: () => setAcik(false) })}
      </Pencere>
    </>
  );
}

/** Neden alanı: para etkisi olan değişiklikte zorunlu (sunucu da denetler). */
export function NedenAlani({ testid, deger, degis, zorunlu }: { testid: string; deger: string; degis: (v: string) => void; zorunlu: boolean }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={`${testid}-neden`} className="text-sm font-medium">{zorunlu ? "Neden (zorunlu)" : "Neden (isteğe bağlı)"}</label>
      <textarea id={`${testid}-neden`} data-testid={`${testid}-neden`} value={deger} onChange={(e) => degis(e.target.value)} rows={2} maxLength={300} placeholder="Örn. Fatura tutarı yanlış girildi"
        className="w-full rounded-lg border border-border bg-card p-3 text-sm" />
    </div>
  );
}

export function ParaEtkisiNotu({ testid, goster, metin }: { testid: string; goster: boolean; metin: string }) {
  if (!goster) return null;
  return <p role="status" data-testid={`${testid}-para-notu`} className="rounded-lg bg-warning-soft p-3 text-sm text-warning-text">{metin}</p>;
}

export function DuzenleAlt({ testid, kapat, bekliyor, kaydet, kaydetDevreDisi }: { testid: string; kapat: () => void; bekliyor: boolean; kaydet: () => void; kaydetDevreDisi?: boolean }) {
  return (
    <PanelAltCubuk>
      <Button variant="outline" onClick={kapat} disabled={bekliyor} className="sm:mr-auto" data-testid={`${testid}-vazgec`}>Vazgeç</Button>
      <Button variant="accent" onClick={kaydet} disabled={bekliyor || kaydetDevreDisi} data-testid={`${testid}-kaydet`}>{bekliyor ? "Kaydediliyor…" : "Kaydet"}</Button>
    </PanelAltCubuk>
  );
}

export function FormHata({ testid, m }: { testid: string; m: string | null }) {
  return m ? <p role="alert" data-testid={`${testid}-hata`} className="text-sm font-medium text-danger">{m}</p> : null;
}
