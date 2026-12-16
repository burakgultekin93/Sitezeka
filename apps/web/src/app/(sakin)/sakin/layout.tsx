import type { ReactNode } from "react";
import { Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { demoModuAcik } from "@/lib/oturum-imza";
import { redirect } from "next/navigation";
import { OturumHatasi, YetkiHatasi } from "@/lib/oturum";
import { siteGetir } from "@/lib/veri/daireler";

export default async function SakinYerlesimi({ children }: { children: ReactNode }) {
  // SK-1: oturum yoksa / siteye yetki yoksa 500 değil: girişe yönlendir (middleware atlanmış olsa bile).
  let SITE_ADI: string;
  try { SITE_ADI = (await siteGetir()).ad; } catch (e) {
    if (e instanceof OturumHatasi || e instanceof YetkiHatasi) redirect("/giris");
    throw e;
  }
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-md md:max-w-3xl items-center gap-3 px-4 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold leading-tight">{SITE_ADI}</p>
            <p className="text-xs text-muted-foreground">Sakin portalı</p>
          </div>
          {demoModuAcik() && <Badge tone="accent">DEMO · sahte veri</Badge>}
        </div>
      </header>
      <main className="mx-auto max-w-md md:max-w-3xl px-4 pb-16 pt-5">{children}</main>
      <footer className="mx-auto max-w-md md:max-w-3xl px-4 pb-10 text-sm" data-testid="sakin-altbilgi">
        <Link href="/giris/kvkk/aydinlatma" className="inline-flex min-h-11 items-center text-primary underline">Aydınlatma metni</Link>
        <span aria-hidden> · </span>
        <Link href="/giris/kvkk/basvuru" className="inline-flex min-h-11 items-center text-primary underline">KVKK başvurusu</Link>
      </footer>
    </div>
  );
}
