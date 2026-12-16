import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Building2, CheckCircle2, CircleDollarSign, Clock, HardDrive, LayoutGrid, LogIn, PauseCircle, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { paraBicim } from "@/lib/format";
import { EYLEM_ADI, tarihSaatTR } from "@/lib/platform/bicim";
import { DURUM_ADI, platformKontrol, platformOzet } from "@/lib/platform/veri";

export const dynamic = "force-dynamic";

type Ton = "primary" | "success" | "warning" | "neutral";
const TON: Record<Ton, string> = { primary: "bg-primary-soft text-primary", success: "bg-success-soft text-success-text", warning: "bg-warning-soft text-warning-text", neutral: "bg-muted text-muted-foreground" };

function Kart({ baslik, deger, id, ikon: Ikon, ton = "primary", alt, href }: { baslik: string; deger: string | number; id: string; ikon: LucideIcon; ton?: Ton; alt?: string; href?: string }) {
  const ic = (
    <Card className={href ? "transition-shadow hover:shadow-md" : undefined}>
      <CardContent className="flex items-start gap-3 p-4">
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${TON[ton]}`}><Ikon className="size-5" aria-hidden /></span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{baslik}</p>
          <p className="mt-0.5 text-2xl font-semibold tabular-nums" data-testid={id}>{deger}</p>
          {alt && <p className="text-xs text-muted-foreground">{alt}</p>}
        </div>
      </CardContent>
    </Card>
  );
  return href ? <Link prefetch={false} href={href} className="rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-primary">{ic}</Link> : ic;
}

export default async function PlatformOzetSayfasi() {
  const [o, k] = await Promise.all([platformOzet(), platformKontrol()]);
  const s = o.durumSayilari;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Özet</h1>
        <p className="text-sm text-muted-foreground">Bugün platformda neler oluyor, nereye bakmanız gerekiyor.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <Kart baslik="Toplam site" deger={o.toplamSite} id="ozet-toplam" ikon={Building2} href="/platform/siteler" alt={`Bu ay ${o.buAyYeniKayit} yeni`} />
        <Kart baslik="Aktif" deger={s.AKTIF} id="ozet-AKTIF" ikon={CheckCircle2} ton="success" href="/platform/siteler?durum=AKTIF" />
        <Kart baslik="Deneme" deger={s.DENEME} id="ozet-DENEME" ikon={Clock} href="/platform/siteler?durum=DENEME" />
        <Kart baslik="Askıda" deger={s.ASKIDA} id="ozet-ASKIDA" ikon={PauseCircle} ton={s.ASKIDA > 0 ? "warning" : "neutral"} href="/platform/siteler?durum=ASKIDA" />
        <Kart baslik="Toplam bölüm" deger={k.toplamBolum} id="ozet-bolum" ikon={LayoutGrid} alt="daire, işyeri vb." />
        <Kart baslik="Toplam kullanıcı" deger={k.toplamKullanici} id="ozet-kullanici" ikon={Users} />
        <Kart baslik="Son 7 gün giriş yapan" deger={k.son7GunGiris} id="ozet-giris7" ikon={LogIn} ton="success" />
        <Kart baslik="Bekleyen ödeme bildirimi" deger={o.bekleyenOdeme} id="ozet-bekleyen" ikon={Wallet} ton={o.bekleyenOdeme > 0 ? "warning" : "neutral"} href="/platform/odemeler" />
      </div>
      <p className="-mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span>Süresi dolan: <b className="tabular-nums" data-testid="ozet-SURESI_DOLDU">{s.SURESI_DOLDU}</b></span>
        <span>{DURUM_ADI.PILOT}: <b className="tabular-nums" data-testid="ozet-PILOT">{s.PILOT}</b></span>
        <span>İptal: <b className="tabular-nums" data-testid="ozet-IPTAL">{s.IPTAL}</b></span>
        <span className="inline-flex items-center gap-1"><CircleDollarSign className="size-3.5" aria-hidden />Bu ay onaylanan ödeme: <b className="tabular-nums" data-testid="ozet-onayli">{paraBicim(o.buAyOnaylananKurus)}</b></span>
        {o.aboneliksiz > 0 && <span>{o.aboneliksiz} sitenin aboneliği yok (eski kayıt)</span>}
      </p>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="size-4 text-warning" aria-hidden />Dikkat edilecekler <Badge tone={k.dikkat.length + (k.yedek?.eski ? 1 : 0) > 0 ? "warning" : "success"}>{k.dikkat.length + (k.yedek?.eski ? 1 : 0)}</Badge></CardTitle></CardHeader>
          <CardContent>
            {k.dikkat.length === 0 && !k.yedek?.eski ? (
              <p className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-3 text-sm text-success-text" data-testid="dikkat-bos"><CheckCircle2 className="size-4" aria-hidden />Her şey yolunda; ilgilenmeniz gereken bir şey yok.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border" data-testid="dikkat-listesi">
                {k.yedek?.eski && (
                  <li className="flex items-start gap-3 py-3 text-sm"><HardDrive className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /><div><p className="font-medium">Yedek uyarısı</p><p className="text-muted-foreground">{k.yedek.mesaj}</p></div></li>
                )}
                {k.dikkat.map((d, i) => (
                  <li key={`${d.siteId}-${d.tur}-${i}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div className="min-w-0"><Link prefetch={false} href={`/platform/siteler/${d.siteId}`} className="font-medium text-primary underline">{d.siteAd}</Link><p className="text-muted-foreground">{d.metin}</p></div>
                    <Link prefetch={false} href={`/platform/siteler/${d.siteId}`} className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">İncele</Link>
                  </li>
                ))}
              </ul>
            )}
            {k.yedek && !k.yedek.eski && <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><HardDrive className="size-3.5" aria-hidden />{k.yedek.mesaj}</p>}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Son platform işlemleri</CardTitle></CardHeader>
          <CardContent>
            {k.sonIslemler.length === 0 ? <p className="text-sm text-muted-foreground" data-testid="islem-bos">Henüz işlem yok.</p> : (
              <ol className="flex flex-col gap-3" data-testid="son-islemler">
                {k.sonIslemler.map((x, i) => (
                  <li key={i} className="border-l-2 border-primary-soft pl-3 text-sm">
                    <p className="font-medium">{EYLEM_ADI[x.eylem] ?? x.eylem}{x.siteAd && <> · <Link prefetch={false} href={`/platform/siteler/${x.siteId}`} className="text-primary underline">{x.siteAd}</Link></>}</p>
                    <p className="text-xs text-muted-foreground">{tarihSaatTR(x.zaman)} · {x.yapan}{x.neden ? ` · ${x.neden}` : ""}</p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
      <p className="text-xs text-muted-foreground">Finans ve kişi ayrıntısı bu özette yer almaz; site detayında görürsünüz.</p>
    </div>
  );
}
