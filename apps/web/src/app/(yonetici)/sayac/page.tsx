import Link from "next/link";
import { demoModuAcik } from "@/lib/oturum-imza";
import { birimEtiketi } from "@/lib/birim";
import { siteGetir } from "@/lib/veri/daireler";
import { izinMesaji } from "@/lib/yetki";
import { cn } from "@/lib/utils";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { SayacEkrani } from "@/components/sayac/sayac-ekrani";
import { SayacTanimEkrani } from "@/components/sayac/sayac-tanim-ekrani";
import { SayacKullanimAnahtari } from "@/components/sayac/sayac-kullanim-anahtari";
import { bugun } from "@/lib/bugun";
import { donemGecerli, sayacDonemleri } from "@/lib/sayac-donem";
import { okumaDonemleri } from "@/lib/veri/sayac";
import { sayacDagitimlar, sayacOkumalar, sayacTanimListe } from "@/lib/veri/sayac-actions";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ donem?: string; sekme?: string }> }) {
  const q = await searchParams;
  const { donemler: DONEMLER, canli: CANLI_DONEM } = sayacDonemleri(bugun(), demoModuAcik(), await okumaDonemleri());
  const donem = donemGecerli(q.donem) && DONEMLER.includes(q.donem) ? q.donem : CANLI_DONEM;
  const site = await siteGetir();
  const b = birimEtiketi(site);
  const yazabilir = (await izinMesaji("borclandir")) === null;

  // SY-1: ayar kapalıysa (yeni kurulumların varsayılanı) menüde gizlidir; adresle gelen yönetici açabilir.
  if (site.ayar?.sayacKullan === false) {
    return (
      <>
        <SayfaBasligi baslik="Sayaç ve yakıt" aciklama="Bu sitede sayaç kullanımı kapalı." />
        <SayacKullanimAnahtari acik={false} yazabilir={yazabilir} />
      </>
    );
  }

  const tanim = await sayacTanimListe();
  if (!tanim.ok) throw new Error(tanim.hata);
  const sekme = q.sekme === "sayaclar" || q.sekme === "okumalar" ? q.sekme : tanim.veri.sayaclar.length === 0 ? "sayaclar" : "okumalar";
  const sekmeler = [["okumalar", "Okumalar ve dağıtım"], ["sayaclar", "Sayaçlar"]] as const;
  const nav = (
    <nav aria-label="Sayaç sekmeleri" className="mb-4 inline-flex gap-1 rounded-lg bg-muted p-1" data-testid="sayac-sekmeler">
      {sekmeler.map(([k, ad]) => (
        <Link key={k} href={`/sayac?sekme=${k}`} aria-current={k === sekme ? "page" : undefined} data-testid={`sekme-${k}`} className={cn("flex h-10 items-center rounded-md px-4 text-sm font-medium", k === sekme ? "bg-card shadow-card" : "text-muted-foreground hover:text-foreground")}>{ad}</Link>
      ))}
    </nav>
  );

  if (sekme === "sayaclar") {
    return (
      <>
        <SayfaBasligi baslik="Sayaç ve yakıt" aciklama={`${b.tekil} sayaçlarını tanımlayın: toplu, tek tek ya da Excel ile. Sayaç silinmez; kullanılmayan sayaç pasifleştirilir.`} />
        {nav}
        <SayacTanimEkrani veri={tanim.veri} yazabilir={yazabilir} />
      </>
    );
  }
  const [okuma, dagitim] = await Promise.all([sayacOkumalar(donem), sayacDagitimlar(donem)]);
  if (!okuma.ok) throw new Error(okuma.hata);
  if (!dagitim.ok) throw new Error(dagitim.hata);
  return (
    <>
      <SayfaBasligi baslik="Sayaç ve yakıt" aciklama={`${b.tekil} sayaç okumalarını girin, yakıt faturasını ${b.kucukCogul} arasında paylaştırın. Önce önizlersiniz; onaylamadan borç yazılmaz.`} />
      {nav}
      <SayacEkrani key={donem} donem={donem} donemler={DONEMLER} canliDonem={CANLI_DONEM} liste={okuma.liste} dagitimlar={dagitim.dagitimlar} demo={demoModuAcik()} />
    </>
  );
}
