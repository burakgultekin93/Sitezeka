import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Sihirbaz } from "@/components/genel-kurul/sihirbaz";
import { BosDurum } from "@/components/ortak/bos-durum";
import { Users, CalendarX } from "lucide-react";
import { HukukTaslakSeridi } from "@/components/ortak/taslak-seridi";
import { ToplantiOlusturDugmesi } from "@/components/genel-kurul/toplanti-olustur";
import { genelKurulEkranVeri } from "@/lib/veri/genel-kurul-ekran";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const veri = await genelKurulEkranVeri();
  if (!veri) {
    return (
      <>
        <SayfaBasligi baslik="Genel Kurul" aciklama="Çağrıdan karar defterine: yöneticinin 2 günlük işi 4 adımda, yaklaşık 5 dakikada." />
        <div data-testid="gk-bos">
          <BosDurum ikon={CalendarX} baslik="Henüz genel kurul toplantısı yok" aciklama="Taslak bir olağan toplantı açın; standart gündem hazır gelir, tarih ve yeri sihirbazdan düzenlersiniz." />
          <div className="mt-4 flex justify-center"><ToplantiOlusturDugmesi /></div>
        </div>
      </>
    );
  }
  return (
    <>
      <SayfaBasligi baslik="Genel Kurul" aciklama="Çağrıdan karar defterine: yöneticinin 2 günlük işi 4 adımda, yaklaşık 5 dakikada." />
      <HukukTaslakSeridi ek="Çağrı, hazirun ve tutanak taslakları avukat onayı olmadan resmî belge sayılmaz." />
      {veri.malikler.length === 0
        ? <BosDurum ikon={Users} baslik="Toplantı için malik listesi gerekli" aciklama="Hazirun ve oylama kat maliklerine göre yapılır; önce daireleri ve malikleri Excel'den içe aktarın." eylem={{ href: "/aktarim", etiket: "Excel'den aktar" }} ikincil={{ href: "/daireler", etiket: "Daireleri gör" }} />
        : <Sihirbaz veri={veri} />}
    </>
  );
}
