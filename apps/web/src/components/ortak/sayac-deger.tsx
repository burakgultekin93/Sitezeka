"use client";
import * as React from "react";
import { cn } from "@/lib/utils";
import { paraBicim } from "@/lib/format";

/**
 * Panelin 3 büyük sayı kartı için sayaç animasyonu (UI-1: YALNIZ burada; para tablolarında, makbuzda, hesap ekranında asla).
 * 600 ms, ease-out; ara değerler biçimli, SON DEĞER HER ZAMAN TAM (kuruşa dek). Oturumda yalnız bir kez oynar (yenileme/geri dönüşte tekrar yok).
 * Sunucu çıktısı zaten son değeri içerir; hareket azaltma tercihinde animasyon yoktur.
 */
const ANAHTAR = "sz-panel-sayac-oynadi";
export function SayacDeger({ deger, bicim, tur, className }: { deger: number; bicim: "para" | "yuzde"; tur?: "borc" | "alacak" | "notr"; className?: string }) {
  const metin = (n: number) => (bicim === "para" ? paraBicim(n) : `%${String(n).replace(".", ",")}`);
  const [gosterilen, setGosterilen] = React.useState<number>(deger);
  React.useEffect(() => {
    setGosterilen(deger);
    if (typeof window === "undefined" || deger === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.sessionStorage.getItem(ANAHTAR) === "1") return;
    const SURE = 600;
    const bas = performance.now();
    let kare = 0;
    setGosterilen(0);
    const adim = (t: number) => {
      const p = Math.min(1, (t - bas) / SURE);
      const e = 1 - Math.pow(1 - p, 3);
      if (p >= 1) { setGosterilen(deger); window.sessionStorage.setItem(ANAHTAR, "1"); return; }
      setGosterilen(bicim === "para" ? Math.round(deger * e) : Math.round(deger * e * 10) / 10);
      kare = requestAnimationFrame(adim);
    };
    kare = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(kare);
  }, [deger, bicim]);
  const renk = deger === 0 ? "text-muted-foreground" : tur === "borc" ? "text-warning-text" : tur === "alacak" ? "text-success-text" : "";
  return <span className={cn("tabular-nums whitespace-nowrap font-medium", renk, className)} data-sayac="true">{metin(gosterilen)}</span>;
}
