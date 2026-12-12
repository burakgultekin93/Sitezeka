import Link from "next/link";
import { Building2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DurumRozeti } from "@/components/platform/ortak";
import { ROL_ADI_ISTEMCI } from "@/components/platform/kullanici-ortak";
import { platformKullaniciListesi } from "@/lib/platform/kullanici";
import { siteListesi } from "@/lib/platform/veri";

export const dynamic = "force-dynamic";

// PL-K2: üst arama sonucu: siteler + kullanıcılar (ad / telefon / e-posta).
export default async function AramaSayfasi({ searchParams }: { searchParams: Promise<{ ara?: string }> }) {
  const { ara } = await searchParams;
  const a = (ara ?? "").trim();
  const [siteler, kullanicilar] = a ? await Promise.all([siteListesi({ ara: a }), platformKullaniciListesi({ ara: a })]) : [[], []];
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-semibold tracking-tight">Arama{a ? <span className="text-base font-normal text-muted-foreground"> — “{a}”</span> : ""}</h1>
      {!a && <p className="text-sm text-muted-foreground" data-testid="arama-bos">Site adı, il, kullanıcı adı, telefon veya e-posta yazın.</p>}
      {a && (
        <>
          <Card><CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="size-4" aria-hidden />Siteler <span className="text-sm font-normal text-muted-foreground" data-testid="arama-site-sayisi">({siteler.length})</span></CardTitle></CardHeader>
            <CardContent>{siteler.length === 0 ? <p className="text-sm text-muted-foreground">Eşleşen site yok.</p> : (
              <ul className="flex flex-col divide-y divide-border" data-testid="arama-siteler">{siteler.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm"><Link prefetch={false} href={`/platform/siteler/${s.id}`} className="font-medium text-primary hover:underline">{s.ad}</Link><DurumRozeti durum={s.durum} /><span className="text-muted-foreground">{[s.il, s.ilce].filter(Boolean).join(" / ")}</span></li>
              ))}</ul>)}</CardContent></Card>
          <Card><CardHeader><CardTitle className="flex items-center gap-2"><Users className="size-4" aria-hidden />Kullanıcılar <span className="text-sm font-normal text-muted-foreground" data-testid="arama-kullanici-sayisi">({kullanicilar.length})</span></CardTitle></CardHeader>
            <CardContent>{kullanicilar.length === 0 ? <p className="text-sm text-muted-foreground">Eşleşen kullanıcı yok.</p> : (
              <ul className="flex flex-col divide-y divide-border" data-testid="arama-kullanicilar">{kullanicilar.map((k) => (
                <li key={k.id} className="flex flex-col gap-1 py-2.5 text-sm"><span className="flex flex-wrap items-center gap-2"><Link prefetch={false} href={`/platform/kullanicilar/${k.id}`} className="font-medium text-primary hover:underline">{k.ad}</Link>
                  {k.roller.slice(0, 3).map((r) => <Badge key={r.rolId}>{r.siteAd}: {ROL_ADI_ISTEMCI[r.rol] ?? r.rol}</Badge>)}</span>
                  <span className="text-muted-foreground">{k.telefon ?? "telefon yok"} · {k.girisEposta ?? k.eposta ?? "e-posta yok"}</span></li>
              ))}</ul>)}</CardContent></Card>
        </>
      )}
    </div>
  );
}
