import Link from "next/link";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { TahsilatEkrani } from "@/components/tahsilat/tahsilat-ekrani";
import { BUGUN, daireleriGetir } from "@/lib/veri/daireler";
import { kasaHesaplari } from "@/lib/veri/kasa";
import { bekleyenBildirimSayisi } from "@/lib/veri/bildirim-actions";
import { makbuzListesi } from "@/lib/veri/tahsilat";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ daire?: string }> }) {
  const sp = await searchParams;
  const [daireler, kasalar, makbuzlar, bek] = await Promise.all([daireleriGetir(), kasaHesaplari(), makbuzListesi(500), bekleyenBildirimSayisi()]);
  const bekleyen = bek.ok ? bek.sayi : 0;
  const ilkDaire = daireler.some((d) => d.id === sp.daire) ? sp.daire : undefined;
  return (
    <>
      <SayfaBasligi baslik="Tahsilat" aciklama="Gelen ödemeyi kaydedin. Para, en eski borçtan başlayarak kalemlere düşer; kaydetmeden önce nasıl düşeceğini görürsünüz." />
      {bekleyen > 0 && (
        <Link href="/tahsilat/bildirimler" data-testid="bildirim-baglanti" className="mb-4 flex min-h-12 items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary-soft px-4 py-3 text-sm font-medium text-primary hover:underline">
          <span>{bekleyen} bildirim onay bekliyor</span><span aria-hidden>İncele →</span>
        </Link>
      )}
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
