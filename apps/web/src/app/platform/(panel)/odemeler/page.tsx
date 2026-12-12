import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { OdemeEylemleri } from "@/components/platform/eylemler";
import { paraBicim } from "@/lib/format";
import { tarihTR } from "@/lib/platform/bicim";
import { bekleyenOdemeler } from "@/lib/platform/veri";

export const dynamic = "force-dynamic";

export default async function OdemelerSayfasi() {
  const liste = await bekleyenOdemeler();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Ödeme bildirimleri <span className="text-base font-normal text-muted-foreground" data-testid="bekleyen-sayi">({liste.length} bekliyor)</span></h1>
      <p className="text-sm text-muted-foreground">Onaylamadan önce tutarı banka hesabından teyit edin. Onay, aboneliği seçilen dönem için aktive eder.</p>
      {liste.length === 0 && <p className="text-sm text-muted-foreground" data-testid="odeme-bos">Bekleyen bildirim yok.</p>}
      {liste.map((o) => (
        <Card key={o.id} data-testid="odeme-karti"><CardContent className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link prefetch={false} href={`/platform/siteler/${o.siteId}`} className="font-semibold text-primary underline">{o.siteAd}</Link>
            <span className="text-lg font-semibold tabular-nums" data-testid="odeme-tutar">{paraBicim(o.tutarKurus)}</span>
          </div>
          <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <div><dt className="inline text-muted-foreground">Bildirim: </dt><dd className="inline">{tarihTR(o.bildirimTarihi)}</dd></div>
            <div><dt className="inline text-muted-foreground">Havale tarihi: </dt><dd className="inline">{tarihTR(o.havaleTarihi)}</dd></div>
            <div><dt className="inline text-muted-foreground">Dekont no: </dt><dd className="inline">{o.dekontNo ?? "—"}</dd></div>
            <div><dt className="inline text-muted-foreground">Açıklama kodu: </dt><dd className="inline">{o.aciklamaKodu ?? "—"}</dd></div>
            <div><dt className="inline text-muted-foreground">Plan / daire: </dt><dd className="inline">{o.planKodu} · {o.daireSayisi} daire</dd></div>
            <div><dt className="inline text-muted-foreground">KDV: </dt><dd className="inline">{paraBicim(o.kdvKurus)}</dd></div>
            <div className="sm:col-span-2"><dt className="inline text-muted-foreground">Önerilen (KDV hariç): </dt><dd className="inline" data-testid="odeme-oneri">Aylık {o.oneri.aylikKurus === null ? "—" : paraBicim(o.oneri.aylikKurus)} · Yıllık {o.oneri.yillikKurus === null ? "—" : paraBicim(o.oneri.yillikKurus)}</dd></div>
          </dl>
          {o.tutarUyusmuyor && <p className="mt-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-text" data-testid="tutar-uyari">Bildirilen tutar önerilen tutarlarla uyuşmuyor; bankadan teyit edin.</p>}
          <OdemeEylemleri odemeId={o.id} donemOnerisi={o.donemOnerisi} />
        </CardContent></Card>
      ))}
    </div>
  );
}
