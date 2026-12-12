import { demoModuAcik } from "@/lib/oturum-imza";
import { redirect } from "next/navigation";
import { OturumHatasi, YetkiHatasi, aktifBaglam } from "@/lib/oturum";
import { KeyRound } from "lucide-react";
import { Card } from "@/components/ui/card";
import { YardimDugmesi } from "@/components/yardim/yardim-dugmesi";
import { LinkButton } from "@/components/ui/button";
import { daireleriGetir, siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi } from "@/lib/birim";

export const dynamic = "force-dynamic";

export default async function SakinGiris({ searchParams }: { searchParams: Promise<{ blok?: string }> }) {
  const { blok } = await searchParams;
  const b = await aktifBaglam().catch((e) => { if (e instanceof OturumHatasi || e instanceof YetkiHatasi) redirect("/giris"); throw e; });
  if (b.roller.includes("SAKIN") && !b.roller.includes("YONETICI")) redirect(b.daireKod ? `/sakin/${encodeURIComponent(b.daireKod)}` : "/giris"); // sakin daire listesini göremez
  const daireler = await daireleriGetir();
  const birim = birimEtiketi(await siteGetir());
  const varsayilan = birim.tekil === "Daire";
  const bloklar = [...new Set(daireler.map((d) => d.blok))];
  const secili = bloklar.find((b) => b === blok);
  const liste = daireler.filter((d) => d.blok === secili);

  return (
    <>
      <div className="flex items-center gap-2"><h1 className="text-2xl font-semibold tracking-tight">{varsayilan ? "Dairenizi seçin" : `${birim.tekil} seçin`}</h1><YardimDugmesi yol="/sakin" /></div>
      <p className="mt-1 text-muted-foreground">Borcunuzu, ödemelerinizi ve paranızın nereye gittiğini görün.</p>

      <h2 className="mt-6 text-sm font-semibold">1. Bloğunuz</h2>
      <nav aria-label="Blok seçimi" className="mt-2 grid grid-cols-3 gap-2">
        {bloklar.map((b) => (
          <LinkButton key={b} href={`/sakin?blok=${b}`} variant={b === secili ? "default" : "outline"} className="h-14 text-base" aria-current={b === secili ? "true" : undefined}>
            {b} Blok
          </LinkButton>
        ))}
      </nav>

      {secili && (
        <>
          <h2 className="mt-6 text-sm font-semibold">2. {varsayilan ? "Daireniz" : birim.tekil}</h2>
          <nav aria-label={`${birim.tekil} seçimi`} className="mt-2 grid grid-cols-4 gap-2">
            {liste.map((d) => (
              <LinkButton key={d.id} href={`/sakin/${d.id}`} variant="outline" className="h-14 text-base font-semibold">
                {d.id}
              </LinkButton>
            ))}
          </nav>
        </>
      )}

      <Card className="mt-8 flex items-start gap-3 bg-muted p-4 shadow-none">
        <KeyRound className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">{demoModuAcik() ? "Demo: gerçek girişte telefonunuza tek kullanımlık kod gelir." : "Giriş kodunu yöneticinizden alırsınız."}</p>
      </Card>
    </>
  );
}
