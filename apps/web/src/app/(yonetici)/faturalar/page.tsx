import { birimEtiketi } from "@/lib/birim";
import { siteGetir } from "@/lib/veri/daireler";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { FaturaEkrani } from "@/components/fatura/fatura-ekrani";
import { faturaSayfaVeri } from "@/lib/veri/fatura";
import { giderGrupYollari, giderGruplari } from "@/lib/veri/gider-yonetim";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const [veri0, gruplar] = await Promise.all([faturaSayfaVeri(), giderGruplari()]);
  // GD-1: fatura türü = gider alt grubu; liste "Ana grup › Alt grup" gösterir (grubu olmayan eski kayıt kalem adıyla kalır).
  const yollar = await giderGrupYollari(veri0.giderler.map((g) => g.id));
  const veri = { ...veri0, giderler: veri0.giderler.map((g) => ({ ...g, tur: yollar[g.id] ?? g.tur })) };
  const b = birimEtiketi(await siteGetir());
  return (
    <>
      <SayfaBasligi baslik="Faturalar" aciklama={`Fatura fotoğrafını yükleyin, okunan alanları kontrol edin, ${b.cogulYonelme} dağıtın.`} />
      <FaturaEkrani veri={veri} gruplar={gruplar} />
    </>
  );
}
