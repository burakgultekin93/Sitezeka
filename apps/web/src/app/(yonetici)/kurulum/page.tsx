import { SayfaBasligi } from "@/components/sayfa-basligi";
import { demoModuAcik } from "@/lib/oturum-imza";
import { KurulumSihirbazi } from "@/components/kurulum/kurulum-sihirbazi";

export const dynamic = "force-dynamic";

export default function KurulumSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Yeni site kur" aciklama="4 kısa adım, yaklaşık 2 dakika. Daireleri sizin yerinize biz oluştururuz." />
      <KurulumSihirbazi demo={demoModuAcik()} />
    </>
  );
}
