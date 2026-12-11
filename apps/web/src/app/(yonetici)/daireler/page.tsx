import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { DurumRozeti, type OdemeDurumu } from "@/components/ui/badge";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { BUGUN, daireleriGetir, hisseOzetiGetir, siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi, bolumTuruAdi } from "@/lib/birim";
import { YAS_DILIMLERI, yasKodMu, yasKodu } from "@/lib/veri/panel";
import { Badge } from "@/components/ui/badge";
import { daireHukukDurumuGetir } from "@/lib/veri/hukuk-actions";
import { ListeCubugu, Sayfalama } from "@/components/liste/liste-cubugu";
import { ToplamCubugu } from "@/components/liste/toplam-cubugu";
import { kurusToplam } from "@sitezeka/hesap";
import { ara, listeDurumu, sayfala } from "@/lib/liste";
import { izinMesaji } from "@/lib/yetki";
import { Building2, Eye, Tag, Wallet } from "lucide-react";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { DaireDuzenle } from "@/components/daire/daire-duzenle";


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

  const duzenleyebilir = (await izinMesaji("daire.duzenle")) === null;
  const toplamM2 = tumDaireler.reduce((t, d) => t + d.m2, 0);
  const hz = await hisseOzetiGetir(); // blok/arama filtresinden bağımsız, tüm site
  const hisseVar = (d: { arsaPayi: number }) => d.arsaPayi > 0;
  const bugunIso = BUGUN;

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
        <>
        <section aria-label="Alan ve hisse özeti" data-testid="daire-ozet" className="mb-3 grid gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm sm:grid-cols-2">
          <p>Toplam alan: <strong className="tabular-nums" data-testid="ozet-m2">{toplamM2.toLocaleString("tr-TR")} m²</strong></p>
          <p>Hisse toplamı: <strong className="tabular-nums" data-testid="ozet-hisse">{hz.payda === 0 ? "girilmedi" : `${hz.toplamPay.toLocaleString("tr-TR")} / ${hz.payda.toLocaleString("tr-TR")}`}</strong></p>
          {(hz.fark !== 0 || !hz.paydaTutarli || hz.hisseGirilmeyen > 0) && (
            <p role="status" data-testid="hisse-uyari" className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900 sm:col-span-2">
              {!hz.paydaTutarli ? "Bölümlerin hisse paydaları farklı; toplam kontrol edilemiyor." : hz.fark > 0 ? `Hisseler toplamı tutmuyor: eksik ${hz.fark.toLocaleString("tr-TR")} hisse.` : hz.fark < 0 ? `Hisseler toplamı tutmuyor: fazla ${(-hz.fark).toLocaleString("tr-TR")} hisse.` : ""}
              {hz.hisseGirilmeyen > 0 && ` ${hz.hisseGirilmeyen} ${b.kucukTekil} için hisse girilmedi.`} Hisse payına göre dağıtılan giderler doğru çıkmaz; satırdaki Düzenle ile tamamlayın.
            </p>
          )}
        </section>
        <Card className="overflow-hidden">
          <KaydirmaliTablo etiket={`${b.tekil} listesi`} tabloClassName="[&_td]:px-2 [&_th]:px-2 md:[&_td]:px-4 md:[&_th]:px-4">
            <caption className="sr-only">{b.tekil} listesi</caption>
            <THead>
              <TR className="hover:bg-transparent">
                <TH className="w-12"><span className="sr-only">Etiket için seç</span></TH>
                <TH>{b.tekil}</TH>
                <TH className="hidden sm:table-cell">Tür</TH>
                <TH align="right" className="hidden sm:table-cell">m²</TH>
                <TH className="hidden sm:table-cell">Hisse</TH>
                <TH>Malik</TH>
                <TH className="hidden md:table-cell">Kiracı</TH>
                <TH>Durum</TH>
                <TH align="right">Güncel borç</TH>
                <TH className="w-28"><span className="sr-only">İşlem</span></TH>
              </TR>
            </THead>
            <TBody>
              {satirlar.map(({ d, borc, durum }) => (
                <TR key={d.id}>
                  <TD><input type="checkbox" form="daire-secim" name="daireler" value={d.id} className="size-5" aria-label={`${d.id} dairesini adres etiketi için seç`} data-testid="daire-sec" /></TD>
                  <TD className="font-semibold whitespace-nowrap"><a href={`/bakiye/${d.id}`} className="-my-2 inline-flex min-h-11 items-center text-primary underline-offset-2 hover:underline md:hidden">{d.id}</a><span className="hidden md:inline">{d.id}</span>{icrada.has(d.id) && <Badge tone="warning" className="ml-2" data-testid="icrada-rozet">İcrada</Badge>}</TD>
                  <TD className="hidden sm:table-cell" data-testid="bolum-turu"><Badge tone={d.tur === "KONUT" ? "neutral" : "primary"}>{bolumTuruAdi(d.tur)}</Badge></TD>
                  <TD align="right" className="hidden sm:table-cell" data-testid="daire-m2">{d.m2.toLocaleString("tr-TR")}</TD>
                  <TD className="hidden whitespace-nowrap sm:table-cell" data-testid="daire-hisse">
                    {hisseVar(d) ? `${d.arsaPayi}/${d.arsaPayiPayda}` : (<><span aria-hidden>—</span> <Badge tone="neutral" className="ml-1">hisse girilmedi</Badge></>)}
                  </TD>
                  <TD data-testid="daire-malik" className="max-w-[6.5rem] md:max-w-[13rem]">
                    <span className="block truncate whitespace-nowrap" title={d.malikler.join(", ") || undefined}>{d.malikler.length ? d.malikler.join(", ") : <span className="text-muted-foreground">—</span>}</span>
                    {d.kiraci && <span className="block truncate whitespace-nowrap text-xs text-muted-foreground md:hidden" title={d.kiraci}>kiracı: {d.kiraci}</span>}
                  </TD>
                  <TD className="hidden max-w-[13rem] md:table-cell" data-testid="daire-kiraci">
                    {d.kiraci ? <span className="block truncate whitespace-nowrap" title={d.kiraci}>{d.kiraci}</span> : <span className="text-muted-foreground">—</span>}
                  </TD>
                  <TD><DurumRozeti durum={durum} /></TD>
                  <TD align="right" className="whitespace-nowrap"><Tutar kurus={borc} tur="borc" /></TD>
                  <TD className="whitespace-nowrap">
                    <div className="flex items-center justify-end gap-0.5">
                      {duzenleyebilir && <DaireDuzenle d={{ daireId: d.dbId, kod: d.id, m2: d.m2, arsaPayi: hisseVar(d) ? d.arsaPayi : null, arsaPayiPayda: hisseVar(d) ? d.arsaPayiPayda : null, malikler: d.malikler, kiraci: d.kiraci, kiraciBaslangic: d.kiraciBaslangic, malikBaslangic: d.malikBaslangic, malikListesi: d.malikListesi, bugun: bugunIso }} />}
                      <a href={`/bakiye/${d.id}`} title="Bakiye" aria-label={`${d.id} bakiyesini aç`} className="hidden size-10 items-center justify-center rounded-lg text-primary hover:bg-muted md:inline-flex"><Wallet className="size-4" aria-hidden /></a>
                      {onizlemeYetkili && (
                        <a href={`/sakin/${encodeURIComponent(d.id)}?onizleme=1`} target="_blank" rel="noopener noreferrer" title="Sakin gözüyle (yeni sekme)" aria-label={`${d.id} dairesini sakin gözüyle aç (yeni sekme)`} className="hidden size-10 items-center justify-center rounded-lg text-primary hover:bg-muted md:inline-flex"><Eye className="size-4" aria-hidden /></a>
                      )}
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </KaydirmaliTablo>
        </Card>
        </>
      )}
      <ToplamCubugu adet={aranan.length} toplamlar={[{ etiket: "Güncel borç", kurus: kurusToplam(aranan.map((d) => d.borcKurus)) }]} />
      <Sayfalama yol="/daireler" korunan={korunan} s={sayfa} />
    </>
  );
}
