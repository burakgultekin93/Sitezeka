import { Clock, ScrollText, ShieldCheck } from "lucide-react";
import { HukukTaslakSeridi } from "@/components/ortak/taslak-seridi";
import { Markdown } from "./md";
import { YazdirDugmesi } from "./yazdir-dugmesi";
import { HUKUK_NOTU } from "@/lib/hukuk-not";
import { kvkkDegerlerGetir, kvkkOku, okumaSuresiDk, type KvkkMetin } from "@/lib/kvkk";

/** Okuma görünümü: metnin altında nötr hukuk notu görünür. */
export async function MetinGorunumu({ m }: { m: KvkkMetin }) {
  const kaynak = kvkkOku(m);
  const degerler = await kvkkDegerlerGetir();
  return (
    <article data-testid="kvkk-metin" className="rounded-xl border border-border bg-card p-5 sm:p-8">
      <HukukTaslakSeridi />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><ScrollText className="size-5" aria-hidden /></span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>{m.no}</span>
              <span className="inline-flex items-center gap-1"><ShieldCheck className="size-3.5" aria-hidden />Kimler görür: {m.kim}</span>
              <span className="inline-flex items-center gap-1" data-testid="kvkk-sure"><Clock className="size-3.5" aria-hidden />Okuma süresi: yaklaşık {okumaSuresiDk(kaynak)} dk</span>
            </p>
            <h2 className="mt-1 text-xl font-semibold leading-snug">{m.baslik}</h2>
          </div>
        </div>
        <YazdirDugmesi />
      </div>
      <div className="mt-2"><Markdown kaynak={kaynak} degerler={degerler} /></div>
      <p role="note" data-testid="kvkk-taslak" className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">{HUKUK_NOTU}</p>
    </article>
  );
}
