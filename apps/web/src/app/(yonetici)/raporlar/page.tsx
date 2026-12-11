import Link from "next/link";
import { ArrowRight, Zap } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Card } from "@/components/ui/card";
import { birimEtiketi, birimMetni } from "@/lib/birim";
import { siteGetir } from "@/lib/veri/daireler";
import { kullaniciGostergesi } from "@/lib/oturum";
import { KISAYOLLAR, PROFIL_ADI, RAPOR_BASLIKLARI, varsayilanProfil, type KisayolProfili } from "@/components/rapor/rapor-katalog";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PROFILLER = Object.keys(PROFIL_ADI) as KisayolProfili[];

export default async function RaporlarSayfasi({ searchParams }: { searchParams: Promise<{ profil?: string }> }) {
  const sp = await searchParams;
  const [site, kg] = await Promise.all([siteGetir(), kullaniciGostergesi().catch(() => null)]);
  const b = birimEtiketi(site);
  const rol = kg?.gercekRol ?? "YONETICI";
  const yonetici = rol === "YONETICI";
  const varsayilan = varsayilanProfil(rol);
  // Yalnız yönetici başka kişilerin şeridini önizleyebilir (örn. muhasebeciye ne göstereceğini görmek için); diğer roller kendi şeridini görür.
  const profil: KisayolProfili = yonetici && PROFILLER.includes(sp.profil as KisayolProfili) ? (sp.profil as KisayolProfili) : varsayilan;

  return (
    <>
      <SayfaBasligi baslik="Raporlar" aciklama="En sık kullandıklarınız üstte. Rakamlar defterden gelir, elle girilmez." />

      <section aria-labelledby="sik-baslik" data-testid="rapor-kisayol" data-profil={profil} className="mb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="sik-baslik" className="inline-flex items-center gap-2 text-sm font-semibold"><Zap className="size-4 text-primary" aria-hidden /> En sık kullanılanlar <span className="font-normal text-muted-foreground">· {PROFIL_ADI[profil]}</span></h2>
          {yonetici && (
            <nav aria-label="Kısayol profili" className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
              {PROFILLER.map((p) => (
                <Link key={p} href={p === varsayilan ? "/raporlar" : `/raporlar?profil=${p}`} prefetch={false} aria-current={p === profil ? "true" : undefined} data-testid={`profil-${p}`}
                  className={cn("flex h-10 items-center rounded-md px-3 text-sm font-medium", p === profil ? "bg-card shadow-card" : "text-muted-foreground hover:text-foreground")}>{PROFIL_ADI[p]}</Link>
              ))}
            </nav>
          )}
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {KISAYOLLAR[profil].map((k) => (
            <li key={k.ad}>
              <Link href={k.href} prefetch={false} data-testid="rapor-kisayol-karti" className="group flex min-h-20 items-center gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card transition-shadow hover:shadow-md">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><k.ikon className="size-5" aria-hidden /></span>
                <span className="min-w-0"><span className="block text-sm font-semibold leading-snug">{k.ad}</span><span className="block text-xs text-muted-foreground">{k.not}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <h2 className="mb-3 text-sm font-semibold">Tüm raporlar</h2>
      <div className="grid gap-4">
        {RAPOR_BASLIKLARI.map((g) => (
          <Card key={g.kod} className="grid gap-x-8 gap-y-4 p-5 lg:grid-cols-[18rem_1fr]" data-testid="rapor-grubu" data-baslik={g.kod}>
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><g.ikon className="size-5" aria-hidden /></span>
              <div>
                <h3 className="text-base font-semibold">{g.ad}</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">{birimMetni(g.aciklama, b)}</p>
              </div>
            </div>
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {g.raporlar.map((r) => (
                <li key={r.tur} className="border-b border-border last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0">
                  <Link href={`/raporlar/${r.tur}`} prefetch={false} data-testid={`rapor-karti-${r.tur}`} className="group flex min-h-14 items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold group-hover:text-primary">{r.ad}</span>
                      <span className="block text-xs text-muted-foreground">{birimMetni(r.aciklama, b)}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
