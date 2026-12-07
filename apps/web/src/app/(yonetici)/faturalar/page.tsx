import { birimEtiketi } from "@/lib/birim";
import { siteGetir } from "@/lib/veri/daireler";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { FaturaEkrani } from "@/components/fatura/fatura-ekrani";
import { faturaSayfaVeri } from "@/lib/veri/fatura";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const veri = await faturaSayfaVeri();
  const b = birimEtiketi(await siteGetir());
  return (
    <>
      <SayfaBasligi baslik="Faturalar" aciklama={`Fatura fotoğrafını yükleyin, okunan alanları kontrol edin, ${b.cogulYonelme} dağıtın.`} />
      <FaturaEkrani veri={veri} />
    </>
  );
}
