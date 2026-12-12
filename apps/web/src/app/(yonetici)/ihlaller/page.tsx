import { SayfaBasligi } from "@/components/sayfa-basligi";
import { IhlalAyarKarti } from "@/components/ihlal/ayar-karti";
import { IhlalListesi, YeniIhlalDugmesi } from "@/components/ihlal/ihlal-listesi";
import { Haber, TaslakSeridi } from "@/components/ihlal/ortak";
import { ihlalAyariGetir, ihlalListele } from "@/lib/veri/ihlal-actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kural ihlalleri" };

export default async function Sayfa() {
  const ayarSonuc = await ihlalAyariGetir();
  if (!ayarSonuc.ok) return <><SayfaBasligi baslik="Kural ihlalleri" /><Haber tur="hata">{ayarSonuc.hata}</Haber></>;
  const ayar = ayarSonuc.ayar;
  const liste = ayar.ihlalModulu ? await ihlalListele() : null;
  return (
    <>
      <SayfaBasligi baslik="Kural ihlalleri" aciklama="Gürültü, otopark, evcil hayvan gibi site kuralı ihlallerini kaydedin; uyarı, ihtar ve ceza adımlarını sırayla ve belgeli yürütün.">
        {ayar.ihlalModulu && <YeniIhlalDugmesi />}
      </SayfaBasligi>
      <TaslakSeridi />
      <IhlalAyarKarti ayar={ayar} />
      {liste && (liste.ok ? <IhlalListesi ihlaller={liste.ihlaller} /> : <Haber tur="hata">{liste.hata}</Haber>)}
    </>
  );
}
