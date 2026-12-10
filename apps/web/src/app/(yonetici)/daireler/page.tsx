import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DurumRozeti, type OdemeDurumu } from "@/components/ui/badge";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { BUGUN, daireleriGetir, siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi, bolumTuruAdi } from "@/lib/birim";
import { YAS_DILIMLERI, yasKodMu, yasKodu } from "@/lib/veri/panel";
import { Badge } from "@/components/ui/badge";
import { daireHukukDurumuGetir } from "@/lib/veri/hukuk-actions";
import { ListeCubugu, Sayfalama } from "@/components/liste/liste-cubugu";
import { ToplamCubugu } from "@/components/liste/toplam-cubugu";
import { kurusToplam } from "@sitezeka/hesap";
import { ara, listeDurumu, sayfala } from "@/lib/liste";
import { izinMesaji } from "@/lib/yetki";
import { Building2, Tag } from "lucide-react";


export const dynamic = "force-dynamic";

export default async function DairelerSayfasi({ searchParams }: { searchParams: Promise<{ blok?: string; yas?: string; durum?: string; q?: string; sayfa?: string; adet?: string }> }) {
  const sp = await searchParams;
  const b = birimEtiketi(await siteGetir());
  const { blok, yas } = sp;
  const ld = listeDurumu(sp);
  const gecikmisSecili = sp.durum === "gecikmis";
  const yasSecili = yasKodMu(yas) ? YAS_DILIMLERI.find((d) => d.kod === yas)! : undefined;
  const tumDaireler = await daireleriGetir();
  const bloklar = [...new Set(tumDaireler.map((d) => d.blok as string))].sort((x, y) => x.localeCompare(y, "tr", { numeric: true })); // sitenin gerçek blokları (tek blokta filtre gizli)
  const secili = bloklar.find((x) => x === blok);
  const liste = tumDaireler.filter((d) => !secili || d.blok === secili)
    .filter((d) => !yasSecili || d.bakiye.borclar.some((b) => b.anaparaKurus > 0 && yasKodu(b.vade, BUGUN) === yasSecili.kod))
    .filter((d) => !gecikmisSecili || d.gecikmis);
  const aranan = ara(liste, ld.q, (d) => `${d.id} ${d.sakin}`);
  const sayfa = sayfala(aranan, ld);
  const korunan = { blok: secili, yas: yasSecili?.kod, durum: gecikmisSecili ? "gecikmis" : undefined, q: ld.q || undefined, adet: sp.adet };

  const onizlemeYetkili = (await izinMesaji("okuma.mali")) === null; // SK-1: salt okunur sakin önizlemesi yalnız yetkili rolde
  const hukuk = await daireHukukDurumuGetir();
  const icrada = new Set(hukuk.ok ? Object.entries(hukuk.durumlar).filter(([, v]) => v.asama === "ICRADA").map(([k]) => k) : []);

  const satirlar = sayfa.satirlar.map((d) => {
    const durum: OdemeDurumu = d.borcKurus === 0 ? "ODENDI" : d.gecikmis ? "GECIKMIS" : "BEKLIYOR";
    return { d, borc: d.borcKurus, durum };
  });

  return (
    <>
      <SayfaBasligi baslik={b.cogul} aciklama={`${aranan.length} ${b.kucukTekil}. Bir ${b.yonelme} tıklayarak kalem kalem borç durumunu görün.`}>
        {/* Toplu işlem: satırlardaki kutular bu forma bağlıdır (form="daire-secim"); seçilenler GET ile etiket ekranına gider. */}
        <form id="daire-secim" method="get" action="/hukuk/adres-etiketi">
          <button type="submit" data-testid="toplu-etiket" className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted">
            <Tag className="size-4" aria-hidden /> Seçilenlere adres etiketi
          </button>
        </form>
      </SayfaBasligi>
      {yasSecili && (
        <p className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-primary-soft px-3 py-2 text-sm" data-testid="yas-filtre">
          Filtre: <strong>{yasSecili.ad}</strong> vadeli açık borcu olan {b.kucukCogul}.
          <LinkButton href="/daireler" variant="ghost" size="sm">Filtreyi kaldır</LinkButton>
        </p>
      )}
      {gecikmisSecili && (
        <p className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-primary-soft px-3 py-2 text-sm" data-testid="gecikmis-filtre">
          Filtre: <strong>gecikmiş {b.kucukCogul}</strong>.
          <LinkButton href="/daireler" variant="ghost" size="sm">Filtreyi kaldır</LinkButton>
        </p>
      )}
      <ListeCubugu yol="/daireler" q={ld.q} korunan={{ blok: secili, yas: yasSecili?.kod, durum: korunan.durum, adet: sp.adet }} aramaYer={`${b.tekil} no veya sakin adı ara…`}
        excel={{ baslik: "Daireler", dosya: "daireler", sutunlar: [{ ad: b.tekil, tur: "METIN" }, { ad: "Tür", tur: "METIN" }, { ad: "Sakin", tur: "METIN" }, { ad: "Güncel borç", tur: "TUTAR", topla: true }], satirlar: aranan.map((d) => [d.id, bolumTuruAdi(d.tur), d.sakin, d.borcKurus]) }} />
      {bloklar.length > 1 && <nav aria-label="Blok filtresi" className="mb-4 flex flex-wrap gap-2">
        {[{ k: undefined, ad: "Tümü" }, ...bloklar.map((x) => ({ k: x, ad: `${x} Blok` }))].map(({ k, ad }) => {
          const aktif = k === secili;
          return (
            <LinkButton
              key={ad}
              href={`/daireler${k || yasSecili || gecikmisSecili || ld.q ? "?" : ""}${[k ? `blok=${encodeURIComponent(k)}` : "", yasSecili ? `yas=${encodeURIComponent(yasSecili.kod)}` : "", gecikmisSecili ? "durum=gecikmis" : "", ld.q ? `q=${encodeURIComponent(ld.q)}` : ""].filter(Boolean).join("&")}`}
              variant={aktif ? "default" : "outline"}
              size="sm"
              aria-current={aktif ? "true" : undefined}
              className="h-11 min-w-16"
            >
              {ad}
            </LinkButton>
          );
        })}
      </nav>}

      {tumDaireler.length === 0 ? (
        <BosDurum ikon={Building2} baslik={`Henüz ${b.kucukTekil} eklenmedi`} aciklama={`İlk adım ${b.cogulBelirtme} tanımlamak: Excel listenizi yükleyin ya da kurulum sihirbazını izleyin.`} eylem={{ href: "/aktarim", etiket: "Excel'den aktar" }} ikincil={{ href: "/kurulum", etiket: "Kurulum sihirbazı" }} />
      ) : aranan.length === 0 ? (
        <BosDurum ikon={Building2} baslik={`Bu blokta ${b.kucukTekil} yok`} aciklama="Başka bir blok seçin ya da filtreyi kaldırın." eylem={{ href: "/daireler", etiket: "Tümünü göster" }} />
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <caption className="sr-only">{b.tekil} listesi</caption>
            <THead>
              <TR className="hover:bg-transparent">
                <TH className="w-12"><span className="sr-only">Etiket için seç</span></TH>
                <TH>{b.tekil}</TH>
                <TH className="hidden sm:table-cell">Tür</TH>
                <TH className="hidden sm:table-cell">Sakin</TH>
                <TH>Durum</TH>
                <TH align="right">Güncel borç</TH>
                <TH className="hidden w-32 md:table-cell"><span className="sr-only">İşlem</span></TH>
              </TR>
            </THead>
            <TBody>
              {satirlar.map(({ d, borc, durum }) => (
                <TR key={d.id}>
                  <TD><input type="checkbox" form="daire-secim" name="daireler" value={d.id} className="size-5" aria-label={`${d.id} dairesini adres etiketi için seç`} data-testid="daire-sec" /></TD>
                  <TD className="font-semibold whitespace-nowrap"><a href={`/bakiye/${d.id}`} className="-my-2 inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline md:hidden">{d.id}</a><span className="hidden md:inline">{d.id}</span>{icrada.has(d.id) && <Badge tone="warning" className="ml-2" data-testid="icrada-rozet">İcrada</Badge>}</TD>
                  <TD className="hidden sm:table-cell" data-testid="bolum-turu"><Badge tone={d.tur === "KONUT" ? "neutral" : "primary"}>{bolumTuruAdi(d.tur)}</Badge></TD>
                  <TD className="hidden sm:table-cell">{d.sakin}</TD>
                  <TD><DurumRozeti durum={durum} /></TD>
                  <TD align="right"><Tutar kurus={borc} tur="borc" /></TD>
                  <TD className="hidden md:table-cell">
                    <LinkButton href={`/bakiye/${d.id}`} variant="ghost" size="sm" aria-label={`${d.id} bakiyesini aç`}>
                      Bakiye
                    </LinkButton>
                    {onizlemeYetkili && (
                      <a href={`/sakin/${encodeURIComponent(d.id)}?onizleme=1`} target="_blank" rel="noopener noreferrer" className="block px-3 py-1 text-xs font-medium text-primary underline-offset-2 hover:underline" aria-label={`${d.id} dairesini sakin gözüyle aç (yeni sekme)`}>
                        Sakin gözüyle
                      </a>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}
      <ToplamCubugu adet={aranan.length} toplamlar={[{ etiket: "Güncel borç", kurus: kurusToplam(aranan.map((d) => d.borcKurus)) }]} />
      <Sayfalama yol="/daireler" korunan={korunan} s={sayfa} />
    </>
  );
}
