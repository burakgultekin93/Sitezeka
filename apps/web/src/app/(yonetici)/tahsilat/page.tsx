import { SayfaBasligi } from "@/components/sayfa-basligi";
import { TahsilatEkrani } from "@/components/tahsilat/tahsilat-ekrani";
import { BUGUN, daireleriGetir } from "@/lib/veri/daireler";
import { kasaHesaplari } from "@/lib/veri/kasa";
import { makbuzListesi } from "@/lib/veri/tahsilat";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ daire?: string }> }) {
  const sp = await searchParams;
  const [daireler, kasalar, makbuzlar] = await Promise.all([daireleriGetir(), kasaHesaplari(), makbuzListesi(500)]);
  const ilkDaire = daireler.some((d) => d.id === sp.daire) ? sp.daire : undefined;
  return (
    <>
      <SayfaBasligi baslik="Tahsilat" aciklama="Gelen ödemeyi kaydedin. Para, en eski borçtan başlayarak kalemlere düşer; kaydetmeden önce nasıl düşeceğini görürsünüz." />
      <TahsilatEkrani
        bugun={BUGUN}
        ilkDaire={ilkDaire}
        daireler={daireler.map((d) => ({ kod: d.id, sakin: d.sakin, borcKurus: d.borcKurus }))}
        kasalar={kasalar.hesaplar.filter((k) => k.aktif).map((k) => ({ id: k.id, ad: k.ad, tur: k.tur }))}
        makbuzlar={makbuzlar}
      />
    </>
  );
}
