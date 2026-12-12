import { SayfaBasligi } from "@/components/sayfa-basligi";
import { HataDurumu } from "@/components/ortak/hata-durumu";
import { HesapDurumuEkrani } from "@/components/hesap-durumu/hesap-durumu-ekrani";
import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol } from "@/lib/yetki";
import { hesapDurumuListesi, varsayilanDonem } from "@/lib/veri/hesap-durumu";
import { kayitliMesajlar } from "@/lib/veri/hesap-durumu-actions";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const b = await aktifBaglam();
  const yetkili = (await izinKontrol(b, "okuma.mali")) && (await izinKontrol(b, "iletisim.gonder"));
  const baslik = <SayfaBasligi baslik="Hesap durumu PDF'leri" aciklama="Her daire ve kişi için sade bir hesap özeti hazırlayın, ZIP olarak indirin, sakinlere kendiniz gönderin. Hiçbir şey otomatik gönderilmez." />;
  if (!yetkili) {
    return (
      <>
        {baslik}
        <HataDurumu ne="Bu sayfayı açma yetkiniz yok" neden="Hesap durumu belgeleri için mali kayıtları görme ve iletişim yetkisi birlikte gerekir." yapilacak="Site yöneticinizden yetki isteyin." />
      </>
    );
  }
  const kisiGorur = await izinKontrol(b, "okuma.kisi");
  const [liste, mesajlar] = await Promise.all([hesapDurumuListesi({ kisiGorur }), kayitliMesajlar()]);
  return (
    <>
      {baslik}
      <HesapDurumuEkrani satirlar={liste.satirlar} bloklar={liste.bloklar} bugun={liste.bugun} siteAd={liste.siteAd} mesajlar={mesajlar} varsayilanBaslangic={varsayilanDonem().baslangic} />
    </>
  );
}
