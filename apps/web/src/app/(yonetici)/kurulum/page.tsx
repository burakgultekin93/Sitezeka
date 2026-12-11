import { SayfaBasligi } from "@/components/sayfa-basligi";
import { oturumGetir } from "@/lib/oturum";
import { bugun } from "@/lib/bugun";
import { taslakGetir } from "@/lib/veri/kurulum-actions";
import { KurulumV2 } from "@/components/kurulum/kurulum-v2/kurulum-v2";

export const dynamic = "force-dynamic";

export default async function KurulumSayfasi() {
  // KR-2: tek tablo (Kurulum v2). Sitesiz (yeni kayıt) kullanıcı: "Vazgeç" yok; mevcut yönetici: "Yeni site kur" + Vazgeç.
  // Taslak sunucudadır (kullanıcı başına 1); F5 / cihaz değişiminde kaldığı adımdan sürer.
  const o = await oturumGetir();
  const sitesiz = !!o && o.roller.length === 0;
  const ilk = await taslakGetir();
  return (
    <>
      <SayfaBasligi baslik={sitesiz ? "Sitenizi kuralım" : "Yeni site kur"} aciklama="Tüm daireleri ve kişileri tek tabloda girin ya da Excel'den yapıştırın. Yaptıklarınız otomatik kaydedilir." />
      <KurulumV2 ilk={ilk} bugun={bugun()} sitesiz={sitesiz} />
    </>
  );
}
