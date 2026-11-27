import { SayfaBasligi } from "@/components/sayfa-basligi";
import { TakvimEkrani } from "@/components/takvim/takvim-ekrani";
import { takvimVeri } from "@/lib/veri/takvim";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const veri = await takvimVeri();
  return (
    <>
      <SayfaBasligi baslik="Takvim" aciklama="Bakım, fatura ve yasal kontroller: neyin yapıldığını, neyin unutulduğunu tek bakışta görün." />
      <TakvimEkrani veri={veri} />
    </>
  );
}
