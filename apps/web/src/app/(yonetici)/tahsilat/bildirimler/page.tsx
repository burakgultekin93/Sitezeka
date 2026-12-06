import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BildirimEkrani, type BildirimKarti } from "@/components/bildirim/bildirim-ekrani";
import { kasaHesaplari } from "@/lib/veri/kasa";
import { bildirimKuyrugu, eslesmeOnerisi } from "@/lib/veri/bildirim-actions";
import { aktifBaglam } from "@/lib/oturum";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ödeme bildirimleri · Doku Yönetim demo" };

export default async function Sayfa() {
  const [k, kasalar, b] = await Promise.all([bildirimKuyrugu(), kasaHesaplari(), aktifBaglam()]);
  const yazabilir = b.roller.includes("YONETICI");
  let kartlar: BildirimKarti[] = [];
  if (k.ok) {
    kartlar = await Promise.all(k.bildirimler.map(async (bil) => {
      const o = await eslesmeOnerisi(bil.id);
      return { bildirim: bil, oneri: o.ok ? o.oneri : null };
    }));
  }
  const banka = kasalar.hesaplar.find((x) => x.aktif && x.tur === "BANKA") ?? kasalar.hesaplar.find((x) => x.aktif);
  return (
    <>
      <SayfaBasligi baslik="Ödeme bildirimleri" aciklama="Sakinlerin portaldan bildirdiği ödemeler. Siz onaylamadan hiçbir ödeme kaydedilmez; onayladığınızda makbuz kesilir ve borca düşer." />
      <BildirimEkrani kartlar={kartlar} yazabilir={yazabilir} hata={k.ok ? null : k.hata} kasaId={banka?.id ?? ""} />
    </>
  );
}
