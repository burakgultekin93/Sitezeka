"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Tarih girişi: her tarayıcıda gg.aa.yyyy görünür (native date alanı tarayıcı diline göre 11/28/2026 gösterebiliyor).
 * Dışarıya (value / onChange / name) hep yyyy-aa-gg verir; yani eski <input type="date"> yerine aynen konur.
 * Yapıştırılan veya doldurulan yyyy-aa-gg metni de kabul edilir.
 */
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function gecerli(y: number, a: number, g: number): boolean {
  const d = new Date(Date.UTC(y, a - 1, g));
  return d.getUTCFullYear() === y && d.getUTCMonth() === a - 1 && d.getUTCDate() === g;
}
export function isoGoster(iso: string): string {
  const m = ISO.exec(iso ?? "");
  return m ? `${m[3]}.${m[2]}.${m[1]}` : "";
}
export function gostergedenIso(metin: string): string {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(metin);
  return m && gecerli(+m[3]!, +m[2]!, +m[1]!) ? `${m[3]}-${m[2]}-${m[1]}` : "";
}
/** Yazarken otomatik nokta koyar: 28112026 -> 28.11.2026 */
function maskele(ham: string): string {
  const iso = ISO.exec(ham.trim());
  if (iso) return `${iso[3]}.${iso[2]}.${iso[1]}`;
  const r = ham.replace(/\D/g, "").slice(0, 8);
  if (r.length <= 2) return r;
  if (r.length <= 4) return `${r.slice(0, 2)}.${r.slice(2)}`;
  return `${r.slice(0, 2)}.${r.slice(2, 4)}.${r.slice(4)}`;
}

type Ek = Omit<React.ComponentProps<"input">, "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "lang">;
export interface TarihAlaniProps extends Ek {
  value?: string;
  defaultValue?: string;
  onChange?: (e: { target: { value: string; name: string } }) => void;
  min?: string;
  max?: string;
}

export function TarihAlani({ value, defaultValue, onChange, min, max, name, className, required, ...rest }: TarihAlaniProps) {
  const [metin, setMetin] = React.useState(() => isoGoster(value ?? defaultValue ?? ""));
  const ref = React.useRef<HTMLInputElement>(null);
  // Dışarıdan gelen değer değişirse (örn. form sıfırlandı) gösterimi eşitle.
  React.useEffect(() => {
    if (value === undefined) return;
    setMetin((m) => (gostergedenIso(m) === value ? m : isoGoster(value)));
  }, [value]);
  const iso = gostergedenIso(metin);
  const hata = metin === "" ? (required ? "Tarih seçin." : "")
    : !iso ? "Tarihi gg.aa.yyyy biçiminde yazın (örn. 28.11.2026)."
    : max && iso > max ? `En geç ${isoGoster(max)} olabilir.`
    : min && iso < min ? `En erken ${isoGoster(min)} olabilir.` : "";
  React.useEffect(() => { ref.current?.setCustomValidity(hata); }, [hata]);
  return (
    <>
      <input
        ref={ref} type="text" inputMode="numeric" autoComplete="off" lang="tr" placeholder="gg.aa.yyyy" maxLength={10}
        value={metin} required={required} aria-invalid={metin !== "" && !iso ? true : undefined}
        onChange={(e) => {
          const m = maskele(e.target.value);
          setMetin(m);
          onChange?.({ target: { value: gostergedenIso(m), name: name ?? "" } });
        }}
        className={cn("h-11 w-full rounded-lg border border-border bg-card px-3 text-sm tabular-nums placeholder:text-muted-foreground disabled:opacity-50", className)}
        {...rest}
      />
      {name && <input type="hidden" name={name} value={iso} />}
    </>
  );
}
