"use client";
import * as React from "react";
import { ChevronLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const ROL_AD = { MALIK: "Malik", KIRACI: "Kiracı" } as const;

export function RolRozeti({ rol }: { rol: "MALIK" | "KIRACI" }) {
  return <Badge tone={rol === "MALIK" ? "primary" : "accent"}>{ROL_AD[rol]}</Badge>;
}

/** Panel içi adım başlığı: ‹ Geri + başlık (+ "2/2"). Pencere üstüne pencere açılmaz; gövde bu adımla değişir. */
export function AdimBasligi({ baslik, geri, adim }: { baslik: string; geri: () => void; adim?: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <button type="button" onClick={geri} data-testid="adim-geri" className="-ml-2 inline-flex h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary hover:bg-primary-soft"><ChevronLeft className="size-4" aria-hidden /> Geri</button>
      <h3 className="min-w-0 flex-1 truncate text-base font-semibold">{baslik}</h3>
      {adim && <span className="text-xs text-muted-foreground">{adim}</span>}
    </div>
  );
}

export function Yukleniyor({ etiket }: { etiket: string }) {
  return <div className="grid gap-2" aria-busy="true" aria-label={etiket}>{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />)}</div>;
}

export function HataKutusu({ children, testid }: { children: React.ReactNode; testid?: string }) {
  return <p role="alert" data-testid={testid} className="rounded-lg bg-warning-soft px-3 py-2.5 text-sm text-warning-text">{children}</p>;
}

/** tel:/mailto: bağlantısı; boşsa "—". Maskeli değer (yıldızlı) bağlantı olmaz. */
export function TelBaglantisi({ telefon, className }: { telefon: string | null; className?: string }) {
  if (!telefon) return <span className="text-muted-foreground">—</span>;
  const rakam = telefon.replace(/[^\d+]/g, "");
  if (telefon.includes("*")) return <span className={className}>{telefon}</span>;
  return <a href={`tel:${rakam}`} className={`inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline ${className ?? ""}`} data-testid="kisi-tel">{telefon}</a>;
}
export function EpostaBaglantisi({ eposta, className }: { eposta: string | null; className?: string }) {
  if (!eposta) return <span className="text-muted-foreground">—</span>;
  if (eposta.includes("*")) return <span className={className}>{eposta}</span>;
  return <a href={`mailto:${eposta}`} className={`inline-flex min-h-11 items-center break-all text-primary underline-offset-2 hover:underline ${className ?? ""}`} data-testid="kisi-eposta">{eposta}</a>;
}

/** Ad düğmesi: tıklanınca kişi kartı açılır. */
export function KisiAdiDugmesi({ ad, onClick, testid = "kisi-ad", className }: { ad: string; onClick: () => void; testid?: string; className?: string }) {
  return <button type="button" onClick={onClick} data-testid={testid} title="Kişi kartını aç" className={`-my-2 inline-flex min-h-11 max-w-full items-center text-left font-medium text-primary underline-offset-2 hover:underline ${className ?? ""}`}><span className="truncate">{ad}</span></button>;
}
