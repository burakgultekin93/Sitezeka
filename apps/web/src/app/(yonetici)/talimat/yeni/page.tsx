import { SayfaBasligi } from "@/components/sayfa-basligi";
import { LinkButton } from "@/components/ui/button";
import { YeniTalimat } from "@/components/talimat/yeni-talimat";

export const dynamic = "force-dynamic";

export default function Sayfa() {
  return (
    <>
      <SayfaBasligi baslik="Yeni ödeme talimatı" aciklama="Türü seçin, ödenecekleri işaretleyin, hesabı belirleyin. Kaydedince taslak oluşur; para hareketi olmaz.">
        <LinkButton href="/talimat" variant="ghost">Talimat listesine dön</LinkButton>
      </SayfaBasligi>
      <YeniTalimat />
    </>
  );
}
