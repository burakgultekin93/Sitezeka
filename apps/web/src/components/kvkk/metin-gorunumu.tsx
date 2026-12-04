import { Markdown } from "./md";
import { YazdirDugmesi } from "./yazdir-dugmesi";
import { kvkkOku, type KvkkMetin } from "@/lib/kvkk";

/** Okuma görünümü: her metnin başında TASLAK şeridi görünür kalır. */
export function MetinGorunumu({ m }: { m: KvkkMetin }) {
  return (
    <article data-testid="kvkk-metin" className="rounded-xl border border-border bg-card p-5">
      <div role="note" data-testid="kvkk-taslak" className="rounded-lg border border-warning-text/40 bg-warning-soft px-3 py-2 text-sm font-semibold text-warning-text">
        TASLAK — AVUKAT ONAYI BEKLİYOR
      </div>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted-foreground">{m.no} · Kimler görür: {m.kim}</p>
          <h2 className="text-lg font-semibold">{m.baslik}</h2>
        </div>
        <YazdirDugmesi />
      </div>
      <Markdown kaynak={kvkkOku(m)} />
    </article>
  );
}
