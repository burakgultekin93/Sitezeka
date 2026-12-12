import { ONERI_SORULARI } from "@sitezeka/asistan";
import { AsistanEkrani } from "@/components/asistan/asistan-ekrani";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { taslaklariListele } from "@/lib/veri/asistan-actions";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ soru?: string }> }) {
  const { soru } = await searchParams;
  const kayitlilar = await taslaklariListele();
  return (
    <>
      <SayfaBasligi baslik="AI Asistan" aciklama="Sorunuzu yazın; asistan hesap motorundan bakar, taslak yazar. Siz onaylamadan hiçbir şey gönderilmez." />
      <AsistanEkrani oneriler={ONERI_SORULARI} kayitlilar={kayitlilar} baslangicSorusu={soru?.slice(0, 1000)} />
    </>
  );
}
