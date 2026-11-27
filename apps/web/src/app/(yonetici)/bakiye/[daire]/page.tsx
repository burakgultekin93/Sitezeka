import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { bakiyeHesapla } from "@sitezeka/hesap";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BakiyeGorunum } from "@/components/bakiye-gorunum";
import { BUGUN, daireBorclariOdemeleri, daireBul } from "@/lib/demo-veri";
import { KALEM_ADI, tarihBicim } from "@/lib/format";

export default async function BakiyeSayfasi({ params }: { params: Promise<{ daire: string }> }) {
  const { daire: id } = await params;
  const d = daireBul(decodeURIComponent(id));
  if (!d) notFound();

  const { borclar, odemeler } = daireBorclariOdemeleri(d);
  const s = bakiyeHesapla(borclar, odemeler, BUGUN);
  const kartlar = ["AIDAT", "YAKIT", "DEMIRBAS"].map((kalem) => {
    const k = s.kalemBakiyeleri[kalem] ?? { anaparaKurus: 0, tazminatKurus: 0, toplamKurus: 0 };
    return { kalem, ad: KALEM_ADI[kalem] ?? kalem, anaparaKurus: k.anaparaKurus, gecikmeKurus: k.tazminatKurus, toplamKurus: k.toplamKurus };
  });
  const satirlar = s.borclar.map((b) => ({
    id: b.id,
    ad: KALEM_ADI[b.kalem] ?? b.kalem,
    vade: tarihBicim(b.vade),
    anaparaKurus: b.anaparaKurus,
    gecikmeKurus: b.tazminatKurus,
    toplamKurus: b.toplamKurus,
  }));

  return (
    <>
      <Link href="/daireler" className="mb-3 inline-flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden /> Daireler
      </Link>
      <SayfaBasligi baslik={`${d.id} · ${d.sakin}`} aciklama={`Bakiye durumu, ${tarihBicim(BUGUN)} itibarıyla`} />
      <BakiyeGorunum kartlar={kartlar} satirlar={satirlar} toplamKurus={s.borcBakiyesiKurus} alacakKurus={s.alacakBakiyesiKurus} />
    </>
  );
}
