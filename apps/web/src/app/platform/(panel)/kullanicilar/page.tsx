import Link from "next/link";
import { Search, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DestekGirisi } from "@/components/platform/destek-giris";
import { YeniKullanici } from "@/components/platform/yeni-kullanici";
import { ATANABILIR_ROL, ROL_ADI_ISTEMCI } from "@/components/platform/kullanici-ortak";
import { db } from "@/lib/db";
import { tarihSaatTR } from "@/lib/platform/bicim";
import { platformKullaniciListesi, type PlatformKullaniciSatir } from "@/lib/platform/kullanici";

export const dynamic = "force-dynamic";

// PL-K2: kullanıcı listesi. Kişisel veri tam görünür (Burak kararı, 2026-12-09); her platform işlemi iz bırakır.
function Roller({ k }: { k: PlatformKullaniciSatir }) {
  if (k.roller.length === 0) return <span className="text-xs text-muted-foreground">Rolü yok</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {k.roller.map((r) => (
        <span key={r.rolId} className="inline-flex items-center gap-0.5 rounded-full bg-muted py-0.5 pl-2.5 pr-1 text-xs">
          <span className="max-w-40 truncate">{r.siteAd}</span><Badge tone={r.rol === "YONETICI" ? "primary" : "neutral"} className="py-0">{ROL_ADI_ISTEMCI[r.rol] ?? r.rol}</Badge>
          {r.rol !== "SAKIN" ? <DestekGirisi siteId={r.siteId} kisayol ad={r.siteAd} /> : <span className="w-1" />}
        </span>
      ))}
    </span>
  );
}
function Durum({ k }: { k: PlatformKullaniciSatir }) {
  return (
    <span className="flex flex-wrap gap-1">
      <Badge tone={k.aktif ? "success" : "neutral"}>{k.aktif ? "Aktif" : "Pasif"}</Badge>
      <Badge tone={k.sifreVar ? "neutral" : "warning"}>{k.sifreVar ? "Şifre var" : "Şifre yok"}</Badge>
      {k.sifreDegistirmeli && <Badge tone="accent">Şifre değiştirmeli</Badge>}
    </span>
  );
}

export default async function KullaniciListesiSayfasi({ searchParams }: { searchParams: Promise<{ ara?: string; site?: string; rol?: string; durum?: string }> }) {
  const { ara, site, rol, durum } = await searchParams;
  const [l, siteler] = await Promise.all([
    platformKullaniciListesi({ ara, siteId: site || undefined, rol: rol || undefined, durum: durum === "AKTIF" || durum === "PASIF" ? durum : undefined }),
    db.site.findMany({ select: { id: true, ad: true }, orderBy: { ad: "asc" } }),
  ]);
  const suzgec = !!(ara || site || rol || durum);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Kullanıcılar <span className="text-base font-normal text-muted-foreground" data-testid="kullanici-sayisi">({l.length})</span></h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">{siteler.length > 0 && <YeniKullanici siteler={siteler} varsayilanSiteId={site || undefined} />}</div>
      </div>

      <form method="get" role="search" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_14rem_11rem_10rem_auto]">
        <span className="relative sm:col-span-2 lg:col-span-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input name="ara" type="search" aria-label="Kullanıcı ara" defaultValue={ara ?? ""} placeholder="Ad, telefon veya e-posta" data-testid="kullanici-ara" className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm" /></span>
        <Select name="site" aria-label="Site" defaultValue={site ?? ""}><option value="">Tüm siteler</option>{siteler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</Select>
        <Select name="rol" aria-label="Rol" defaultValue={rol ?? ""}><option value="">Tüm roller</option>{[...ATANABILIR_ROL, { kod: "SAKIN", ad: "Sakin" }].map((r) => <option key={r.kod} value={r.kod}>{r.ad}</option>)}</Select>
        <Select name="durum" aria-label="Durum" defaultValue={durum ?? ""}><option value="">Her durum</option><option value="AKTIF">Aktif</option><option value="PASIF">Pasif</option></Select>
        <button type="submit" className="h-11 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground">Süz</button>
      </form>

      {l.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-10 text-center" data-testid="kullanici-bos">
          <Users className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">{suzgec ? "Bu süzgece uyan kullanıcı yok" : "Henüz kullanıcı yok"}</p>
          {suzgec && <Link prefetch={false} href="/platform/kullanicilar" className="text-sm text-primary underline">Süzgeçleri temizle</Link>}
        </Card>
      ) : (
        <>
          <ul className="flex flex-col gap-3 md:hidden" data-testid="kullanici-kartlari">
            {l.map((k) => (
              <li key={k.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 text-sm">
                <Link prefetch={false} href={`/platform/kullanicilar/${k.id}`} className="text-base font-semibold text-primary hover:underline">{k.ad}</Link>
                <span className="text-muted-foreground">{k.telefon ?? "telefon yok"} · <span className="break-all">{k.girisEposta ?? k.eposta ?? "e-posta yok"}</span></span>
                <Roller k={k} /><Durum k={k} />
                <span className="text-xs text-muted-foreground">Son giriş: {k.sonGiris ? tarihSaatTR(k.sonGiris) : "hiç girmedi"}</span>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <Table data-testid="kullanici-tablosu">
              <THead><TR><TH>Ad</TH><TH>Telefon</TH><TH>E-posta</TH><TH>Siteler ve roller</TH><TH>Son giriş</TH><TH>Durum</TH></TR></THead>
              <TBody>{l.map((k) => (
                <TR key={k.id}>
                  <TD className="font-medium"><Link prefetch={false} href={`/platform/kullanicilar/${k.id}`} className="text-primary hover:underline">{k.ad}</Link></TD>
                  <TD className="whitespace-nowrap">{k.telefon ?? "—"}</TD>
                  <TD className="break-all">{k.girisEposta ?? k.eposta ?? "—"}</TD>
                  <TD><Roller k={k} /></TD>
                  <TD className="whitespace-nowrap">{k.sonGiris ? tarihSaatTR(k.sonGiris) : "hiç girmedi"}</TD>
                  <TD><Durum k={k} /></TD>
                </TR>
              ))}</TBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
