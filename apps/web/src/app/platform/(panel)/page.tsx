import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { paraBicim } from "@/lib/format";
import { DURUMLAR, DURUM_ADI, platformOzet } from "@/lib/platform/veri";

export const dynamic = "force-dynamic";

function Kart({ baslik, deger, id, vurgu }: { baslik: string; deger: string | number; id: string; vurgu?: boolean }) {
  return (
    <Card className={vurgu ? "border-warning" : undefined}>
      <CardContent className="p-4">
        <p className="text-xs font-medium text-muted-foreground">{baslik}</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums" data-testid={id}>{deger}</p>
      </CardContent>
    </Card>
  );
}

export default async function PlatformOzetSayfasi() {
  const o = await platformOzet();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Özet</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kart baslik="Toplam site" deger={o.toplamSite} id="ozet-toplam" />
        {DURUMLAR.map((d) => <Kart key={d} baslik={DURUM_ADI[d]} deger={o.durumSayilari[d]} id={`ozet-${d}`} />)}
        <Kart baslik="Bu ay yeni kayıt" deger={o.buAyYeniKayit} id="ozet-yeni" />
        <Kart baslik="Bu ay onaylanan ödeme" deger={paraBicim(o.buAyOnaylananKurus)} id="ozet-onayli" />
        <Kart baslik="Bekleyen ödeme bildirimi" deger={o.bekleyenOdeme} id="ozet-bekleyen" vurgu={o.bekleyenOdeme > 0} />
      </div>
      {o.aboneliksiz > 0 && <p className="text-sm text-muted-foreground">{o.aboneliksiz} sitenin aboneliği yok (eski kayıt).</p>}
      <p className="flex flex-wrap gap-4 text-sm">
        <Link prefetch={false} href="/platform/siteler" className="font-medium text-primary underline">Site listesi</Link>
        <Link prefetch={false} href="/platform/odemeler" className="font-medium text-primary underline">Bekleyen ödeme bildirimleri</Link>
      </p>
      <p className="text-xs text-muted-foreground">Bu panel yalnız site üst bilgisini ve aboneliği gösterir; daire, kişi ve finans verisi görünmez.</p>
    </div>
  );
}
