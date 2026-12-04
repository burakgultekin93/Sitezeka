import { LinkButton } from "@/components/ui/button";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BorclandirEkrani } from "@/components/borclandir/borclandir-ekrani";
import { islemGecmisi, planlariListele } from "@/lib/veri/borclandirma";
import { daireleriGetir } from "@/lib/veri/daireler";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const [islemler, planlar, daireler] = await Promise.all([islemGecmisi(), planlariListele(), daireleriGetir()]);
  return (
    <>
      <SayfaBasligi baslik="Borçlandır" aciklama="Daire hesaplarına aidat ve diğer borçları yazın. Her adımda ne olacağı gösterilir; uyguladığınız her şey geri alınabilir.">
        <LinkButton href="/ileri-tarihli" variant="outline" data-testid="ileri-tarihli-baglanti">İleri tarihli borçlar</LinkButton>
      </SayfaBasligi>
      <BorclandirEkrani islemler={islemler} planlar={planlar} daireler={daireler.map((d) => ({ id: d.id, blok: d.blok }))} />
    </>
  );
}
