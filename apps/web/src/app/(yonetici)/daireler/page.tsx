import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DurumRozeti, type OdemeDurumu } from "@/components/ui/badge";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { daireleriGetir } from "@/lib/veri/daireler";
import { Building2 } from "lucide-react";

const BLOKLAR = ["A", "B", "C"] as const;

export const dynamic = "force-dynamic";

export default async function DairelerSayfasi({ searchParams }: { searchParams: Promise<{ blok?: string }> }) {
  const { blok } = await searchParams;
  const secili = BLOKLAR.find((b) => b === blok);
  const liste = (await daireleriGetir()).filter((d) => !secili || d.blok === secili);

  const satirlar = liste.map((d) => {
    const durum: OdemeDurumu = d.borcKurus === 0 ? "ODENDI" : d.gecikmis ? "GECIKMIS" : "BEKLIYOR";
    return { d, borc: d.borcKurus, durum };
  });

  return (
    <>
      <SayfaBasligi baslik="Daireler" aciklama={`${liste.length} daire. Bir daireye tıklayarak kalem kalem borç durumunu görün.`} />
      <nav aria-label="Blok filtresi" className="mb-4 flex flex-wrap gap-2">
        {[{ k: undefined, ad: "Tümü" }, ...BLOKLAR.map((b) => ({ k: b, ad: `${b} Blok` }))].map(({ k, ad }) => {
          const aktif = k === secili;
          return (
            <LinkButton
              key={ad}
              href={k ? `/daireler?blok=${k}` : "/daireler"}
              variant={aktif ? "default" : "outline"}
              size="sm"
              aria-current={aktif ? "true" : undefined}
              className="h-11 min-w-16"
            >
              {ad}
            </LinkButton>
          );
        })}
      </nav>

      {satirlar.length === 0 ? (
        <BosDurum ikon={Building2} baslik="Bu blokta daire yok" aciklama="Başka bir blok seçin ya da filtreyi kaldırın." eylem={{ href: "/daireler", etiket: "Tümünü göster" }} />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <caption className="sr-only">Daire listesi</caption>
            <THead>
              <TR className="hover:bg-transparent">
                <TH>Daire</TH>
                <TH className="hidden sm:table-cell">Sakin</TH>
                <TH>Durum</TH>
                <TH align="right">Güncel borç</TH>
                <TH className="w-32"><span className="sr-only">İşlem</span></TH>
              </TR>
            </THead>
            <TBody>
              {satirlar.map(({ d, borc, durum }) => (
                <TR key={d.id}>
                  <TD className="font-semibold whitespace-nowrap">{d.id}</TD>
                  <TD className="hidden sm:table-cell">{d.sakin}</TD>
                  <TD><DurumRozeti durum={durum} /></TD>
                  <TD align="right"><Tutar kurus={borc} tur="borc" /></TD>
                  <TD>
                    <LinkButton href={`/bakiye/${d.id}`} variant="ghost" size="sm" aria-label={`${d.id} bakiyesini aç`}>
                      Bakiye
                    </LinkButton>
                    <a href={`/sakin/${d.id}`} target="_blank" rel="noopener noreferrer" className="block px-3 py-1 text-xs font-medium text-primary underline-offset-2 hover:underline" aria-label={`${d.id} dairesini sakin gözüyle aç (yeni sekme)`}>
                      Sakin gözüyle
                    </a>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}
    </>
  );
}
