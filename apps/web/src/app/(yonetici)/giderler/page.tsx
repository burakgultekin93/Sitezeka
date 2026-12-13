import { LinkButton } from "@/components/ui/button";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { GiderEkrani, type GiderSekme } from "@/components/gider/gider-ekrani";
import { BUGUN } from "@/lib/veri/daireler";
import { giderGruplari, odenecekler, tedarikciler } from "@/lib/veri/gider-yonetim";
import { kasaHesaplari } from "@/lib/veri/kasa";
import { KartKatmani } from "@/components/kisi/kart-katmani";

export const dynamic = "force-dynamic";
const SEKMELER: GiderSekme[] = ["odenecek", "liste", "kayit", "tedarikci"];

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ sekme?: string }> }) {
  const sp = await searchParams;
  const [liste, ted, gruplar, kasalar] = await Promise.all([odenecekler(), tedarikciler(), giderGruplari(), kasaHesaplari()]);
  const sekme = SEKMELER.find((s) => s === sp.sekme) ?? "odenecek";
  return (
    <>
      <SayfaBasligi baslik="Giderler" aciklama="Faturalar ve ödemeler: neyi ne zaman ödemeniz gerektiğini görün, kısmi ya da tam ödeyin.">
        <LinkButton href="/talimat" variant="outline" data-testid="talimat-baglanti">Ödeme talimatı hazırla</LinkButton>
      </SayfaBasligi>
      <GiderEkrani bugun={BUGUN} ilkSekme={sekme} ilkListe={liste} tedarikciler={ted} gruplar={gruplar} kasalar={kasalar.hesaplar.filter((k) => k.aktif).map((k) => ({ id: k.id, ad: k.ad, tur: k.tur, bakiyeKurus: k.bakiyeKurus }))} />
      <KartKatmani kasalar={kasalar.hesaplar.filter((k) => k.aktif).map((k) => ({ id: k.id, ad: k.ad, tur: k.tur }))} bugun={BUGUN} />
    </>
  );
}
