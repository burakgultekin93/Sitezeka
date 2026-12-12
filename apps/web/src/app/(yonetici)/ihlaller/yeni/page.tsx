import { redirect } from "next/navigation";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { YeniIhlalFormu } from "@/components/ihlal/yeni-ihlal-formu";
import { TaslakSeridi } from "@/components/ihlal/ortak";
import { ihlalAyariGetir } from "@/lib/veri/ihlal-actions";
import { BUGUN, daireleriGetir } from "@/lib/veri/daireler";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yeni ihlal kaydı" };

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ daire?: string }> }) {
  const q = await searchParams;
  const ayar = await ihlalAyariGetir();
  if (!ayar.ok || !ayar.ayar.ihlalModulu) redirect("/ihlaller");
  const daireler = await daireleriGetir();
  return (
    <>
      <SayfaBasligi baslik="Yeni ihlal kaydı" aciklama="Olayı olgusal yazın. Kayıt silinmez; yanlışsa iptal edilir." />
      <TaslakSeridi />
      <YeniIhlalFormu daireKodlari={daireler.map((d) => ({ kod: d.id, malik: d.malikler.join("; ") || d.sakin, kiraci: d.kiraci }))} bugun={BUGUN} onDaire={q.daire} />
    </>
  );
}
