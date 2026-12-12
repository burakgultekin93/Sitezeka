import { SayfaBasligi } from "@/components/sayfa-basligi";
import { GenelKurulAyarKarti } from "@/components/genel-kurul/ayar-karti";
import { genelKurulAyariOku } from "@/lib/veri/genel-kurul-ayar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Genel kurul ayarları · Doku Yönetim" };

export default async function GenelKurulAyarSayfasi() {
  const { ayar, bolumSayisi } = await genelKurulAyariOku();
  return (
    <>
      <SayfaBasligi baslik="Genel kurul ayarları" aciklama="Olağan toplantı sıklığı ve toplantının açılması için gereken katılım." />
      <GenelKurulAyarKarti ilk={ayar} bolumSayisi={bolumSayisi} />
    </>
  );
}
