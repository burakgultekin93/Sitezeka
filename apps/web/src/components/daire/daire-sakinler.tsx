"use client";
import * as React from "react";
import { IletisimEylemleri, KisiAdiDugmesi, RolRozeti, telefonTemizle } from "@/components/kisi/kisi-ortak";
import { useKisiKarti } from "@/components/kisi/kisi-karti";

export interface AktifSakin { kisiId: string; ad: string; rol: "MALIK" | "KIRACI" }

/** Tek sakin satırı: rol, ad (kişi kartını açar), telefon ve Ara / WhatsApp / Kopyala. Telefon kişi kartı verisinden okunur; maskeli ya da yetkisiz ise düğme çıkmaz. */
function SakinSatiri({ s, kisiAc }: { s: AktifSakin; kisiAc: (id: string) => void }) {
  const d = useKisiKarti(s.kisiId, 0);
  const k = d?.kart?.kisi;
  const tel = k && !k.maskeli && telefonTemizle(k.telefon) ? k.telefon : null;
  return (
    <li data-testid={s.rol === "MALIK" ? "kart-malik" : "kart-kiraci"} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
      <span className="w-16 shrink-0"><RolRozeti rol={s.rol} /></span>
      <span className="flex min-w-0 flex-1 basis-40 flex-col"><KisiAdiDugmesi ad={s.ad} onClick={() => kisiAc(s.kisiId)} testid="kart-kisi-ad" />{tel && <span className="-mt-1.5 text-xs tabular-nums text-muted-foreground" data-testid="kart-sakin-tel">{tel}</span>}</span>
      {k && <IletisimEylemleri telefon={k.telefon} maskeli={k.maskeli} ad={s.ad} kisiId={s.kisiId} />}
    </li>
  );
}

/** Daire kartı Özet: malik ve kiracı alt alta, hizalı; her satırda iletişim eylemleri. */
export function SakinKarti({ kisiler, yedekMalikler, yedekKiraci, kisiAc }: { kisiler: AktifSakin[] | null; yedekMalikler: string[]; yedekKiraci: string | null; kisiAc: (id: string) => void }) {
  const sirali = kisiler ? [...kisiler.filter((k) => k.rol === "MALIK"), ...kisiler.filter((k) => k.rol === "KIRACI")] : [];
  return (
    <section aria-label="Malik ve kiracı" data-testid="kart-sakinler" className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-2">
      {kisiler === null ? (
        <p className="py-2 text-sm text-muted-foreground">{yedekMalikler.length ? `Malik: ${yedekMalikler.join(", ")}` : "Malik girilmedi"}{yedekKiraci ? ` · Kiracı: ${yedekKiraci}` : ""}</p>
      ) : sirali.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground" data-testid="kart-sakin-yok">Bu bölümde kayıtlı malik ya da kiracı yok.</p>
      ) : (
        <ul className="divide-y divide-border">{sirali.map((s) => <SakinSatiri key={`${s.kisiId}-${s.rol}`} s={s} kisiAc={kisiAc} />)}</ul>
      )}
    </section>
  );
}
