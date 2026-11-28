import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Sihirbaz } from "@/components/genel-kurul/sihirbaz";
import { genelKurulEkranVeri } from "@/lib/veri/genel-kurul-ekran";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const veri = await genelKurulEkranVeri();
  return (
    <>
      <SayfaBasligi baslik="Genel Kurul" aciklama="Çağrıdan karar defterine: yöneticinin 2 günlük işi 4 adımda, yaklaşık 5 dakikada." />
      <Sihirbaz veri={veri} />
    </>
  );
}
