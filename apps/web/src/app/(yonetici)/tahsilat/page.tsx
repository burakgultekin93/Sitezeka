import { SayfaBasligi } from "@/components/sayfa-basligi";
import { TahsilatEkrani } from "@/components/tahsilat/tahsilat-ekrani";
import { BUGUN, daireleriGetir } from "@/lib/veri/daireler";
import { kasaHesaplari } from "@/lib/veri/kasa";
import { bekleyenBildirimSayisi } from "@/lib/veri/bildirim-actions";
import { makbuzListesi } from "@/lib/veri/tahsilat";
import { KartKatmani } from "@/components/kisi/kart-katmani";
import { aktifBaglam } from "@/lib/oturum";
import { izinKontrol } from "@/lib/yetki";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ daire?: string }> }) {
  const sp = await searchParams;
  const kisiGorur = await izinKontrol(await aktifBaglam(), "okuma.kisi");
  const [daireler, kasalar, makbuzlar, bek] = await Promise.all([daireleriGetir(), kasaHesaplari(), makbuzListesi(500, { kisiGorur }), bekleyenBildirimSayisi()]);
  const bekleyen = bek.ok ? bek.sayi : 0;
  const ilkDaire = daireler.some((d) => d.id === sp.daire) ? sp.daire : undefined;
  const kasaSecenekleri = kasalar.hesaplar.filter((k) => k.aktif).map((k) => ({ id: k.id, ad: k.ad, tur: k.tur }));
  return (
    <>
      <SayfaBasligi baslik="Tahsilat" kompakt />
      <TahsilatEkrani
        bugun={BUGUN}
        ilkDaire={ilkDaire}
        daireler={daireler.map((d) => ({ kod: d.id, sakin: d.sakin, malik: d.malikler.join("; "), kiraci: d.kiraci, borcKurus: d.borcKurus, vadesiGelmisKurus: d.bakiye.vadesiGelmisKurus, yaklasanKurus: d.bakiye.yaklasanKurus }))}
        kasalar={kasaSecenekleri}
        makbuzlar={makbuzlar}
        bekleyenBildirim={bekleyen}
      />
      <KartKatmani kasalar={kasaSecenekleri} bugun={BUGUN} />
    </>
  );
}
