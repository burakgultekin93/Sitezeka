import { TarihAlani } from "@/components/ui/tarih-alani";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, FileText } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BosDurum } from "@/components/bos-durum";
import { YazdirDugmesi } from "@/components/cari/yazdir-dugmesi";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { KALEM_ADI, paraBicim, tarihBicim } from "@/lib/format";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";
import { cariEkstre } from "@/lib/veri/cari";

export const dynamic = "force-dynamic";
const TUR_ADI = { MALIK: "Malik", KIRACI: "Kiracı", TEDARIKCI: "Tedarikçi", PERSONEL: "Personel" } as const;
const tarih = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);

function Yon({ n, yon, tedarik }: { n: number; yon: "B" | "A" | "-"; tedarik: boolean }) {
  if (yon === "-") return <span>{paraBicim(0)}</span>;
  return <span>{paraBicim(Math.abs(n))} <span className="text-xs font-normal text-muted-foreground">{tedarik ? (yon === "A" ? "ödenecek" : "bizde alacak") : yon === "B" ? "borç" : "alacak"}</span></span>;
}

export default async function EkstreSayfasi({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ baslangic?: string; bitis?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const baslangic = tarih(sp.baslangic), bitis = tarih(sp.bitis);
  let e;
  try { e = await cariEkstre(id, { baslangic, bitis }); } catch (err) {
    if ((err as Error).message === "Cari bulunamadı.") notFound();
    return <BosDurum ikon={FileText} baslik="Ekstre hazırlanamadı" aciklama={(err as Error).message} eylem={{ href: `/cari/${id}`, etiket: "Tüm dönemi göster" }} />;
  }
  const SITE_ADI = (await siteGetir()).ad;
  const tedarik = e.cari.tur === "TEDARIKCI" || e.cari.tur === "PERSONEL";
  const aralik = `${baslangic ? tarihBicim(baslangic) : "başlangıç"} – ${bitis ? tarihBicim(bitis) : tarihBicim(BUGUN)}`;
  const yilBasi = `${BUGUN.slice(0, 4)}-01-01`;
  return (
    <>
      {/* Yalnız yazdırmada görünen başlık */}
      <div className="mb-4 hidden border-b border-black pb-3 print:block" data-testid="yazdir-baslik">
        <p className="text-lg font-bold">{SITE_ADI}</p>
        <p className="text-base font-semibold">Cari Hesap Ekstresi</p>
        <p className="text-sm">{e.cari.ad}{e.cari.daireKod ? ` · Daire ${e.cari.daireKod}` : ""} · {TUR_ADI[e.cari.tur]} · Tarih aralığı: {aralik} · Hazırlanma: {tarihBicim(BUGUN)}</p>
      </div>

      <div className="print:hidden">
        <Link href="/cari" className="mb-3 inline-flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" aria-hidden /> Cari hesaplar</Link>
        <SayfaBasligi baslik={e.cari.ad} aciklama={`${TUR_ADI[e.cari.tur]}${e.cari.daireKod ? ` · Daire ${e.cari.daireKod}` : ""} · Hesap ekstresi`}>
          <div className="flex flex-wrap gap-2">
            {e.cari.daireKod && <LinkButton href={`/bakiye/${e.cari.daireKod}`} variant="outline">Daire bakiyesi</LinkButton>}
            <YazdirDugmesi />
          </div>
        </SayfaBasligi>
        <form className="mb-5 flex flex-wrap items-end gap-3" aria-label="Dönem filtresi">
          <div className="grid gap-1"><label htmlFor="e-bas" className="text-sm font-medium">Başlangıç</label><TarihAlani id="e-bas" name="baslangic" defaultValue={baslangic} className="w-44" /></div>
          <div className="grid gap-1"><label htmlFor="e-bit" className="text-sm font-medium">Bitiş</label><TarihAlani id="e-bit" name="bitis" defaultValue={bitis} className="w-44" /></div>
          <Button type="submit" variant="outline" data-testid="ekstre-filtre">Göster</Button>
          <LinkButton href={`/cari/${id}?baslangic=${yilBasi}`} variant="ghost">Bu yıl</LinkButton>
          <LinkButton href={`/cari/${id}`} variant="ghost">Tümü</LinkButton>
        </form>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { ad: "Açılış bakiyesi", v: <Yon n={e.acilisBakiyeKurus} yon={e.acilisYonu} tedarik={tedarik} />, id: "ekstre-acilis" },
          { ad: "Dönem borcu", v: <Tutar kurus={e.toplamBorcKurus} tur="notr" />, id: "ekstre-borc" },
          { ad: "Dönem ödemesi / alacağı", v: <Tutar kurus={e.toplamAlacakKurus} tur="alacak" />, id: "ekstre-alacak" },
          { ad: "Kapanış bakiyesi", v: <Yon n={e.kapanisBakiyeKurus} yon={e.kapanisYonu} tedarik={tedarik} />, id: "ekstre-kapanis" },
        ].map((k) => (
          <div key={k.id} className="rounded-[var(--radius-card)] border border-border bg-card p-4 print:rounded-none">
            <p className="text-xs text-muted-foreground">{k.ad}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums" data-testid={k.id}>{k.v}</p>
          </div>
        ))}
      </div>

      {e.satirlar.length === 0 ? (
        <BosDurum ikon={FileText} baslik="Bu aralıkta hareket yok" aciklama="Seçtiğiniz tarihlerde bu hesaba borç ya da ödeme yazılmamış. Tarih aralığını genişletin." eylem={{ href: `/cari/${id}`, etiket: "Tüm dönemi göster" }} />
      ) : (
        <Card className="overflow-hidden print:rounded-none print:shadow-none">
          <KaydirmaliTablo etiket="Hesap ekstresi">
            <THead>
              <TR className="hover:bg-transparent"><TH>Tarih</TH><TH>Fiş no</TH><TH>Belge no</TH><TH>Açıklama</TH><TH align="right">Borç</TH><TH align="right">Alacak</TH><TH align="right">Bakiye</TH></TR>
            </THead>
            <TBody>
              <TR className="bg-muted/50 hover:bg-muted/50"><TD colSpan={6} className="font-medium">Açılış bakiyesi</TD><TD align="right"><Tutar kurus={Math.abs(e.acilisBakiyeKurus)} tur="notr" /></TD></TR>
              {e.satirlar.map((s, i) => (
                <TR key={`${s.fisId}-${i}`} data-testid="ekstre-satir">
                  <TD className="whitespace-nowrap">{tarihBicim(s.tarih)}</TD>
                  <TD>{s.fisNo ?? "—"}</TD>
                  <TD className="whitespace-nowrap">{s.belgeNo ?? "—"}</TD>
                  <TD className="min-w-56">{s.aciklama}{s.kalemKodu && <Badge className="ml-2" tone="neutral">{KALEM_ADI[s.kalemKodu] ?? s.kalemKodu}</Badge>}</TD>
                  <TD align="right">{s.borcKurus ? <Tutar kurus={s.borcKurus} tur="borc" /> : <span className="text-muted-foreground">—</span>}</TD>
                  <TD align="right">{s.alacakKurus ? <Tutar kurus={s.alacakKurus} tur="alacak" /> : <span className="text-muted-foreground">—</span>}</TD>
                  <TD align="right" className="whitespace-nowrap">{paraBicim(Math.abs(s.bakiyeKurus))} <span className="text-xs text-muted-foreground">{s.bakiyeYonu === "-" ? "" : s.bakiyeYonu}</span></TD>
                </TR>
              ))}
              <TR className="bg-muted/50 font-semibold hover:bg-muted/50"><TD colSpan={4}>Kapanış bakiyesi</TD><TD align="right"><Tutar kurus={e.toplamBorcKurus} tur="notr" /></TD><TD align="right"><Tutar kurus={e.toplamAlacakKurus} tur="notr" /></TD><TD align="right" className="whitespace-nowrap">{paraBicim(Math.abs(e.kapanisBakiyeKurus))} <span className="text-xs">{e.kapanisYonu === "-" ? "" : e.kapanisYonu}</span></TD></TR>
            </TBody>
          </KaydirmaliTablo>
        </Card>
      )}
      <p className="mt-2 text-xs text-muted-foreground">B: borç, A: alacak. Bakiye, ödemeler mahsup edildikten sonraki kalan tutardır.</p>

      {e.motor && (
        <Card className="mt-6 print:break-inside-avoid print:shadow-none">
          <CardHeader><CardTitle>Güncel durum (gecikme bedeli dahil)</CardTitle><CardDescription>Daire {e.motor.daireKod} için {tarihBicim(BUGUN)} itibarıyla, tüm hesaplar toplamı.</CardDescription></CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div><dt className="text-muted-foreground">Toplam borç</dt><dd className="font-semibold"><Tutar kurus={e.motor.borcBakiyesiKurus} tur="borc" /></dd></div>
              <div><dt className="text-muted-foreground">Ana borç</dt><dd><Tutar kurus={e.motor.anaparaKurus} tur="notr" /></dd></div>
              <div><dt className="text-muted-foreground">Gecikme bedeli</dt><dd><Tutar kurus={e.motor.tazminatKalanKurus} tur="borc" /></dd></div>
              <div><dt className="text-muted-foreground">Avans (fazla ödeme)</dt><dd><Tutar kurus={e.motor.alacakBakiyesiKurus} tur="alacak" /></dd></div>
            </dl>
            {e.motor.kalemler.length > 0 && <ul className="mt-3 flex flex-wrap gap-2 text-xs">{e.motor.kalemler.filter((k) => k.toplamKurus > 0).map((k) => <li key={k.kalem} className="rounded-full bg-muted px-3 py-1">{KALEM_ADI[k.kalem] ?? k.kalem}: {paraBicim(k.toplamKurus)}</li>)}</ul>}
          </CardContent>
        </Card>
      )}
    </>
  );
}
