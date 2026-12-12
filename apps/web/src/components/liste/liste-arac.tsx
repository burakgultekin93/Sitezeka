"use client";
/**
 * Ortak liste araçları (istemci tarafı, bellekteki listeler için):
 *  useListe      -> arama + sayfalama durumu
 *  ListeAraclari -> filtre çubuğu: arama, (children = süzgeçler), sağ üstte Excel · Yazdır
 *  ListeAltBilgi -> toplam satırı (decimal.js) + sayfalama 25/50/100
 * Sunucu tarafı sayfalar (Daireler, Cari) aynı görünümü liste-cubugu.tsx ile alır.
 */
import * as React from "react";
import { Search } from "lucide-react";
import { kurusToplam } from "@sitezeka/hesap";
import { Button } from "@/components/ui/button";
import { ADET_SECENEKLERI, ara } from "@/lib/liste";
import type { ListeExcelIstegi } from "@/lib/liste-excel";
import { ExcelYazdir } from "./excel-dugmesi";
import { ToplamCubugu, type ToplamKalemi } from "./toplam-cubugu";

export interface ListeKurgusu<T> {
  q: string; setQ: (q: string) => void;
  adet: number; setAdet: (a: number) => void;
  sayfa: number; setSayfa: (s: number) => void; sayfaSayisi: number;
  suzulen: T[]; gorunen: T[]; toplam: number; ilk: number; son: number;
}

export function useListe<T>(satirlar: T[], metin: (x: T) => string, varsayilanAdet = 25): ListeKurgusu<T> {
  const [q, setQ0] = React.useState("");
  const [adet, setAdet0] = React.useState<number>(varsayilanAdet);
  const [sayfa, setSayfa] = React.useState(1);
  const suzulen = React.useMemo(() => ara(satirlar, q, metin), [satirlar, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const sayfaSayisi = Math.max(1, Math.ceil(suzulen.length / adet));
  const gs = Math.min(sayfa, sayfaSayisi);
  const bas = (gs - 1) * adet;
  const gorunen = suzulen.slice(bas, bas + adet);
  return {
    q, setQ: (v) => { setQ0(v); setSayfa(1); }, adet, setAdet: (a) => { setAdet0(a); setSayfa(1); },
    sayfa: gs, setSayfa, sayfaSayisi, suzulen, gorunen, toplam: suzulen.length, ilk: suzulen.length ? bas + 1 : 0, son: bas + gorunen.length,
  };
}

export function ListeAraclari({ liste, aramaYer = "Ara…", excel, eylemsiz, sade, children }: { liste: ListeKurgusu<unknown>; aramaYer?: string; excel?: ListeExcelIstegi; /** Excel/Yazdır sayfa başlığında zaten varsa true */ eylemsiz?: boolean; /** Üst şerit içinde kullanım: alt boşluk yok, arama alanı dar */ sade?: boolean; children?: React.ReactNode }) {
  return (
    <div className={sade ? "flex min-w-0 items-center justify-end gap-2 max-sm:w-full max-sm:flex-wrap print:hidden" : "mb-3 flex flex-wrap items-center gap-2 print:hidden"} data-testid="liste-cubugu">
      <label className={sade ? "relative min-w-0 flex-1 sm:w-52 sm:flex-none max-sm:basis-full" : "relative min-w-56 flex-1 sm:max-w-sm"}>
        <span className="sr-only">Listede ara</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input value={liste.q} onChange={(e) => liste.setQ(e.target.value)} placeholder={aramaYer} data-testid="liste-ara" className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm" />
      </label>
      {children}
      {!eylemsiz && <ExcelYazdir istek={excel} />}
    </div>
  );
}


/** Verilen satırlardaki tutar sütununu Decimal ile toplar. */
export const topla = <T,>(satirlar: T[], tutar: (x: T) => number): number => kurusToplam(satirlar.map(tutar));

export function ListeAltBilgi({ liste, toplamlar }: { liste: ListeKurgusu<unknown>; toplamlar?: ToplamKalemi[] }) {
  if (liste.toplam === 0) return null;
  return (
    <>
      {toplamlar && <ToplamCubugu adet={liste.toplam} toplamlar={toplamlar} />}
      <nav aria-label="Sayfalama" className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm print:hidden" data-testid="sayfalama">
        <p className="text-muted-foreground" data-testid="sayfalama-ozet">{liste.toplam} kayıttan {liste.ilk}–{liste.son} gösteriliyor</p>
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-muted-foreground">Sayfa başına</span>
          {ADET_SECENEKLERI.map((a) => <Button key={a} type="button" size="sm" className="max-sm:h-11" variant={a === liste.adet ? "default" : "outline"} onClick={() => liste.setAdet(a)}>{a}</Button>)}
          {liste.sayfaSayisi > 1 && (<>
            <Button type="button" size="sm" className="max-sm:h-11" variant="outline" disabled={liste.sayfa <= 1} onClick={() => liste.setSayfa(liste.sayfa - 1)}>‹ Önceki</Button>
            <span className="px-2" aria-current="page">{liste.sayfa} / {liste.sayfaSayisi}</span>
            <Button type="button" size="sm" className="max-sm:h-11" variant="outline" disabled={liste.sayfa >= liste.sayfaSayisi} onClick={() => liste.setSayfa(liste.sayfa + 1)}>Sonraki ›</Button>
          </>)}
        </div>
      </nav>
    </>
  );
}
