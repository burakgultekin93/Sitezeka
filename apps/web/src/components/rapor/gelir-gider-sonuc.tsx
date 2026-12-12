import { paraBicim } from "@/lib/format";
import { cn } from "@/lib/utils";

const sonucMetni = (v: number) => `${paraBicim(Math.abs(v))} ${v >= 0 ? "fazla" : "açık"}`;
const renk = (v: number) => (v === 0 ? "text-muted-foreground" : v > 0 ? "text-success-text" : "text-warning-text"); // açık = koyu turuncu (agresif kırmızı değil)

/** Gelir-gider tek satır sonuç: "Nakit sonuç X · Doğan sonuç Y". Rakamlar raporun özetinden (hesap burada yapılmaz). */
export function GelirGiderSonuc({ ozet }: { ozet: Record<string, number> }) {
  const nakit = ozet.nakitFazla ?? 0, dogan = ozet.doganFazla ?? 0;
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card px-4 py-3" data-testid="gg-sonuc">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-base">
        <span><span className="text-muted-foreground">Nakit sonuç</span> <strong data-testid="gg-nakit-sonuc" data-kurus={nakit} className={cn("tabular-nums", renk(nakit))}>{sonucMetni(nakit)}</strong></span>
        <span aria-hidden className="text-muted-foreground">·</span>
        <span><span className="text-muted-foreground">Doğan sonuç</span> <strong data-testid="gg-dogan-sonuc" data-kurus={dogan} className={cn("tabular-nums", renk(dogan))}>{sonucMetni(dogan)}</strong></span>
      </p>
      {(ozet.uyeTahsilatToplam ?? 0) !== 0 && (
        <p className="mt-2 text-sm" data-testid="gg-uye-tahsilat" data-kurus={ozet.uyeTahsilatToplam}>
          <span className="text-muted-foreground">Bu dönem kasaya giren üye tahsilatı</span> <strong className="tabular-nums">{paraBicim(ozet.uyeTahsilatToplam!)}</strong>
          <span className="text-xs text-muted-foreground"> — gelir kalemlerine {paraBicim(ozet.uyeTahsilatGelir ?? 0)} · devir/işletme avansı {paraBicim(ozet.uyeTahsilatGelirDisi ?? 0)} · avans (peşin ödeme) {paraBicim(ozet.avansAlinan ?? 0)}. Ödemenin hangi tahakkuka mahsup edildiği ve vadesi bu rakamı değiştirmez.</span>
        </p>
      )}
      <p className="mt-1 text-xs text-muted-foreground">Nakit: kasaya/bankaya giren ve çıkan. Doğan: bu dönemde borçlandırılan gelir ve işlenen gider. Aradaki fark hata değildir.</p>
      {((ozet.avansAlinan ?? 0) !== 0 || (ozet.avansMahsup ?? 0) !== 0 || (ozet.giderDisiOdeme ?? 0) !== 0) && (
        <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-2 text-xs text-muted-foreground" data-testid="gg-gri-ozet">
          <span className="font-medium uppercase tracking-wide">Gelir/gider değil:</span>
          {(ozet.avansAlinan ?? 0) !== 0 && <div className="flex gap-1"><dt>Alınan avans (peşin ödeme, vadesi gelince borca mahsup edilir)</dt><dd className="tabular-nums">{paraBicim(ozet.avansAlinan!)}</dd></div>}
          {(ozet.avansMahsup ?? 0) !== 0 && <div className="flex gap-1"><dt>Avans mahsubu (kasaya girmez)</dt><dd className="tabular-nums">{paraBicim(ozet.avansMahsup!)}</dd></div>}
          {(ozet.giderDisiOdeme ?? 0) !== 0 && <div className="flex gap-1"><dt>Gider dışı ödeme</dt><dd className="tabular-nums">{paraBicim(ozet.giderDisiOdeme!)}</dd></div>}
        </dl>
      )}
    </div>
  );
}
