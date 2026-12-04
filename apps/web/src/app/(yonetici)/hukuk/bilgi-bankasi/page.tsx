import Link from "next/link";
import { BookOpen, Search } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BosDurum } from "@/components/bos-durum";
import { Card } from "@/components/ui/card";
import { Button, LinkButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DurumRozeti, SeviyeEtiketi, TaslakSeridi } from "@/components/hukuk/bilgi-ortak";
import { bilgiBankasiGetir } from "@/lib/veri/bilgi-bankasi-actions";
import { tarihBicim } from "@/lib/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ kategori?: string; etiket?: string; q?: string }> }) {
  const sp = await searchParams;
  const kategori = sp.kategori || undefined, etiket = sp.etiket || undefined, q = sp.q?.trim() || undefined;
  const r = await bilgiBankasiGetir({ kategori, etiket, arama: q });
  const href = (k?: string) => `/hukuk/bilgi-bankasi${k || q ? "?" : ""}${[k ? `kategori=${encodeURIComponent(k)}` : "", q ? `q=${encodeURIComponent(q)}` : ""].filter(Boolean).join("&")}`;
  return (
    <>
      <SayfaBasligi baslik="Hukuk bilgi bankası" aciklama="Aidat, genel kurul, icra, kişisel veri ve iş hukuku konularında sade özetler. Hukuki görüş değildir; karar vermeden önce avukata danışın.">
        <LinkButton href="/hukuk" variant="outline">← Hukuk işlemleri</LinkButton>
      </SayfaBasligi>
      <TaslakSeridi />
      {!r.ok ? (
        <p role="alert" data-testid="bilgi-hata" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">{r.hata}</p>
      ) : (
        <>
          <form method="get" action="/hukuk/bilgi-bankasi" role="search" className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
            {kategori && <input type="hidden" name="kategori" value={kategori} />}
            <label className="relative min-w-56 flex-1 sm:max-w-md">
              <span className="sr-only">Bilgi bankasında ara</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input name="q" defaultValue={q ?? ""} placeholder="Ara: gecikme, ihtar, genel kurul…" data-testid="bilgi-ara" className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm" />
            </label>
            <Button type="submit" data-testid="bilgi-ara-dugme">Ara</Button>
            {(q || etiket) && <LinkButton href={href(kategori).replace(/[?&]q=[^&]*/, "")} variant="ghost">Aramayı temizle</LinkButton>}
          </form>
          <nav aria-label="Kategoriler" className="mb-5 flex flex-wrap gap-2" data-testid="bilgi-kategoriler">
            <LinkButton href={href()} variant={!kategori ? "default" : "outline"} size="sm" aria-current={!kategori ? "true" : undefined} className="h-11">Tümü</LinkButton>
            {r.kategoriler.map((k) => (
              <LinkButton key={k.kategori} href={href(k.kategori)} variant={kategori === k.kategori ? "default" : "outline"} size="sm" aria-current={kategori === k.kategori ? "true" : undefined} className="h-11">
                {k.kategori} <span className="text-xs opacity-80">({k.adet})</span>
              </LinkButton>
            ))}
          </nav>
          {etiket && <p className="mb-3 text-sm">Etiket: <Badge tone="primary">{etiket}</Badge></p>}
          {r.maddeler.length === 0 ? (
            <BosDurum ikon={BookOpen} baslik="Aramanıza uyan madde yok" aciklama="Başka bir sözcük deneyin ya da kategoriyi 'Tümü' yapın." eylem={{ href: "/hukuk/bilgi-bankasi", etiket: "Tüm maddeleri göster" }} />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2" data-testid="bilgi-liste" aria-label={`${r.maddeler.length} madde`}>
              {r.maddeler.map((m) => (
                <li key={m.slug}>
                  <Card className={cn("flex h-full flex-col gap-2 p-4")} data-testid="bilgi-kart" data-slug={m.slug}>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">{m.kategori}</Badge><DurumRozeti durum={m.durum} /><SeviyeEtiketi seviye={m.danismaSeviyesi} />
                    </div>
                    <h2 className="text-base font-semibold"><Link href={`/hukuk/bilgi-bankasi/${m.slug}`} className="hover:underline focus-visible:underline" data-testid="bilgi-madde-baglanti">{m.baslik}</Link></h2>
                    <p className="flex-1 text-sm text-muted-foreground">{m.ozet}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span>{m.guncelleme ? `Son güncelleme ${tarihBicim(m.guncelleme)}` : ""}</span>
                      <LinkButton href={`/hukuk/bilgi-bankasi/${m.slug}`} variant="outline" size="sm" aria-label={`${m.baslik} maddesini oku`}>Oku →</LinkButton>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
