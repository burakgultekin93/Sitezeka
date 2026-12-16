"use client";
import * as React from "react";
import { Check, Palette } from "lucide-react";
import { cn } from "@/lib/utils";

/** Kullanıcının seçebildiği renk temaları. Değişkenler globals.css içinde [data-tema] ile tanımlı. */
export const TEMALAR = [
  { id: "deniz", ad: "Deniz", aciklama: "Petrol mavisi (varsayılan)", menu: "#0b3d4a", ana: "#0f4c5c" },
  { id: "lacivert", ad: "Lacivert", aciklama: "Klasik kurumsal mavi", menu: "#13254f", ana: "#1d4ed8" },
  { id: "mor", ad: "Mor", aciklama: "Canlı ve modern", menu: "#2e1065", ana: "#6d28d9" },
  { id: "orman", ad: "Orman", aciklama: "Yeşil, dinlendirici", menu: "#0f3a22", ana: "#15803d" },
  { id: "gunbatimi", ad: "Gün batımı", aciklama: "Sıcak turuncu tonlar", menu: "#4a1d12", ana: "#c2410c" },
  { id: "acik", ad: "Açık", aciklama: "Beyaz menü, sade", menu: "#ffffff", ana: "#0f4c5c" },
  { id: "gece", ad: "Gece", aciklama: "Koyu tema, göz yormaz", menu: "#070b16", ana: "#0ea5e9" },
] as const;
export type TemaId = (typeof TEMALAR)[number]["id"];

import { TEMA_ANAHTAR as ANAHTAR } from "./tema-betigi";

function temaUygula(id: TemaId) {
  const kok = document.documentElement;
  if (id === "deniz") kok.removeAttribute("data-tema");
  else kok.setAttribute("data-tema", id);
  try { localStorage.setItem(ANAHTAR, id); } catch { /* gizli pencere: yalnız bu oturum */ }
}

export function TemaSecici() {
  const [acik, setAcik] = React.useState(false);
  const [secili, setSecili] = React.useState<TemaId>("deniz");
  const kutu = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    setSecili((document.documentElement.getAttribute("data-tema") as TemaId | null) ?? "deniz");
  }, []);
  React.useEffect(() => {
    if (!acik) return;
    const kapat = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !kutu.current?.contains(e.target as Node)) setAcik(false); };
    document.addEventListener("mousedown", kapat);
    document.addEventListener("keydown", kapat);
    return () => { document.removeEventListener("mousedown", kapat); document.removeEventListener("keydown", kapat); };
  }, [acik]);
  const sec = (id: TemaId) => { temaUygula(id); setSecili(id); };
  return (
    <div ref={kutu} className="relative">
      <button type="button" aria-haspopup="true" aria-expanded={acik} onClick={() => setAcik((a) => !a)} aria-label="Renk teması" title="Renk teması" data-testid="tema-secici"
        className="grid size-11 place-items-center rounded-lg text-primary hover:bg-muted">
        <Palette className="size-5" aria-hidden />
      </button>
      {acik && (
        <div className="absolute right-0 top-12 z-30 w-72 max-w-[85vw] rounded-[var(--radius-card)] border border-border bg-card p-2 shadow-xl" data-testid="tema-listesi">
          <p className="px-2 pb-2 pt-1 text-xs font-medium text-muted-foreground">Renk teması · bu tarayıcıda hatırlanır</p>
          <ul className="grid gap-1">
            {TEMALAR.map((t) => (
              <li key={t.id}>
                <button type="button" onClick={() => sec(t.id)} aria-pressed={secili === t.id} data-testid={`tema-${t.id}`}
                  className={cn("flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm hover:bg-muted", secili === t.id && "bg-primary-soft")}>
                  <span className="flex size-8 shrink-0 overflow-hidden rounded-lg ring-1 ring-border" aria-hidden>
                    <span className="h-full w-1/2" style={{ backgroundColor: t.menu }} />
                    <span className="h-full w-1/2" style={{ backgroundColor: t.ana }} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{t.ad}</span>
                    <span className="block text-xs text-muted-foreground">{t.aciklama}</span>
                  </span>
                  {secili === t.id && <Check className="size-4 text-primary" aria-label="Seçili" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
