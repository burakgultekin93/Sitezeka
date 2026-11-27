import { bakiyeHesapla } from "@sitezeka/hesap";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DurumRozeti, type OdemeDurumu } from "@/components/ui/badge";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { BUGUN, daireBorclariOdemeleri, daireler } from "@/lib/demo-veri";
import { Building2 } from "lucide-react";

const BLOKLAR = ["A", "B", "C"] as const;

export default async function DairelerSayfasi({ searchParams }: { searchParams: Promise<{ blok?: string }> }) {
  const { blok } = await searchParams;
  const secili = BLOKLAR.find((b) => b === blok);
  const liste = daireler.filter((d) => !secili || d.blok === secili);

  const satirlar = liste.map((d) => {
    const { borclar, odemeler } = daireBorclariOdemeleri(d);
    const s = bakiyeHesapla(borclar, odemeler, BUGUN);
    const gecikmis = s.borclar.some((b) => b.toplamKurus > 0 && b.vade < BUGUN);
    const durum: OdemeDurumu = s.borcBakiyesiKurus === 0 ? "ODENDI" : gecikmis ? "GECIKMIS" : "BEKLIYOR";
    return { d, borc: s.borcBakiyesiKurus, durum };
  });

  return (
    <>
      <SayfaBasligi baslik="Daireler" aciklama="Bir daireye tıklayarak kalem kalem borç durumunu görün." />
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
                <TH>Sakin</TH>
                <TH>Durum</TH>
                <TH align="right">Güncel borç</TH>
                <TH className="w-28"><span className="sr-only">İşlem</span></TH>
              </TR>
            </THead>
            <TBody>
              {satirlar.map(({ d, borc, durum }) => (
                <TR key={d.id}>
                  <TD className="font-semibold">{d.id}</TD>
                  <TD>{d.sakin}</TD>
                  <TD><DurumRozeti durum={durum} /></TD>
                  <TD align="right"><Tutar kurus={borc} tur="borc" /></TD>
                  <TD>
                    <LinkButton href={`/bakiye/${d.id}`} variant="ghost" size="sm" aria-label={`${d.id} bakiyesini aç`}>
                      Bakiye
                    </LinkButton>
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
