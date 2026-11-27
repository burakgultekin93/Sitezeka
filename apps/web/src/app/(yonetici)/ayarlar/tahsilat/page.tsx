import { SayfaBasligi } from "@/components/sayfa-basligi";
import { TahsilatAyarFormu } from "@/components/tahsilat-ayar-formu";
import { ayarGetir, daireleriGetir } from "@/lib/veri/daireler";
import type { AyarDegerleri } from "./actions";

export const dynamic = "force-dynamic";

export default async function TahsilatAyarSayfasi() {
  const [{ ayar }, daireler] = await Promise.all([ayarGetir(), daireleriGetir()]);
  const baslangic = {
    mahsupSirasi: ayar.mahsupSirasi,
    tazminatSirasi: ayar.tazminatSirasi,
    kalemSirasi: ayar.kalemSirasi,
    gecikmeYontemi: ayar.gecikmeYontemi,
  } as AyarDegerleri;
  return (
    <>
      <SayfaBasligi baslik="Tahsilat ayarları" aciklama="Ödemelerin borçlara nasıl dağıtılacağını ve gecikme bedelinin nasıl hesaplanacağını seçin." />
      <TahsilatAyarFormu
        kayitli={baslangic}
        daireler={daireler.filter((d) => d.borcKurus > 0 || d.odemeler.length > 0).map((d) => ({ id: d.id, sakin: d.sakin }))}
        varsayilanDaire={daireler.some((d) => d.id === "B-7") ? "B-7" : daireler[0]!.id}
      />
    </>
  );
}
