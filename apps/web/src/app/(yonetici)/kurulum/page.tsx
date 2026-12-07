import { SayfaBasligi } from "@/components/sayfa-basligi";
import { demoModuAcik } from "@/lib/oturum-imza";
import { acikKayit } from "@/lib/yol-kapi";
import { oturumGetir } from "@/lib/oturum";
import { KurulumSihirbazi } from "@/components/kurulum/kurulum-sihirbazi";

export const dynamic = "force-dynamic";

export default async function KurulumSayfasi() {
  // B5: sitesiz (yeni kayıt) kullanıcı: ilk kurulum, "Vazgeç" yok (panelde gidecek yer yok), bitince /panel. Ticari/pilot modda "demo" metni yok.
  const o = await oturumGetir();
  const sitesiz = !!o && o.roller.length === 0;
  return (
    <>
      <SayfaBasligi baslik={sitesiz ? "Sitenizi kuralım" : "Yeni site kur"} aciklama="4 kısa adım, yaklaşık 2 dakika. Daireleri sizin yerinize biz oluştururuz." />
      <KurulumSihirbazi demo={demoModuAcik() && !acikKayit()} sitesiz={sitesiz} />
    </>
  );
}
