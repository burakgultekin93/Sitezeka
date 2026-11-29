import { Tutar } from "@/components/tutar";
import { cn } from "@/lib/utils";
import { paraBicim, tarihBicim } from "@/lib/format";
import type { MakbuzBilgi } from "@/lib/veri/tahsilat";

const SIFAT: Record<string, string> = { MALIK: "Malik", KIRACI: "Kiracı", DIGER: "Diğer" };

/** Yazdırılabilir tahsilat makbuzu (şablon: docs/hukuk/sablonlar/makbuz.md). Kişisel kimlik/IBAN içermez. */
export function Makbuz({ m, a4 }: { m: MakbuzBilgi; a4?: boolean }) {
  const iptal = m.durum === "IPTAL";
  return (
    <article data-testid="makbuz" data-no={m.makbuzNo} data-durum={m.durum} aria-label={`Tahsilat makbuzu ${m.makbuzNo}`}
      className={cn("relative mx-auto overflow-hidden rounded-[var(--radius-card)] border border-border bg-card p-6 text-sm shadow-card print:rounded-none print:border-black print:shadow-none", a4 ? "max-w-[210mm]" : "max-w-[148mm]")}>
      {iptal && (
        <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="-rotate-12 rounded-lg border-4 border-danger px-6 py-2 text-5xl font-black tracking-widest text-danger/60">İPTAL</span>
        </div>
      )}
      <p className="mb-3 rounded bg-warning-soft px-2 py-1 text-xs font-semibold text-warning-text print:border print:border-black print:bg-transparent print:text-black" data-testid="makbuz-taslak">{m.taslakUyarisi}</p>
      <header className="flex items-start justify-between gap-3 border-b border-border pb-3">
        <div><h1 className="text-lg font-bold tracking-tight">TAHSİLAT MAKBUZU</h1><p className="text-muted-foreground print:text-black">{m.siteAdi}</p></div>
        <div className="text-right"><p className="text-xs text-muted-foreground print:text-black">Makbuz no</p><p className="text-base font-bold tabular-nums" data-testid="makbuz-no">{m.makbuzNo}</p><p className="text-xs tabular-nums">{tarihBicim(m.tarih)}</p></div>
      </header>

      <dl className="mt-3 grid grid-cols-[9rem_1fr] gap-x-3 gap-y-1.5">
        <dt className="text-muted-foreground print:text-black">Bağımsız bölüm</dt><dd>{m.blok ? `${m.blok} Blok / ` : ""}Daire {m.daireKod}</dd>
        <dt className="text-muted-foreground print:text-black">Borç sahibi</dt><dd>{m.malikAd}</dd>
        <dt className="text-muted-foreground print:text-black">Ödeyen</dt><dd>{m.odeyenAd ?? m.cariAd}{m.odeyenSifat ? ` (${SIFAT[m.odeyenSifat] ?? m.odeyenSifat})` : ""}</dd>
        <dt className="text-muted-foreground print:text-black">Ödeme şekli</dt><dd>{m.odemeSekli}</dd>
        <dt className="text-muted-foreground print:text-black">Kasa / banka</dt><dd>{m.kasaAd}{m.bankaRef ? ` · Ref: ${m.bankaRef}` : ""}</dd>
        {m.aciklama && <><dt className="text-muted-foreground print:text-black">Açıklama</dt><dd>{m.aciklama}</dd></>}
      </dl>

      <div className="mt-4 rounded-lg border border-border bg-muted/40 p-3 print:bg-transparent">
        <p className="text-xs text-muted-foreground print:text-black">Tahsil edilen tutar</p>
        <p className="text-2xl font-bold tabular-nums" data-testid="makbuz-tutar" data-kurus={m.tutarKurus}>{paraBicim(m.tutarKurus)}</p>
        <p className="text-sm" data-testid="makbuz-yazi">{m.tutarYazi}</p>
      </div>

      <h2 className="mt-4 text-sm font-semibold">Neye karşılık düştü?</h2>
      {m.dagilim.length === 0 ? <p className="mt-1 text-muted-foreground print:text-black">Açık borç yoktu; tutar avans olarak hesapta tutuldu.</p> : (
        <table className="mt-1 w-full border-collapse text-xs">
          <thead><tr className="border-b border-border text-left text-muted-foreground print:text-black"><th className="py-1.5 pr-2 font-medium">Dönem</th><th className="py-1.5 pr-2 font-medium">Kalem</th><th className="py-1.5 pr-2 text-right font-medium">Gecikme bedeli</th><th className="py-1.5 text-right font-medium">Ana borç</th></tr></thead>
          <tbody>
            {m.dagilim.map((d, i) => (
              <tr key={`${d.donem}-${d.kalemKodu}-${i}`} className="border-b border-border last:border-0" data-testid="makbuz-dagilim">
                <td className="py-1.5 pr-2 tabular-nums">{d.donem}</td><td className="py-1.5 pr-2">{d.kalemAd}</td>
                <td className="py-1.5 pr-2 text-right tabular-nums">{paraBicim(d.kapatilanTazminatKurus)}</td><td className="py-1.5 text-right tabular-nums">{paraBicim(d.kapatilanAnaparaKurus)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <span>Bu tahsilattan sonra kalan borç</span><Tutar kurus={m.kalanBorcKurus} tur="borc" className="print:text-black" />
      </p>
      {m.fazlaOdemeKurus > 0 && <p className="mt-1">Fazla ödeme: <strong>{paraBicim(m.fazlaOdemeKurus)}</strong>{m.fazlaOdemeIslemi ? ` — ${m.fazlaOdemeIslemi}` : ""}</p>}
      {m.kiraciOdemesi && <p className="mt-2 text-xs text-muted-foreground print:text-black">Not: Ödeme kiracı tarafından yapılmıştır; kiracı ile kat maliki arasındaki kira mahsubu taraflar arasındadır, site yönetimi mahsup hesaplamaz.</p>}
      {iptal && m.iptal && <p className="mt-3 rounded-lg border border-danger/40 p-2 text-xs" data-testid="makbuz-iptal-bilgi"><strong>İptal edildi</strong> ({tarihBicim(m.iptal.tarih)}): {m.iptal.gerekce}</p>}

      <footer className="mt-8 grid grid-cols-2 gap-6 text-xs">
        <div><p className="text-muted-foreground print:text-black">Tahsil eden</p><p className="font-medium">{m.tahsilEden}</p><div className="mt-8 border-t border-foreground pt-1">İmza</div></div>
        <div><p className="text-muted-foreground print:text-black">Ödeyen</p><p className="font-medium">{m.odeyenAd ?? m.cariAd}</p><div className="mt-8 border-t border-foreground pt-1">İmza</div></div>
      </footer>
      {m.fisNo != null && <p className="mt-3 text-[10px] text-muted-foreground print:text-black">Muhasebe fiş no: {m.fisNo}</p>}
    </article>
  );
}
