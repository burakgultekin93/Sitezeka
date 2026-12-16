"use client";
import * as React from "react";
import { ChevronsUpDown, X } from "lucide-react";
import { aramaEslesir } from "@/lib/arama-normal";
import { cn } from "@/lib/utils";

export interface SeciciSecenek {
  /** Forma giden değer (daire kodu ya da kişi kimliği). */
  deger: string;
  /** Seçilince kutuda görünen yazı. */
  etiket: string;
  /** Aranabilir ek metinler (malik, kiracı…). Etiket her zaman aranır. */
  aranan?: (string | null | undefined)[];
  /** Listede ikinci satır olarak görünen açıklama. */
  alt?: string;
}

export interface AramaSeciciProps {
  secenekler: SeciciSecenek[];
  /** Denetimli kullanım: seçili değer. Boş metin = seçim yok. */
  value?: string;
  /** Denetimsiz kullanım: ilk değer (yoksa boş başlar). */
  defaultValue?: string;
  onChange?: (deger: string, secenek: SeciciSecenek | null) => void;
  /** Verilirse gizli alan olarak forma yazılır (server action formları için). */
  name?: string;
  id?: string;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  "data-testid"?: string;
  bosMetin?: string;
  /** Listede aynı anda gösterilecek en çok satır (yüzlerce daire için). */
  limit?: number;
}

/** Ortak aranabilir açılır liste (combobox). Türkçe ve harf duyarsız arar; klavye: ↑ ↓ Enter Esc. Varsayılan seçili gelmez. */
export function AramaSecici({
  secenekler, value, defaultValue = "", onChange, name, id, placeholder = "Ara…", ariaLabel, disabled, required, className, bosMetin = "Eşleşen kayıt yok.", limit = 50, ...rest
}: AramaSeciciProps) {
  const testid = rest["data-testid"];
  const kendiId = React.useId();
  const girdiId = id ?? `${kendiId}-girdi`;
  const listeId = `${kendiId}-liste`;
  const [icDeger, setIcDeger] = React.useState(defaultValue);
  const deger = value !== undefined ? value : icDeger;
  const secili = React.useMemo(() => secenekler.find((s) => s.deger === deger) ?? null, [secenekler, deger]);
  const [acik, setAcik] = React.useState(false);
  const [sorgu, setSorgu] = React.useState("");
  const [aktif, setAktif] = React.useState(0);
  const kapsayici = React.useRef<HTMLDivElement>(null);
  const girdi = React.useRef<HTMLInputElement>(null);

  const eslesen = React.useMemo(
    () => secenekler.filter((s) => aramaEslesir([s.etiket, ...(s.aranan ?? [])], sorgu)),
    [secenekler, sorgu],
  );
  const gorunen = eslesen.slice(0, limit);

  const sec = (s: SeciciSecenek | null) => {
    if (value === undefined) setIcDeger(s?.deger ?? "");
    onChange?.(s?.deger ?? "", s);
    setAcik(false);
    setSorgu("");
  };

  React.useEffect(() => {
    if (!acik) return;
    const dis = (e: PointerEvent) => { if (!kapsayici.current?.contains(e.target as Node)) { setAcik(false); setSorgu(""); } };
    document.addEventListener("pointerdown", dis);
    return () => document.removeEventListener("pointerdown", dis);
  }, [acik]);

  React.useEffect(() => {
    if (!acik) return;
    document.getElementById(`${listeId}-${aktif}`)?.scrollIntoView({ block: "nearest" });
  }, [aktif, acik, listeId]);

  const klavye = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); if (!acik) setAcik(true); else setAktif((a) => Math.min(a + 1, gorunen.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAktif((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { if (acik) { e.preventDefault(); const s = gorunen[aktif]; if (s) sec(s); } }
    else if (e.key === "Escape") { if (acik) { e.preventDefault(); e.stopPropagation(); setAcik(false); setSorgu(""); } }
    else if (e.key === "Tab") { setAcik(false); setSorgu(""); }
  };

  return (
    <div ref={kapsayici} className={cn("relative w-full", className)}>
      {name && <input type="hidden" name={name} value={deger} />}
      <div className="relative">
        <input
          ref={girdi} id={girdiId} type="text" role="combobox" autoComplete="off" spellCheck={false}
          aria-expanded={acik} aria-controls={listeId} aria-autocomplete="list" aria-label={ariaLabel} aria-required={required || undefined}
          aria-activedescendant={acik && gorunen[aktif] ? `${listeId}-${aktif}` : undefined}
          data-testid={testid} data-deger={deger}
          disabled={disabled} placeholder={placeholder}
          value={acik ? sorgu : (secili?.etiket ?? "")}
          onFocus={() => { setAcik(true); setAktif(0); }}
          onClick={() => setAcik(true)}
          onChange={(e) => { setSorgu(e.target.value); setAcik(true); setAktif(0); }}
          onKeyDown={klavye}
          className="h-11 w-full rounded-lg border border-border bg-card pl-3 pr-16 text-sm placeholder:text-muted-foreground disabled:opacity-50"
        />
        <div className="absolute inset-y-0 right-1 flex items-center">
          {secili && !disabled && (
            <button type="button" aria-label="Seçimi temizle" data-testid={testid ? `${testid}-temizle` : undefined}
              onClick={() => { sec(null); girdi.current?.focus(); }}
              className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-muted"><X className="size-4" aria-hidden /></button>
          )}
          <ChevronsUpDown className="mr-2 size-4 text-muted-foreground" aria-hidden />
        </div>
      </div>
      {acik && (
        <ul id={listeId} role="listbox" aria-label={ariaLabel ?? placeholder}
          className="absolute z-50 mt-1 max-h-72 w-full min-w-56 overflow-auto rounded-lg border border-border bg-card p-1 shadow-xl">
          {gorunen.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground">{bosMetin}</li>}
          {gorunen.map((s, i) => (
            <li key={s.deger} id={`${listeId}-${i}`} role="option" aria-selected={s.deger === deger}
              data-testid={testid ? `${testid}-secenek` : undefined} data-deger={s.deger}
              onMouseDown={(e) => e.preventDefault()} onClick={() => sec(s)} onMouseEnter={() => setAktif(i)}
              className={cn("flex min-h-11 cursor-pointer flex-col justify-center rounded-md px-3 py-1.5 text-sm", i === aktif && "bg-muted", s.deger === deger && "font-semibold")}>
              <span>{s.etiket}</span>
              {s.alt && <span className="text-xs text-muted-foreground">{s.alt}</span>}
            </li>
          ))}
          {eslesen.length > gorunen.length && (
            <li className="px-3 py-2 text-xs text-muted-foreground" role="presentation">{eslesen.length - gorunen.length} kayıt daha var. Daraltmak için yazmaya devam edin.</li>
          )}
        </ul>
      )}
    </div>
  );
}
