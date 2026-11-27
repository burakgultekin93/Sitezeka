import { SayfaBasligi } from "@/components/sayfa-basligi";
import { FaturaEkrani } from "@/components/fatura/fatura-ekrani";
import { faturaSayfaVeri } from "@/lib/veri/fatura";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const veri = await faturaSayfaVeri();
  return (
    <>
      <SayfaBasligi baslik="Faturalar" aciklama="Fatura fotoğrafını yükleyin, okunan alanları kontrol edin, dairelere dağıtın." />
      <FaturaEkrani veri={veri} />
    </>
  );
}
