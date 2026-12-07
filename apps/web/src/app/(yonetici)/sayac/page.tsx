import { demoModuAcik } from "@/lib/oturum-imza";
import { birimEtiketi } from "@/lib/birim";
import { siteGetir } from "@/lib/veri/daireler";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { SayacEkrani } from "@/components/sayac/sayac-ekrani";
import { sayacDagitimlar, sayacOkumalar } from "@/lib/veri/sayac-actions";

export const dynamic = "force-dynamic";

const DONEMLER = ["2026-10", "2026-11", "2026-12"];
const CANLI_DONEM = "2026-12";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ donem?: string }> }) {
  const q = await searchParams;
  const donem = q.donem && DONEMLER.includes(q.donem) ? q.donem : CANLI_DONEM;
  const [okuma, dagitim] = await Promise.all([sayacOkumalar(donem), sayacDagitimlar(donem)]);
  const b = birimEtiketi(await siteGetir());
  if (!okuma.ok) throw new Error(okuma.hata);
  if (!dagitim.ok) throw new Error(dagitim.hata);
  return (
    <>
      <SayfaBasligi baslik="Sayaç ve yakıt" aciklama={`${b.tekil} sayaç okumalarını girin, yakıt faturasını ${b.kucukCogul} arasında paylaştırın. Önce önizlersiniz; onaylamadan borç yazılmaz.`} />
      <SayacEkrani key={donem} donem={donem} donemler={DONEMLER} canliDonem={CANLI_DONEM} liste={okuma.liste} dagitimlar={dagitim.dagitimlar} demo={demoModuAcik()} />
    </>
  );
}
