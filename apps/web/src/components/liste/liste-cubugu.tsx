import { Search } from "lucide-react";
import { Button, LinkButton } from "@/components/ui/button";
import { ExcelYazdir } from "./excel-dugmesi";
import type { ListeExcelIstegi } from "@/lib/liste-excel";
import { ADET_SECENEKLERI, adresYap, type SayfaSonucu } from "@/lib/liste";

/**
 * Ortak liste çubuğu: arama + (sayfaya özel filtreler = children) + yazdır.
 * GET formu; süzgeç parametreleri `korunan` ile gizli alan olarak taşınır. Sunucu bileşeni, JS gerektirmez (yazdır hariç).
 */
export function ListeCubugu({ yol, q, korunan = {}, aramaYer = "Ara…", excel, children }: {
  yol: string; q: string; korunan?: Record<string, string | undefined>; aramaYer?: string; excel?: ListeExcelIstegi; children?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden" data-testid="liste-cubugu">
      <form action={yol} method="get" role="search" className="flex flex-1 min-w-56 items-center gap-2">
        {Object.entries(korunan).map(([k, v]) => v ? <input key={k} type="hidden" name={k} value={v} /> : null)}
        <label className="relative flex-1">
          <span className="sr-only">Listede ara</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input name="q" defaultValue={q} placeholder={aramaYer} data-testid="liste-ara" className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm" />
        </label>
        <Button type="submit" size="sm" className="h-11">Ara</Button>
        {q && <LinkButton href={adresYap(yol, korunan, {})} variant="ghost" size="sm" className="max-sm:h-11">Temizle</LinkButton>}
      </form>
      {children}
      <ExcelYazdir istek={excel} />
    </div>
  );
}

export function Sayfalama({ yol, korunan = {}, s }: { yol: string; korunan?: Record<string, string | undefined>; s: SayfaSonucu<unknown> }) {
  if (s.toplam === 0) return null;
  const git = (sayfa: number) => adresYap(yol, korunan, { sayfa: sayfa > 1 ? String(sayfa) : undefined });
  return (
    <nav aria-label="Sayfalama" className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm print:hidden" data-testid="sayfalama">
      <p className="text-muted-foreground" data-testid="sayfalama-ozet">{s.toplam} kayıttan {s.ilk}–{s.son} gösteriliyor</p>
      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-1 text-muted-foreground">Sayfa başına</span>
        {ADET_SECENEKLERI.map((a) => (
          <LinkButton key={a} href={adresYap(yol, korunan, { adet: String(a), sayfa: undefined })} size="sm" className="max-sm:h-11" variant={a === s.adet ? "default" : "outline"} aria-current={a === s.adet ? "true" : undefined}>{a}</LinkButton>
        ))}
        {s.sayfaSayisi > 1 && (
          <>
            {s.sayfa > 1 ? <LinkButton href={git(s.sayfa - 1)} size="sm" className="max-sm:h-11" variant="outline">‹ Önceki</LinkButton> : null}
            <span className="px-2" aria-current="page">{s.sayfa} / {s.sayfaSayisi}</span>
            {s.sayfa < s.sayfaSayisi ? <LinkButton href={git(s.sayfa + 1)} size="sm" className="max-sm:h-11" variant="outline">Sonraki ›</LinkButton> : null}
          </>
        )}
      </div>
    </nav>
  );
}
