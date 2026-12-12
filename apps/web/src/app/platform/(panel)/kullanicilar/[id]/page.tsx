import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KullaniciEylemleri } from "@/components/platform/kullanici-eylemleri";
import { db } from "@/lib/db";
import { EYLEM_ADI, tarihSaatTR } from "@/lib/platform/bicim";
import { platformKullaniciDetay } from "@/lib/platform/kullanici";

export const dynamic = "force-dynamic";

// PL-K2: kullanıcı detayı. Kimlik kartı + roller/eylemler + son 20 iz. Kişisel veri tam görünür (Burak kararı, 2026-12-09).
export default async function KullaniciDetaySayfasi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [k, siteler] = await Promise.all([platformKullaniciDetay(id), db.site.findMany({ select: { id: true, ad: true }, orderBy: { ad: "asc" } })]);
  if (!k) notFound();
  const siteAdi = new Map(siteler.map((s) => [s.id, s.ad]));
  return (
    <div className="flex flex-col gap-6">
      <Link prefetch={false} href="/platform/kullanicilar" className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ArrowLeft className="size-4" aria-hidden />Kullanıcılar</Link>
      <Card><CardContent className="flex flex-col gap-3 p-5">
        <h1 className="flex flex-wrap items-center gap-3 text-2xl font-semibold tracking-tight" data-testid="kullanici-baslik">{k.ad}
          <Badge tone={k.aktif ? "success" : "neutral"}>{k.aktif ? "Aktif" : "Pasif"}</Badge>{k.platformYonetici && <Badge tone="accent">Platform yöneticisi</Badge>}</h1>
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="size-3.5" aria-hidden />Telefon</dt><dd className="font-medium">{k.telefon ?? "—"}</dd></div>
          <div><dt className="flex items-center gap-1 text-xs text-muted-foreground"><Mail className="size-3.5" aria-hidden />E-posta</dt><dd className="break-all font-medium">{k.eposta ?? "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Giriş e-postası</dt><dd className="break-all font-medium">{k.girisEposta ?? "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Şifre</dt><dd className="font-medium" data-testid="sifre-durum">{k.sifreVar ? (k.sifreDegistirmeli ? "Geçici (ilk girişte değiştirilecek)" : "Belirlenmiş") : "Yok"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Son giriş</dt><dd className="font-medium">{k.sonGiris ? tarihSaatTR(k.sonGiris) : "hiç girmedi"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Kayıt</dt><dd className="font-medium">{tarihSaatTR(k.olusturma)}</dd></div>
        </dl>
      </CardContent></Card>

      <section aria-labelledby="roller-baslik" className="flex flex-col gap-3">
        <h2 id="roller-baslik" className="text-lg font-semibold">Roller ve eylemler</h2>
        <KullaniciEylemleri k={{ id: k.id, ad: k.ad, telefon: k.telefon, girisEposta: k.girisEposta, aktif: k.aktif, platformYonetici: k.platformYonetici, roller: k.roller }} siteler={siteler} />
      </section>

      <Card>
        <CardHeader><CardTitle>Son işlemler</CardTitle></CardHeader>
        <CardContent>
          {k.izler.length === 0 ? <p className="text-sm text-muted-foreground" data-testid="iz-bos">Bu kullanıcı için kayıtlı işlem yok.</p> : (
            <ul className="flex flex-col gap-2 text-sm" data-testid="iz-listesi">
              {k.izler.map((i, n) => (
                <li key={n} className="border-b border-border pb-2 last:border-0"><span className="text-muted-foreground">{tarihSaatTR(i.zaman)}</span> · <Badge tone={i.kaynak === "PLATFORM" ? "accent" : "neutral"}>{i.kaynak === "PLATFORM" ? "Platform" : "Site"}</Badge> <span className="font-medium">{EYLEM_ADI[i.eylem] ?? i.eylem}</span>
                  {i.siteId && siteAdi.get(i.siteId) ? ` · ${siteAdi.get(i.siteId)}` : ""}{i.neden ? ` — ${i.neden}` : ""}</li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
