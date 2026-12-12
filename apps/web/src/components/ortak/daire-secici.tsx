"use client";
import * as React from "react";
import { AramaSecici, type AramaSeciciProps, type SeciciSecenek } from "./arama-secici";

export interface DaireSecimi {
  /** Daire kodu, ör. "B-7". */
  kod: string;
  /** Daire sahibi (malik) adı; birden çoksa "; " ile birleştirilebilir. */
  malik?: string | null;
  kiraci?: string | null;
  /** Yalnız "sakin" adı olan listeler için (malik/kiracı ayrımı yoksa). */
  sakin?: string | null;
  /** İkinci satırda gösterilecek ek bilgi (ör. borç). */
  ek?: string;
}
export interface KisiSecimi { id: string; ad: string; /** Ör. daire kodu. */ daire?: string | null }

type Ortak = Omit<AramaSeciciProps, "secenekler" | "placeholder"> & { placeholder?: string };

/** Daire kodu, malik ve kiracı adıyla aranan seçici. Boş başlar (varsayılan daire seçilmez). */
export function DaireSecici({ daireler, placeholder = "Daire ara…", ...p }: Ortak & { daireler: DaireSecimi[] }) {
  const secenekler = React.useMemo<SeciciSecenek[]>(() => daireler.map((d) => {
    const ad = d.malik || d.sakin || "";
    const alt = [d.kiraci ? `Kiracı: ${d.kiraci}` : "", d.ek ?? ""].filter(Boolean).join(" · ");
    return { deger: d.kod, etiket: ad ? `${d.kod} · ${ad}` : d.kod, aranan: [d.kod, d.malik, d.kiraci, d.sakin], alt: alt || undefined };
  }), [daireler]);
  return <AramaSecici secenekler={secenekler} placeholder={placeholder} {...p} />;
}

/** Kişi adı ve dairesiyle aranan seçici. */
export function KisiSecici({ kisiler, placeholder = "Kişi ara…", ...p }: Ortak & { kisiler: KisiSecimi[] }) {
  const secenekler = React.useMemo<SeciciSecenek[]>(() => kisiler.map((k) => ({
    deger: k.id, etiket: k.daire ? `${k.daire} · ${k.ad}` : k.ad, aranan: [k.ad, k.daire],
  })), [kisiler]);
  return <AramaSecici secenekler={secenekler} placeholder={placeholder} {...p} />;
}
