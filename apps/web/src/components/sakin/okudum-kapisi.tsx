"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { aydinlatmaOkunduKaydet } from "@/lib/veri/kvkk-actions";

/** Tam ekran "Okudum" kapısı. Okudum bir rıza değil, bilgilendirmenin okunduğunun kaydıdır. */
export function OkudumKapisi({ daire }: { daire: string }) {
  const router = useRouter();
  const [mesgul, basla] = React.useTransition();
  const [hata, setHata] = React.useState<string | null>(null);
  const okudum = () => basla(async () => {
    setHata(null);
    const r = await aydinlatmaOkunduKaydet(daire);
    if (!r.ok) return setHata(r.hata);
    router.refresh();
  });
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background px-4 py-8" role="dialog" aria-modal="true" aria-labelledby="kapi-baslik" data-testid="okudum-kapisi">
      <div className="mx-auto max-w-md space-y-5">
        <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><ShieldCheck className="size-7" aria-hidden /></span>
        <div>
          <h1 id="kapi-baslik" className="text-2xl font-semibold tracking-tight">Devam etmeden önce kısa bir bilgi</h1>
          <p className="mt-1 text-sm text-muted-foreground">Daire {daire} için portala hoş geldiniz.</p>
        </div>
        <Card className="space-y-3 p-5 text-base leading-relaxed">
          <p>Site yönetimi, aidat ve ödeme takibi için adınızı, daire bilginizi ve telefon numaranızı işler.</p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            <li>Bu bilgiler yalnızca site yönetimi hizmetleri için kullanılır.</li>
            <li>Başkalarının borç ve ödeme bilgilerini göremezsiniz; sizinkini de onlar göremez.</li>
            <li>Verilerinizle ilgili başvuru yapma hakkınız vardır.</li>
          </ul>
          <a href="/giris/kvkk/aydinlatma" target="_blank" rel="noreferrer" data-testid="kapi-metin" className="inline-flex min-h-12 items-center gap-1.5 font-medium text-primary underline">
            Metnin tamamı <ExternalLink className="size-4" aria-hidden /><span className="sr-only">(yeni sekmede açılır)</span>
          </a>
          <p className="text-xs text-muted-foreground">Metin taslaktır; avukat onayından sonra kesinleşir. &quot;Okudum&quot; bir onay veya rıza değildir; yalnızca okuduğunuzun kaydıdır.</p>
        </Card>
        <Button type="button" className="h-14 w-full text-base" disabled={mesgul} onClick={okudum} data-testid="kapi-okudum">Okudum, devam et</Button>
        {hata && <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      </div>
    </div>
  );
}
