import { LinkButton } from "@/components/ui/button";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BorclandirEkrani } from "@/components/borclandir/borclandir-ekrani";
import { bekleyenOtomatikTaslak, gecenAyinAynisi, islemGecmisi, otomatikTaslakAyari, otomatikTaslakHazirla, planlariListele } from "@/lib/veri/borclandirma";
import { izinMesaji } from "@/lib/yetki";
import { daireleriGetir, siteGetir } from "@/lib/veri/daireler";
import { db } from "@/lib/db";
import { daireKodu } from "@/lib/daire-kod";
import { kurulumPlaniGetir } from "@/lib/veri/kurulum-plani";
import { bugun } from "@/lib/bugun";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ kurulum?: string }> }) {
  const sp = await searchParams;
  // BR-3: ayar açıksa ve yetki varsa bu ayın aidat TASLAĞI hazırlanır (tahakkuk yazılmaz; idempotent).
  if ((await izinMesaji("borclandir")) === null) { try { await otomatikTaslakHazirla(); } catch (e) { console.error("[otomatik-taslak]", e); } }
  const [islemler, planlar, daireler, site] = await Promise.all([islemGecmisi(), planlariListele(), daireleriGetir(), siteGetir()]);
  // Formda "Toplam m²" göstermek için yalnız okuma (hesap yok; toplamı form toplar, tutarı backend önizlemesi hesaplar).
  const m2Satir = await db.daire.findMany({ where: { siteId: site.id }, select: { no: true, m2: true, blok: { select: { ad: true } } } });
  const m2Harita = new Map(m2Satir.map((d) => [daireKodu(d.blok.ad, d.no), d.m2]));
  const [otomatikAcik, otomatikTaslak, gecenAy] = await Promise.all([otomatikTaslakAyari(), bekleyenOtomatikTaslak(), gecenAyinAynisi(site.id)]);
  // KR-2: "Siteniz hazır" → ?kurulum=1: kurulumdan gelen aidat planıyla form ön dolar (yalnız okuma; borç yazılmaz).
  const plan = sp.kurulum === "1" ? await kurulumPlaniGetir(bugun()) : null;
  return (
    <>
      <SayfaBasligi baslik="Borçlandır" aciklama="Daire hesaplarına aidat ve diğer borçları yazın. Her adımda ne olacağı gösterilir; uyguladığınız her şey geri alınabilir.">
        <LinkButton href="/ileri-tarihli" variant="outline" data-testid="ileri-tarihli-baglanti">İleri tarihli borçlar</LinkButton>
      </SayfaBasligi>
      <BorclandirEkrani otomatikAcik={otomatikAcik} otomatikTaslak={otomatikTaslak} gecenAyVar={!!gecenAy} kurulumPlani={plan?.var && plan.girdi ? { girdi: plan.girdi, aylikToplamKurus: plan.aylikToplamKurus, daireSayisi: plan.daireSayisi, vadeGecmiste: plan.vadeGecmiste } : null} islemler={islemler} planlar={planlar} daireler={daireler.map((d) => ({ id: d.id, blok: d.blok, m2: m2Harita.get(d.id) ?? 0 }))} />
    </>
  );
}
