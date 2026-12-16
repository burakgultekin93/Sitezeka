"use client";
// Yönetici: belgeyi sakine aç/kapat. Varsayılan kapalı; her değişiklik denetim izine yazılır.
import * as React from "react";
import { AlertCircle, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { belgeSakineAcKapat } from "@/lib/veri/sakin-portal-actions";
import { tarihBicim } from "@/lib/format";

interface Belge { id: string; turAd: string; baslik: string; tarih: string; sakineAcik: boolean }

export function BelgeAnahtarlari({ ilk }: { ilk: Belge[] }) {
  const [belgeler, setBelgeler] = React.useState(ilk);
  const [hata, setHata] = React.useState<string | null>(null);
  const [mesgul, setMesgul] = React.useState<string | null>(null);
  async function degistir(b: Belge) {
    setMesgul(b.id); setHata(null);
    const r = await belgeSakineAcKapat(b.id, !b.sakineAcik);
    setMesgul(null);
    if (!r.ok) return setHata(r.hata);
    setBelgeler((l) => l.map((x) => (x.id === b.id ? { ...x, sakineAcik: r.belge.sakineAcik } : x)));
  }
  if (belgeler.length === 0) return <Card className="p-8 text-center text-muted-foreground" data-testid="belgeler-bos">Henüz belge yok. Genel kurul kararları ve bilanço burada listelenir.</Card>;
  return (
    <div className="space-y-3">
      {hata && <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      <Card className="divide-y divide-border" data-testid="belge-yonetim">
        {belgeler.map((b) => (
          <div key={b.id} className="flex items-center gap-3 p-4" data-testid="belge-yonetim-satir">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><FileText className="size-5" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{b.baslik}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Badge tone="neutral">{b.turAd}</Badge>{tarihBicim(b.tarih)}</p>
            </div>
            <span className="hidden text-sm sm:inline" aria-hidden>{b.sakineAcik ? "Sakine açık" : "Sakine kapalı"}</span>
            <button type="button" role="switch" aria-checked={b.sakineAcik} aria-label={`${b.baslik}: sakine açık`} disabled={mesgul === b.id} onClick={() => degistir(b)} data-testid="belge-anahtar"
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 ${b.sakineAcik ? "border-success bg-success" : "border-border bg-muted"}`}>
              <span className={`inline-block size-6 rounded-full bg-white shadow transition-transform ${b.sakineAcik ? "translate-x-7" : "translate-x-1"}`} />
            </button>
          </div>
        ))}
      </Card>
      <p className="text-xs text-muted-foreground">Sakinler yalnızca &quot;açık&quot; belgeleri görür. Belgelerdeki başkalarına ait kişisel veriler sakine gösterilirken maskelenir.</p>
    </div>
  );
}
