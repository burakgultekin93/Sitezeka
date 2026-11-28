import { SayfaBasligi } from "@/components/sayfa-basligi";
import { KurulumSihirbazi } from "@/components/kurulum/kurulum-sihirbazi";

export default function KurulumSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Yeni site kur" aciklama="4 kısa adım, yaklaşık 2 dakika. Daireleri sizin yerinize biz oluştururuz." />
      <KurulumSihirbazi />
    </>
  );
}
