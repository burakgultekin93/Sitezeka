import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Card } from "@/components/ui/card";
import { birimEtiketi, birimMetni } from "@/lib/birim";
import { siteGetir } from "@/lib/veri/daireler";
import { RAPOR_GRUPLARI } from "@/components/rapor/rapor-katalog";

export const dynamic = "force-dynamic";

export default async function RaporlarSayfasi() {
  const b = birimEtiketi(await siteGetir());
  return (
    <>
      <SayfaBasligi baslik="Raporlar" aciklama="Bir rapor seçin, dönemi belirleyin; Excel'e aktarın ya da yazdırın. Tüm rakamlar defterden gelir, elle girilmez." />
      <div className="grid gap-8">
        {RAPOR_GRUPLARI.map((g) => (
          <section key={g.ad} aria-labelledby={`grup-${g.ad}`} data-testid="rapor-grubu">
            <h2 id={`grup-${g.ad}`} className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{g.ad}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {g.raporlar.map((r) => (
                <li key={r.tur}>
                  <Link href={`/raporlar/${r.tur}`} data-testid={`rapor-karti-${r.tur}`} className="group block h-full rounded-[var(--radius-card)]">
                    <Card className="flex h-full items-start gap-4 p-4 transition-shadow group-hover:shadow-md">
                      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><r.ikon className="size-5" aria-hidden /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-semibold">{r.ad}</span>
                        <span className="mt-0.5 block text-sm text-muted-foreground">{birimMetni(r.aciklama, b)}</span>
                      </span>
                      <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden />
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
