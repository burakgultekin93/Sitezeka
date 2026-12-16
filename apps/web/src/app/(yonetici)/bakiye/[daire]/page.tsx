import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BakiyeGorunum } from "@/components/bakiye-gorunum";
import { BUGUN, daireBul, siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi, bolumTuruAdi } from "@/lib/birim";
import { KALEM_ADI, ayBicim, paraBicim, tarihBicim } from "@/lib/format";
import { gunFarki } from "@sitezeka/hesap";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { cariListesi } from "@/lib/veri/cari";
import { daireKisileri } from "@/lib/veri/kayit-iz-actions";
import { SilDugmesi } from "@/components/silme/sil-dugmesi";
import { SilinenlerPaneli } from "@/components/silme/silinenler-paneli";
import { DuzeltmeDugmesi } from "@/components/duzeltme/duzeltme-dugmesi";
import { SakinOnizlemeDugmesi } from "@/components/bakiye/onizleme-dugmesi";
import { DegisiklikIzi } from "@/components/duzeltme/degisiklik-izi";

export const dynamic = "force-dynamic";

export default async function BakiyeSayfasi({ params }: { params: Promise<{ daire: string }> }) {
  const { daire: id } = await params;
  const d = await daireBul(decodeURIComponent(id));
  if (!d) notFound();
  const b = birimEtiketi(await siteGetir());

  const kisiSonuc = await daireKisileri(d.id);
  const kisiler = kisiSonuc.ok ? kisiSonuc.kisiler : [];
  const cariler = (await cariListesi()).filter((c) => c.daireKod === d.id && (c.tur === "MALIK" || c.tur === "KIRACI"));
  const s = d.bakiye;
  const ekKalemler = Object.keys(s.kalemBakiyeleri).filter((k) => !["AIDAT", "YAKIT", "DEMIRBAS"].includes(k));
  const kartlar = ["AIDAT", "YAKIT", "DEMIRBAS", ...ekKalemler].map((kalem) => {
    const k = s.kalemBakiyeleri[kalem] ?? { anaparaKurus: 0, tazminatKurus: 0, toplamKurus: 0 };
    const acik = s.borclar.filter((b) => b.kalem === kalem && b.toplamKurus > 0).map((b) => b.vade).sort()[0];
    return { kalem, ad: KALEM_ADI[kalem] ?? kalem, anaparaKurus: k.anaparaKurus, gecikmeKurus: k.tazminatKurus, toplamKurus: k.toplamKurus, enEskiVade: acik ? tarihBicim(acik) : undefined };
  });
  const satirlar = s.borclar.map((b) => ({
    id: b.id,
    ad: KALEM_ADI[b.kalem] ?? b.kalem,
    vade: tarihBicim(b.vade),
    anaparaKurus: b.anaparaKurus,
    gecikmeKurus: b.tazminatKurus,
    toplamKurus: b.toplamKurus,
  }));

  // Dönem dökümü: her borçlandırma için tutar, mahsup edilen, kalan, gecikme günü.
  const ham = new Map(d.borclar.map((b) => [b.id, b]));
  const donemler = s.borclar
    .map((b) => {
      const h = ham.get(b.id)!;
      const mahsupEdilen = h.tutarKurus - b.anaparaKurus;
      return {
        id: b.id,
        donem: h.donem,
        kalemAd: KALEM_ADI[b.kalem] ?? b.kalem,
        vade: b.vade,
        tutarKurus: h.tutarKurus,
        mahsupEdilenKurus: mahsupEdilen,
        kalanKurus: b.toplamKurus,
        gecikmeGunu: b.anaparaKurus > 0 && b.vade < BUGUN ? gunFarki(b.vade, BUGUN) : 0,
      };
    })
    .sort((x, y) => (x.donem < y.donem ? -1 : x.donem > y.donem ? 1 : x.kalemAd.localeCompare(y.kalemAd, "tr")));

  // Mahsup satırları: ödeme tarihine göre grupla, "Eylül aidatı 1.500,00 ₺, tazminat 23,00 ₺" biçimi.
  const odemeToplam = new Map<string, number>();
  for (const o of d.odemeler) odemeToplam.set(o.tarih, (odemeToplam.get(o.tarih) ?? 0) + o.tutarKurus);
  const mahsupGrup = new Map<string, Map<string, { anapara: number; tazminat: number }>>();
  for (const m of s.mahsuplar) {
    const g = mahsupGrup.get(m.odemeTarihi) ?? new Map();
    const k = g.get(m.borcId) ?? { anapara: 0, tazminat: 0 };
    if (m.tur === "ANAPARA") k.anapara += m.tutarKurus;
    else k.tazminat += m.tutarKurus;
    g.set(m.borcId, k);
    mahsupGrup.set(m.odemeTarihi, g);
  }
  const mahsupSatirlari = [...odemeToplam.keys()].sort().reverse().map((tarih) => {
    const parcalar: string[] = [];
    for (const [borcId, k] of mahsupGrup.get(tarih) ?? []) {
      const h = ham.get(borcId)!;
      const ay = h.donem.slice(0, 4) === tarih.slice(0, 4) ? ayBicim(h.donem).split(" ")[0] : ayBicim(h.donem);
      const kalemAd = (KALEM_ADI[h.kalem] ?? h.kalem).toLocaleLowerCase("tr");
      const p = [];
      if (k.anapara > 0) p.push(`${ay} ${kalemAd} ${paraBicim(k.anapara)}`);
      if (k.tazminat > 0) p.push(`${p.length ? "" : ay + " " + kalemAd + " "}tazminat ${paraBicim(k.tazminat)}`.trim());
      parcalar.push(p.join(", "));
    }
    return { tarih, tutarKurus: odemeToplam.get(tarih)!, parcalar };
  });

  return (
    <>
      <Link href="/daireler" className="mb-3 inline-flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden /> {b.cogul}
      </Link>
      <SayfaBasligi baslik={`${d.id} · ${d.sakin}`} aciklama={`${d.tur !== "KONUT" ? `${bolumTuruAdi(d.tur)} · ` : ""}Bakiye durumu, ${tarihBicim(BUGUN)} itibarıyla`}>
        <div className="flex flex-wrap gap-2">
          {cariler.map((c) => (
            <LinkButton key={c.cariId} href={`/cari/${c.cariId}`} variant="outline" data-testid="cari-ekstre-link">Cari ekstre{cariler.length > 1 ? ` · ${c.tur === "MALIK" ? "Malik" : "Kiracı"}` : ""}</LinkButton>
          ))}
          <SakinOnizlemeDugmesi daireId={d.id} />
          <LinkButton href={`/ileri-tarihli?daire=${encodeURIComponent(d.id)}`} variant="outline" data-testid="odeme-plani-link">Ödeme planı</LinkButton>
        </div>
      </SayfaBasligi>
      <BakiyeGorunum kartlar={kartlar} satirlar={satirlar} toplamKurus={s.borcBakiyesiKurus} alacakKurus={s.alacakBakiyesiKurus} vadesiGelmisKurus={s.vadesiGelmisKurus} yaklasanKurus={s.yaklasanKurus} />

      <Card className="mt-6 overflow-hidden">
        <CardHeader>
          <CardTitle>Dönem dökümü</CardTitle>
          <CardDescription>Her ayın borcu, ödemelerle ne kadarının kapandığı ve kalan tutar (gecikme bedeli dahil).</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Dönem</TH>
                  <TH className="hidden md:table-cell">Kalem</TH>
                  <TH align="right">Borçlandırma</TH>
                  <TH align="right" className="hidden md:table-cell">Ödemeyle kapanan</TH>
                  <TH align="right">Kalan</TH>
                  <TH align="right" className="hidden md:table-cell">Gecikme</TH>
                  <TH><span className="sr-only">İşlem</span></TH>
                </TR>
              </THead>
              <TBody>
                {donemler.map((r) => (
                  <TR key={r.id}>
                    <TD className="whitespace-nowrap">{ayBicim(r.donem)}<span className="block text-xs text-muted-foreground md:hidden">{r.kalemAd}</span></TD>
                    <TD className="hidden md:table-cell">{r.kalemAd}</TD>
                    <TD align="right"><Tutar kurus={r.tutarKurus} tur="notr" className="font-normal" /></TD>
                    <TD align="right" className="hidden md:table-cell"><Tutar kurus={r.mahsupEdilenKurus} tur="alacak" className="font-normal" /></TD>
                    <TD align="right"><Tutar kurus={r.kalanKurus} tur="borc" /></TD>
                    <TD align="right" className="hidden md:table-cell">
                      {r.gecikmeGunu > 0 ? <Badge tone="warning">{r.gecikmeGunu} gün</Badge> : <span className="text-muted-foreground">—</span>}
                    </TD>
                    <TD align="right"><span className="inline-flex gap-1">{r.mahsupEdilenKurus === 0 && <SilDugmesi tur="TAHAKKUK" id={r.id} ozet={`${ayBicim(r.donem)} ${r.kalemAd} borcu`} etki="Bu borç satırı iptal edilir (ters fiş); bakiye düşer." testid="tahakkuk-sil" />}<DuzeltmeDugmesi tur="BORC_SATIRI" kayitId={r.id} baglam={`${ayBicim(r.donem)} ${r.kalemAd} borcu`} kompakt /><DegisiklikIzi tur="BORC_SATIRI" kayitId={r.id} baglam={`${ayBicim(r.donem)} ${r.kalemAd} borcu`} /></span></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <SilinenlerPaneli tur="TAHAKKUK" etiket="borç satırı" testid="silinenler-tahakkuk" />
      <SilinenlerPaneli tur="DAIRE_KISI" etiket="kişi bağı" testid="silinenler-bag" />

      {kisiler.length > 0 && (
        <Card className="mt-6" data-testid="daire-kisileri">
          <CardHeader>
            <CardTitle>Kişi bilgileri</CardTitle>
            <CardDescription>Bu {b.kucukTekil === "daire" ? "dairede" : `${b.kucukTekil} kaydında`} kayıtlı kişiler. Bilgi yanlışsa düzeltme talebi açabilirsiniz.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {kisiler.map((k) => (
                <li key={k.kisiId} className="flex flex-wrap items-center justify-between gap-2 py-2.5" data-testid="kisi-satir">
                  <span className="text-sm"><span className="font-medium">{k.ad}</span> <span className="text-muted-foreground">· {k.rol === "KIRACI" ? "Kiracı" : k.rol === "MALIK" ? "Malik" : k.rol}</span></span>
                  <span className="inline-flex gap-1"><SilDugmesi tur="DAIRE_KISI" id={k.baglId} ozet={`${k.ad} · ${k.rol === "MALIK" ? "Malik" : "Kiracı"} bağı`} etki="Kişinin bu daireyle bağı bitirilir; cari hesaplar ve geçmiş borçlar değişmez." testid="kisi-bag-sil" /><DuzeltmeDugmesi tur="DAIRE_KISI" kayitId={k.kisiId} baglam={`${k.ad} kişi bilgisi`} kompakt /><DegisiklikIzi tur="DAIRE_KISI" kayitId={k.kisiId} baglam={`${k.ad} kişi bilgisi`} /></span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Ödemeler nereye işlendi?</CardTitle>
          <CardDescription>
            Her ödeme, Ayarlar &gt; Tahsilat’taki sıraya göre borçlara dağıtılır.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {mahsupSatirlari.length === 0 ? (
            <p className="text-sm text-muted-foreground">Bu daire için henüz ödeme kaydı yok.</p>
          ) : (
            <ul className="divide-y divide-border" aria-label="Mahsup satırları">
              {mahsupSatirlari.map((m) => (
                <li key={m.tarih} className="py-3 text-sm">
                  <p>
                    <span className="font-medium">Ödeme {tarihBicim(m.tarih)}</span> <Tutar kurus={m.tutarKurus} tur="alacak" />
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {m.parcalar.length ? `→ ${m.parcalar.join(" · ")}` : "→ Hiçbir borca işlenmedi"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
