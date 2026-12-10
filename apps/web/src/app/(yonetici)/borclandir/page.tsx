import { LinkButton } from "@/components/ui/button";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BorclandirEkrani } from "@/components/borclandir/borclandir-ekrani";
import { islemGecmisi, planlariListele } from "@/lib/veri/borclandirma";
import { daireleriGetir, siteGetir } from "@/lib/veri/daireler";
import { db } from "@/lib/db";
import { daireKodu } from "@/lib/daire-kod";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const [islemler, planlar, daireler, site] = await Promise.all([islemGecmisi(), planlariListele(), daireleriGetir(), siteGetir()]);
  // Formda "Toplam m²" göstermek için yalnız okuma (hesap yok; toplamı form toplar, tutarı backend önizlemesi hesaplar).
  const m2Satir = await db.daire.findMany({ where: { siteId: site.id }, select: { no: true, m2: true, blok: { select: { ad: true } } } });
  const m2Harita = new Map(m2Satir.map((d) => [daireKodu(d.blok.ad, d.no), d.m2]));
  return (
    <>
      <SayfaBasligi baslik="Borçlandır" aciklama="Daire hesaplarına aidat ve diğer borçları yazın. Her adımda ne olacağı gösterilir; uyguladığınız her şey geri alınabilir.">
        <LinkButton href="/ileri-tarihli" variant="outline" data-testid="ileri-tarihli-baglanti">İleri tarihli borçlar</LinkButton>
      </SayfaBasligi>
      <BorclandirEkrani islemler={islemler} planlar={planlar} daireler={daireler.map((d) => ({ id: d.id, blok: d.blok, m2: m2Harita.get(d.id) ?? 0 }))} />
    </>
  );
}
