import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText, FolderOpen } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { sakinBelgeleri } from "@/lib/veri/sakin-portal-actions";
import { OnizlemeSeridi } from "@/components/sakin/onizleme-seridi";
import { onizlemeModu } from "@/lib/veri/sakin-erisim";
import { tarihBicim } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Belgeler · Doku Yönetim" };

export default async function BelgelerSayfasi({ params, searchParams }: { params: Promise<{ daire: string }>; searchParams: Promise<{ onizleme?: string }> }) {
  const { daire } = await params;
  const onizleme = await onizlemeModu((await searchParams).onizleme === "1");
  const s = await sakinBelgeleri(decodeURIComponent(daire));
  if (!s.ok) notFound();
  const kod = decodeURIComponent(daire).toUpperCase();
  return (
    <div className="space-y-5">
      {onizleme && <OnizlemeSeridi />}
      <div>
        <LinkButton href={`/sakin/${kod}${onizleme ? "?onizleme=1" : ""}`} variant="ghost" size="sm" className="-ml-3"><ArrowLeft /> Ana ekran</LinkButton>
        <h1 className="text-2xl font-semibold tracking-tight">Belgeler</h1>
        <p className="text-sm text-muted-foreground">Site yönetiminin sizinle paylaştığı kararlar ve raporlar.</p>
      </div>
      {s.belgeler.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-8 text-center" data-testid="belge-bos">
          <FolderOpen className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">Henüz paylaşılan belge yok.</p>
          <p className="text-sm text-muted-foreground">Yönetim bir belgeyi paylaştığında burada görünür.</p>
        </Card>
      ) : (
        <Card className="divide-y divide-border" data-testid="belge-listesi">
          {s.belgeler.map((b) => (
            <div key={b.id} className="flex items-center gap-3 p-4" data-testid="belge-satir">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><FileText className="size-5" aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{b.baslik}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Badge tone="neutral">{b.turAd}</Badge>{tarihBicim(b.tarih)}</p>
              </div>
              <a href={`/sakin/${kod}/belgeler/${b.id}/indir`} target="_blank" rel="noreferrer" data-testid="belge-gor" aria-label={`${b.baslik} belgesini görüntüle (yeni sekmede açılır)`}
                className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium text-primary hover:bg-muted">Görüntüle <ExternalLink className="size-4" aria-hidden /></a>
            </div>
          ))}
        </Card>
      )}
      <p className="text-xs text-muted-foreground">Belgeler bilgi amaçlıdır; başkalarına ait kişisel veriler maskelenmiştir.</p>
    </div>
  );
}
