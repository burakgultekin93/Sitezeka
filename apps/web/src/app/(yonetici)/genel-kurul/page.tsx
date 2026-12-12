import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Sihirbaz } from "@/components/genel-kurul/sihirbaz";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Users } from "lucide-react";
import { genelKurulEkranVeri } from "@/lib/veri/genel-kurul-ekran";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const veri = await genelKurulEkranVeri();
  return (
    <>
      <SayfaBasligi baslik="Genel Kurul" aciklama="Çağrıdan karar defterine: yöneticinin 2 günlük işi 4 adımda, yaklaşık 5 dakikada." />
      {veri.malikler.length === 0
        ? <BosDurum ikon={Users} baslik="Toplantı için malik listesi gerekli" aciklama="Hazirun ve oylama kat maliklerine göre yapılır; önce daireleri ve malikleri Excel'den içe aktarın." eylem={{ href: "/aktarim", etiket: "Excel'den aktar" }} ikincil={{ href: "/daireler", etiket: "Daireleri gör" }} />
        : <Sihirbaz veri={veri} />}
    </>
  );
}
