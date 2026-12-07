import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DurumRozeti } from "@/components/platform/ortak";
import { kalanMetni, tarihTR } from "@/lib/platform/bicim";
import { DURUMLAR, DURUM_ADI, siteListesi, type SiteSirala } from "@/lib/platform/veri";

export const dynamic = "force-dynamic";

export default async function SiteListesiSayfasi({ searchParams }: { searchParams: Promise<{ durum?: string; sirala?: string }> }) {
  const { durum, sirala } = await searchParams;
  const s: SiteSirala = sirala === "ad" || sirala === "kalan" ? sirala : "kayit";
  const siteler = await siteListesi({ durum, sirala: s });
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Siteler <span className="text-base font-normal text-muted-foreground" data-testid="site-sayisi">({siteler.length})</span></h1>
      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium">Durum
          <Select name="durum" defaultValue={durum ?? ""} className="w-44"><option value="">Tümü</option>{DURUMLAR.map((d) => <option key={d} value={d}>{DURUM_ADI[d]}</option>)}</Select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">Sıralama
          <Select name="sirala" defaultValue={s} className="w-44"><option value="kayit">Kayıt tarihi (yeni)</option><option value="ad">Ad</option><option value="kalan">Kalan gün (az)</option></Select>
        </label>
        <Button type="submit" variant="outline">Uygula</Button>
      </form>

      {/* Mobil: kart listesi */}
      <div className="flex flex-col gap-3 md:hidden">
        {siteler.map((x) => (
          <Link key={x.id} prefetch={false} href={`/platform/siteler/${x.id}`}>
            <Card><CardContent className="flex flex-col gap-1 p-4 text-sm">
              <div className="flex items-start justify-between gap-2"><span className="font-semibold">{x.ad}</span><DurumRozeti durum={x.durum} /></div>
              <span className="text-muted-foreground">{[x.il, x.ilce].filter(Boolean).join(" / ") || "—"} · {x.daireSayisi} daire</span>
              <span>Kayıt {tarihTR(x.kayitTarihi)} · {x.uyeGun} gündür üye</span>
              <span>Bitiş {tarihTR(x.bitis)} · kalan {kalanMetni(x.kalanGun)}</span>
              <span className="break-all text-muted-foreground">{x.yoneticiEposta.join(", ") || "—"}</span>
            </CardContent></Card>
          </Link>
        ))}
      </div>

      <Card className="hidden md:block"><CardContent className="p-2">
        <Table data-testid="site-tablosu">
          <THead><TR><TH>Site</TH><TH>İl / ilçe</TH><TH align="right">Bölüm</TH><TH>Kayıt</TH><TH align="right">Üyelik (gün)</TH><TH>Durum</TH><TH>Bitiş</TH><TH align="right">Kalan</TH><TH>Yönetici e-posta</TH></TR></THead>
          <TBody>
            {siteler.map((x) => (
              <TR key={x.id} data-testid="site-satiri">
                <TD><Link prefetch={false} href={`/platform/siteler/${x.id}`} className="font-medium text-primary underline">{x.ad}</Link>{x.pilot && <span className="ml-1 text-xs text-muted-foreground">(pilot)</span>}{x.bekleyenOdeme > 0 && <span className="ml-1 text-xs text-warning-text">· ödeme bekliyor</span>}</TD>
                <TD>{[x.il, x.ilce].filter(Boolean).join(" / ") || "—"}</TD>
                <TD align="right">{x.daireSayisi}</TD>
                <TD>{tarihTR(x.kayitTarihi)}</TD>
                <TD align="right">{x.uyeGun}</TD>
                <TD><DurumRozeti durum={x.durum} /></TD>
                <TD>{tarihTR(x.bitis)}</TD>
                <TD align="right">{kalanMetni(x.kalanGun)}</TD>
                <TD className="break-all">{x.yoneticiEposta.join(", ") || "—"}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </CardContent></Card>
      {siteler.length === 0 && <p className="text-sm text-muted-foreground">Bu süzgece uyan site yok.</p>}
    </div>
  );
}
