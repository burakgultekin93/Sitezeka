import Link from "next/link";
import { ChevronRight, Lock, Search, Users } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BosDurum } from "@/components/bos-durum";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { Sayfalama } from "@/components/liste/liste-cubugu";
import { ExcelYazdir } from "@/components/liste/excel-dugmesi";
import { ToplamCubugu } from "@/components/liste/toplam-cubugu";
import { kurusToplam } from "@sitezeka/hesap";
import { listeDurumu, sayfala } from "@/lib/liste";
import { cn } from "@/lib/utils";
import { cariListesi, type CariFiltreTur } from "@/lib/veri/cari";
import { siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi } from "@/lib/birim";

export const dynamic = "force-dynamic";

const SEKMELER: { v: CariFiltreTur; ad: string }[] = [{ v: "MALIK", ad: "Malikler" }, { v: "KIRACI", ad: "Kiracılar" }, { v: "TEDARIKCI", ad: "Tedarikçiler" }];

export default async function CariSayfasi({ searchParams }: { searchParams: Promise<{ tur?: string; q?: string; borclu?: string; sayfa?: string; adet?: string }> }) {
  const sp = await searchParams;
  const tur: CariFiltreTur = SEKMELER.some((s) => s.v === sp.tur) ? (sp.tur as CariFiltreTur) : "MALIK";
  const borclu = sp.borclu === "1";
  const q = (sp.q ?? "").slice(0, 60);
  const liste = await cariListesi({ tur, arama: q, sadeceBorclu: borclu });
  const b = birimEtiketi(await siteGetir());
  const ld = listeDurumu(sp);
  const sayfa = sayfala(liste, ld);
  const korunan = { tur, q: q || undefined, borclu: borclu ? "1" : undefined, adet: sp.adet };
  const url = (p: { tur?: string; q?: string; borclu?: string }) => {
    const u = new URLSearchParams();
    const t = p.tur ?? tur, qq = p.q ?? q, b = p.borclu ?? (borclu ? "1" : "");
    u.set("tur", t); if (qq) u.set("q", qq); if (b) u.set("borclu", b);
    return `/cari?${u.toString()}`;
  };
  const tedarik = tur === "TEDARIKCI";
  const toplam = kurusToplam(liste.map((c) => c.netKurus));
  return (
    <>
      <SayfaBasligi baslik="Cari hesaplar" aciklama="Her malik, kiracı ve tedarikçinin ayrı hesabı. Bir satıra tıklayın, hesap ekstresini görün.">
        <ExcelYazdir istek={{ baslik: "Cari hesaplar", dosya: `cari-${tur.toLowerCase()}`, sutunlar: [{ ad: "Ad", tur: "METIN" }, { ad: b.tekil, tur: "METIN" }, { ad: "Bakiye (borç)", tur: "TUTAR", topla: true }, { ad: "Avans", tur: "TUTAR", topla: true }, { ad: "Net", tur: "TUTAR", topla: true }], satirlar: liste.map((c) => [c.ad, c.daireKod ?? "", c.bakiyeKurus, c.avansKurus, c.netKurus]) }} />
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="size-3.5" aria-hidden /> Kişi adlarını yalnızca yönetici görür</span>
      </SayfaBasligi>
      <nav aria-label="Cari türü" className="mb-4 inline-flex rounded-lg bg-muted p-1">
        {SEKMELER.map((s) => (
          <Link key={s.v} href={url({ tur: s.v })} aria-current={s.v === tur ? "page" : undefined} data-testid={`cari-sekme-${s.v}`}
            className={cn("flex h-9 items-center rounded-md max-sm:h-11 px-4 text-sm font-medium", s.v === tur ? "bg-card shadow-card" : "text-muted-foreground hover:text-foreground")}>{s.ad}</Link>
        ))}
      </nav>
      <form action="/cari" className="mb-4 flex flex-wrap items-center gap-2" role="search">
        <input type="hidden" name="tur" value={tur} />
        {borclu && <input type="hidden" name="borclu" value="1" />}
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" aria-hidden />
          <Input name="q" defaultValue={q} placeholder={tedarik ? "Firma adı ara" : `Ad veya ${b.kucukTekil} ara (ör. B-7)`} aria-label="Cari ara" className="pl-9" />
        </div>
        <Button type="submit" variant="outline">Ara</Button>
        <Link href={url({ borclu: borclu ? "" : "1" })} data-testid="sadece-borclu" aria-pressed={borclu}
          className={cn("inline-flex h-11 items-center rounded-lg border px-4 text-sm font-medium", borclu ? "border-primary bg-primary-soft" : "border-border bg-card hover:bg-muted")}>Sadece borçlular</Link>
        {(q || borclu) && <Link href={`/cari?tur=${tur}`} className="inline-flex h-11 items-center px-2 text-sm text-primary underline">Temizle</Link>}
      </form>

      {liste.length === 0 ? (
        <BosDurum ikon={Users} baslik={q || borclu ? "Aramanıza uyan hesap yok" : tur === "KIRACI" ? "Kiracı hesabı yok" : "Hesap yok"}
          aciklama={q || borclu ? "Aramayı değiştirin ya da filtreyi temizleyin." : tur === "KIRACI" ? "Dairelere kiracı eklendiğinde kiracının ayrı hesabı otomatik açılır." : "Bu türde kayıtlı cari hesap bulunmuyor."}
          eylem={q || borclu ? { href: `/cari?tur=${tur}`, etiket: "Filtreyi temizle" } : undefined} />
      ) : (
        <Card className="overflow-hidden">
          <p className="border-b border-border px-4 py-2.5 text-sm text-muted-foreground" data-testid="cari-sayi">{liste.length} hesap · {tedarik ? "ödenecek" : "net bakiye"} toplamı <Tutar kurus={toplam} tur={tedarik ? "borc" : "borc"} /></p>
          <KaydirmaliTablo etiket="Cari hesap listesi" ilkSutunSabit>
            <THead>
              <TR className="hover:bg-transparent"><TH>{tedarik ? "Firma / kişi" : "Ad"}</TH><TH className="hidden sm:table-cell">{b.tekil}</TH><TH align="right">{tedarik ? "Ödenecek" : "Bakiye (borç)"}</TH>{!tedarik && <TH align="right" className="hidden sm:table-cell">Avans</TH>}{!tedarik && <TH align="right">Net</TH>}<TH><span className="sr-only">Ekstre</span></TH></TR>
            </THead>
            <TBody>
              {sayfa.satirlar.map((c) => (
                <TR key={c.cariId} data-testid="cari-satir" data-daire={c.daireKod} data-net={c.netKurus} data-bakiye={c.bakiyeKurus}>
                  <TD><Link href={`/cari/${c.cariId}`} className="flex min-h-11 min-w-[9rem] items-center font-medium hover:underline"><span className="line-clamp-2">{c.ad}</span></Link></TD>
                  <TD className="hidden whitespace-nowrap sm:table-cell">{c.daireKod ?? "—"}</TD>
                  <TD align="right" className="whitespace-nowrap"><Tutar kurus={c.bakiyeKurus} tur="borc" /></TD>
                  {!tedarik && <TD align="right" className="hidden whitespace-nowrap sm:table-cell"><Tutar kurus={c.avansKurus} tur="alacak" /></TD>}
                  {!tedarik && <TD align="right" className="whitespace-nowrap"><Tutar kurus={c.netKurus} tur={c.netKurus < 0 ? "alacak" : "borc"} /></TD>}
                  <TD align="right"><Link href={`/cari/${c.cariId}`} aria-label={`${c.ad} ekstresi`} className="inline-flex size-11 items-center justify-center text-muted-foreground"><ChevronRight className="size-4" aria-hidden /></Link></TD>
                </TR>
              ))}
            </TBody>
          </KaydirmaliTablo>
        </Card>
      )}
      <ToplamCubugu adet={liste.length} toplamlar={[{ etiket: tedarik ? "Ödenecek" : "Bakiye", kurus: kurusToplam(liste.map((c) => c.bakiyeKurus)) }, ...(tedarik ? [] : [{ etiket: "Avans", kurus: kurusToplam(liste.map((c) => c.avansKurus)) }, { etiket: "Net", kurus: toplam }])]} />
      <Sayfalama yol="/cari" korunan={korunan} s={sayfa} />
    </>
  );
}
