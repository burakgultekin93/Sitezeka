import { Building2, LinkIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DavetGirisi } from "@/components/sakin/davet-girisi";
import { demoModuAcik } from "@/lib/oturum-imza";
import { sakinDavetJetonBilgi } from "@/lib/veri/sakin-davet-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sakin portalı daveti · Doku Yönetim" };

/** Herkese açık davet bağlantısı (P1-1 A1). Daire kodu gösterilmez; yalnız maskeli telefon + site adı. */
export default async function DavetSayfasi({ params }: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await params;
  const bilgi = await sakinDavetJetonBilgi(decodeURIComponent(jeton));
  return (
    <div className="min-h-dvh bg-background">
      <main className="mx-auto max-w-md space-y-5 px-4 py-8">
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Building2 className="size-6" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold leading-tight" data-testid="davet-site">{bilgi.gecerli ? bilgi.siteAd : "Sakin portalı"}</p>
            <p className="text-sm text-muted-foreground">Sakin portalı</p>
          </div>
          {demoModuAcik() && <Badge tone="accent">DEMO</Badge>}
        </div>
        {bilgi.gecerli ? (
          <>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Hoş geldiniz</h1>
              <p className="mt-1 text-base text-muted-foreground">Borç ve ödeme bilgilerinize girmek için telefonunuza bir kod göndereceğiz. Şifre gerekmez.</p>
            </div>
            <DavetGirisi jeton={decodeURIComponent(jeton)} telefonMaskeli={bilgi.telefonMaskeli} />
          </>
        ) : (
          <Card className="space-y-3 p-6 text-center" data-testid="davet-gecersiz" role="alert">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-warning-soft text-warning-text"><LinkIcon className="size-7" aria-hidden /></span>
            <h1 className="text-xl font-semibold">Bağlantı kullanılamıyor</h1>
            <p className="text-sm text-muted-foreground">{bilgi.hata}</p>
          </Card>
        )}
      </main>
    </div>
  );
}
