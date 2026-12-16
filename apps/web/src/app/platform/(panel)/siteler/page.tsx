import Link from "next/link";
import { Building2, ChevronRight, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DurumRozeti } from "@/components/platform/ortak";
import { HizliEylem } from "@/components/platform/hizli-eylem";
import { kalanMetni, tarihTR } from "@/lib/platform/bicim";
import { DURUMLAR, DURUM_ADI, siteListesi, type SiteSirala } from "@/lib/platform/veri";

export const dynamic = "force-dynamic";

const yer = (x: { il: string | null; ilce: string | null }) => [x.il, x.ilce].filter(Boolean).join(" / ") || "—";
const sonGirisMetni = (iso: string | null) => (iso ? tarihTR(iso) : "hiç girmedi");

export default async function SiteListesiSayfasi({ searchParams }: { searchParams: Promise<{ durum?: string; sirala?: string; ara?: string }> }) {
  const { durum, sirala, ara } = await searchParams;
  const s: SiteSirala = sirala === "ad" || sirala === "kalan" ? sirala : "kayit";
  const [siteler, tum] = await Promise.all([siteListesi({ durum, sirala: s, ara }), siteListesi({ ara })]);
  const sayi = new Map<string, number>();
  for (const x of tum) if (x.durum) sayi.set(x.durum, (sayi.get(x.durum) ?? 0) + 1);
  const bag = (d?: string) => { const q = new URLSearchParams(); if (d) q.set("durum", d); if (ara) q.set("ara", ara); if (s !== "kayit") q.set("sirala", s); const t = q.toString(); return `/platform/siteler${t ? `?${t}` : ""}`; };
  const chip = (aktif: boolean) => `inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium ${aktif ? "border-primary bg-primary-soft text-primary" : "border-border bg-card text-muted-foreground hover:bg-muted"}`;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Siteler <span className="text-base font-normal text-muted-foreground" data-testid="site-sayisi">({siteler.length})</span></h1>
        <p className="text-sm text-muted-foreground">Abonelik durumuna göre süzün, bir siteye tıklayıp ayrıntıya geçin.</p>
      </div>

      <nav aria-label="Durum süzgeci" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Link prefetch={false} href={bag()} className={chip(!durum)} aria-current={!durum ? "true" : undefined}>Tümü <span className="tabular-nums">{tum.length}</span></Link>
        {DURUMLAR.filter((d) => sayi.get(d) || durum === d).map((d) => (
          <Link key={d} prefetch={false} href={bag(d)} className={chip(durum === d)} aria-current={durum === d ? "true" : undefined}>{DURUM_ADI[d]} <span className="tabular-nums">{sayi.get(d) ?? 0}</span></Link>
        ))}
      </nav>

      <form method="get" className="flex flex-wrap items-end gap-3">
        {durum && <input type="hidden" name="durum" value={durum} />}
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm font-medium sm:max-w-sm">Ara
          <span className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input name="ara" type="search" defaultValue={ara ?? ""} placeholder="Site, il veya e-posta" className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm" /></span>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">Sıralama
          <Select name="sirala" defaultValue={s} className="w-52"><option value="kayit">Kayıt tarihi (yeni)</option><option value="ad">Ad (A-Z)</option><option value="kalan">Kalan gün (az)</option></Select>
        </label>
        <Button type="submit" variant="outline">Uygula</Button>
      </form>

      {/* Mobil: kart listesi */}
      <div className="flex flex-col gap-3 md:hidden">
        {siteler.map((x) => (
          <Card key={x.id}><CardContent className="flex flex-col gap-2 p-4 text-sm">
            <Link prefetch={false} href={`/platform/siteler/${x.id}`} className="flex flex-col gap-1">
              <span className="flex items-start justify-between gap-2"><span className="font-semibold">{x.ad}</span><DurumRozeti durum={x.durum} /></span>
              <span className="text-muted-foreground">{yer(x)} · {x.daireSayisi} daire · {x.kullaniciSayisi} kullanıcı</span>
              <span>Bitiş {tarihTR(x.bitis)} · kalan {kalanMetni(x.kalanGun)}</span>
              <span className="text-muted-foreground">Yönetici son giriş: {sonGirisMetni(x.sonGiris)}</span>
              {x.bekleyenOdeme > 0 && <span className="text-warning-text">Ödeme bildirimi bekliyor</span>}
            </Link>
            <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
              <span className="text-xs text-muted-foreground">Kayıt {tarihTR(x.kayitTarihi)}</span>
              <HizliEylem siteId={x.id} durum={x.durum} />
            </div>
          </CardContent></Card>
        ))}
      </div>

      <Card className="hidden md:block"><CardContent className="p-2">
        <Table data-testid="site-tablosu">
          <THead><TR><TH>Site</TH><TH align="right">Bölüm</TH><TH align="right">Kullanıcı</TH><TH>Yönetici son giriş</TH><TH>Durum</TH><TH>Bitiş</TH><TH align="right">Kalan</TH><TH><span className="sr-only">Eylemler</span></TH></TR></THead>
          <TBody>
            {siteler.map((x) => (
              <TR key={x.id} data-testid="site-satiri" className="align-top">
                <TD className="h-auto py-3"><Link prefetch={false} href={`/platform/siteler/${x.id}`} className="font-medium text-primary underline">{x.ad}</Link>{x.pilot && <span className="ml-1 text-xs text-muted-foreground">(pilot)</span>}{x.bekleyenOdeme > 0 && <span className="ml-1 text-xs text-warning-text">· ödeme bekliyor</span>}
                  <p className="break-all text-xs text-muted-foreground">{yer(x)}{x.yoneticiEposta[0] ? ` · ${x.yoneticiEposta.join(", ")}` : ""}</p></TD>
                <TD align="right" className="h-auto py-3">{x.daireSayisi}</TD>
                <TD align="right" className="h-auto py-3">{x.kullaniciSayisi}</TD>
                <TD className="h-auto whitespace-nowrap py-3">{sonGirisMetni(x.sonGiris)}</TD>
                <TD className="h-auto py-3"><DurumRozeti durum={x.durum} /></TD>
                <TD className="h-auto whitespace-nowrap py-3">{tarihTR(x.bitis)}</TD>
                <TD align="right" className="h-auto whitespace-nowrap py-3">{kalanMetni(x.kalanGun)}</TD>
                <TD className="h-auto py-2">
                  <div className="flex items-start justify-end gap-1">
                    <Link prefetch={false} href={`/platform/siteler/${x.id}`} className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-medium hover:bg-muted">Detay<ChevronRight className="size-4" aria-hidden /></Link>
                    <HizliEylem siteId={x.id} durum={x.durum} />
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </CardContent></Card>
      {siteler.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border py-12 text-center" data-testid="site-bos">
          <Building2 className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">{ara || durum ? "Bu süzgece uyan site yok" : "Henüz site yok"}</p>
          {(ara || durum) && <Link prefetch={false} href="/platform/siteler" className="text-sm text-primary underline">Süzgeçleri temizle</Link>}
        </div>
      )}
    </div>
  );
}
