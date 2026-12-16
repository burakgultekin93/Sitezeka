"use client";
// KI-2: sakin portalı "Ceza ve ihlaller" kartı. Yalnız kendi bölümünün kayıtları; foto ve tanık yoktur. Bilgi metni her zaman görünür (R-01).
import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tutar } from "@/components/tutar";
import { sonraYenile } from "@/lib/istemci-yenile";
import { tarihBicim } from "@/lib/format";
import { sakinItirazEt } from "@/lib/veri/ihlal-actions";
import type { SakinCezaSatiri } from "@/lib/veri/ihlal";
import { BilgiMetniKutusu } from "@/components/ihlal/ortak";

const DURUM: Record<SakinCezaSatiri["durum"], { ad: string; tone: "warning" | "accent" | "success" | "neutral" }> = {
  AKTIF: { ad: "Ceza", tone: "warning" }, ITIRAZLI: { ad: "İtirazınız incelemede", tone: "accent" }, KESINLESTI: { ad: "Kesinleşti", tone: "success" }, IPTAL: { ad: "İptal edildi", tone: "neutral" },
};

function Satir({ c, daire, salt }: { c: SakinCezaSatiri; daire: string; salt: boolean }) {
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const [formAcik, setFormAcik] = React.useState(false);
  const [gerekce, setGerekce] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [tamam, setTamam] = React.useState(false);
  const d = DURUM[c.durum];
  const gonder = () => basla(async () => {
    setHata(null);
    const s = await sakinItirazEt(daire, c.cezaId, gerekce.trim());
    if (!s.ok) return setHata(s.hata);
    setTamam(true); setFormAcik(false);
    sonraYenile(router);
  });
  return (
    <li className="space-y-3 p-4" data-testid="sakin-ceza-satir" data-durum={c.durum}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium">{c.ihlalTuru}</p>
          <p className="text-xs text-muted-foreground">{tarihBicim(c.ihlalTarihi)} · {c.yer}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Tutar kurus={c.tutarKurus} tur="borc" className={c.durum === "IPTAL" ? "line-through text-muted-foreground" : ""} />
          <Badge tone={d.tone} data-testid="sakin-ceza-durum">{d.ad}</Badge>
        </div>
      </div>
      <p className="text-xs font-medium text-muted-foreground" data-testid="sakin-ceza-etiket">{c.kisaEtiket}</p>
      <BilgiMetniKutusu metin={c.bilgiMetni} dayanakVar={c.dayanakTuru === "YP_MADDESI"} testid="sakin-bilgi-metni" />
      <p className="text-xs text-muted-foreground" data-testid="sakin-tutanak">{c.tutanakOzeti}</p>
      {c.itiraz.dugmeGorunur && !tamam && !salt && (
        formAcik ? (
          <div className="space-y-2 rounded-lg border border-border p-3" data-testid="sakin-itiraz-form">
            <label className="grid gap-1 text-sm font-medium">İtiraz gerekçeniz
              <textarea value={gerekce} onChange={(e) => setGerekce(e.target.value)} rows={3} className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm" data-testid="sakin-itiraz-gerekce" />
            </label>
            <p className="text-xs text-muted-foreground">İtiraz, mahkemeye başvuru hakkınızı etkilemez.</p>
            {hata && <p role="alert" className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-text" data-testid="sakin-itiraz-hata">{hata}</p>}
            <div className="flex flex-wrap gap-2"><Button className="h-12" disabled={bekliyor || gerekce.trim().length < 3} onClick={gonder} data-testid="sakin-itiraz-gonder">İtirazı gönder</Button><Button variant="ghost" className="h-12" onClick={() => setFormAcik(false)}>Vazgeç</Button></div>
          </div>
        ) : (
          <div>
            <Button variant="outline" className="h-12 w-full sm:w-auto" onClick={() => setFormAcik(true)} data-testid="sakin-itiraz-ac">İtiraz et</Button>
            <p className="mt-1 text-xs text-muted-foreground" data-testid="sakin-itiraz-kalan">İtiraz için {c.itiraz.kalanGun} gün kaldı (son gün {tarihBicim(c.itiraz.sonTarih)}).</p>
          </div>
        )
      )}
      {tamam && <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success-text" data-testid="sakin-itiraz-tamam">İtirazınız alındı. Yönetim inceleyip size dönecek.</p>}
      {!c.itiraz.dugmeGorunur && !tamam && c.itiraz.neden && <p className="text-xs text-muted-foreground" data-testid="sakin-itiraz-neden">{c.itiraz.neden}</p>}
    </li>
  );
}

export function SakinCezaKarti({ daire, cezalar, salt }: { daire: string; cezalar: SakinCezaSatiri[]; salt: boolean }) {
  if (cezalar.length === 0) return null;
  return (
    <section aria-labelledby="ceza-baslik" data-testid="sakin-ceza-karti">
      <h2 id="ceza-baslik" className="mb-2 flex items-center gap-2 text-lg font-semibold"><ShieldAlert className="size-5 text-primary" aria-hidden /> Ceza ve ihlaller</h2>
      <Card className="divide-y divide-border"><ul className="divide-y divide-border">{cezalar.map((c) => <Satir key={c.cezaId} c={c} daire={daire} salt={salt} />)}</ul></Card>
    </section>
  );
}
