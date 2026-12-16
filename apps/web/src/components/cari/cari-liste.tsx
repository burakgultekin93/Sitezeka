"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { KisayolCubugu } from "@/components/ortak/kisayol-cubugu";
import { kisayollariUret } from "@/components/daire/daire-kisayollari";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { ListeFiltreCubugu, type Sekme } from "@/components/liste-ekran/liste-filtre-cubugu";
import type { SeritOzeti } from "@/components/ortak/ust-serit";
import { gecisiTetikle } from "@/lib/istemci-yenile";
import { cariKisiKimligi } from "@/lib/kisi-baglanti-actions";
import type { CariListeSatiri } from "@/lib/veri/liste-filtre";

const TUR_AD: Record<CariListeSatiri["tur"], string> = { MALIK: "Malik", KIRACI: "Kiracı", TEDARIKCI: "Tedarikçi", PERSONEL: "Personel" };

/** Cari hesaplar listesi (istemci): daire listesiyle aynı çubuk (sekmeler, bakiye süzgeci, İşlemler). Süzgeç URL'dedir. */
export function CariListe({ satirlar, sekmeler, aktifSekme, bakiye, arama, ozetler, filtredeAdet, bugun, birim }: {
  satirlar: CariListeSatiri[]; sekmeler: Sekme[]; aktifSekme: string; bakiye: string; arama: string; ozetler: SeritOzeti[]; filtredeAdet: number; bugun: string; birim: string;
}) {
  const { izinVar } = useYetki();
  const yol = usePathname();
  const router = useRouter();
  const sp = useSearchParams();
  const kisiKartiAc = async (cariId: string) => {
    const r = await cariKisiKimligi(cariId);
    if (r.ok && r.kisiId) { const p = new URLSearchParams(sp.toString()); p.set("kisi", r.kisiId); router.push(`${yol}?${p}`, { scroll: false }); gecisiTetikle(); }
    else { router.push(`/cari/${cariId}`); gecisiTetikle(); }
  };
  const git = (url: string) => { router.push(url); gecisiTetikle(); };
  const daireli = (c: CariListeSatiri) => (c.tur === "MALIK" || c.tur === "KIRACI") && !!c.daireKod;
  const [secili, setSecili] = React.useState<Set<string>>(new Set());
  const anahtar = `${aktifSekme}|${bakiye}|${arama}`;
  React.useEffect(() => { setSecili(new Set()); }, [anahtar]);
  const idler = satirlar.map((s) => s.cariId);
  const hepsi = idler.length > 0 && idler.every((i) => secili.has(i));
  const degistir = (id: string) => setSecili((o) => { const y = new Set(o); if (y.has(id)) y.delete(id); else y.add(id); return y; });
  const odenecekSekmesi = aktifSekme === "TEDARIKCI" || aktifSekme === "PERSONEL";

  return (
    <>
      <ListeFiltreCubugu
        ozetler={ozetler} aramaYer={`Ad veya ${birim} ara (ör. B-7)…`} arama={arama} sekmeler={sekmeler} aktifSekme={aktifSekme} bakiye={bakiye}
        secili={secili.size} seciliTemizle={() => setSecili(new Set())}
        islemler={{ ekran: "cari", secili: [...secili], filtredeAdet, hesapOzetiVar: true, bugun }}
      />
      {satirlar.length === 0 ? (
        <BosDurum ikon={Users} baslik="Bu süzgece uyan hesap yok" aciklama="Başka bir sekme seçin ya da bakiye süzgecini temizleyin. Dairelere kiracı eklendiğinde kiracının ayrı hesabı otomatik açılır." eylem={{ href: yol, etiket: "Tüm süzgeçleri temizle" }} />
      ) : (
        <Card className="overflow-hidden">
          <KaydirmaliTablo etiket="Cari hesap listesi" ilkSutunSabit>
            <THead>
              <TR className="hover:bg-transparent">
                <TH className="w-12"><input type="checkbox" className="size-5" checked={hepsi} onChange={() => setSecili(hepsi ? new Set() : new Set(idler))} aria-label="Listedeki tümünü seç" data-testid="tumunu-sec" /></TH>
                <TH>Ad</TH><TH className="hidden sm:table-cell">Tür</TH><TH className="hidden sm:table-cell">{birim}</TH>
                <TH align="right">{odenecekSekmesi ? "Ödenecek" : "Borç"}</TH>{!odenecekSekmesi && <TH align="right" className="hidden sm:table-cell" title="Vadesi henüz gelmemiş borç (bölümün toplamı)">Yaklaşan</TH>}{!odenecekSekmesi && <TH align="right" className="hidden sm:table-cell">Alacak</TH>}<TH className="w-px"><span className="sr-only">Ekstre</span></TH>
              </TR>
            </THead>
            <TBody>
              {satirlar.map((c) => {
                const odenecek = c.tur === "TEDARIKCI" || c.tur === "PERSONEL";
                return (
                  <TR key={c.cariId} data-testid="cari-satir" data-daire={c.daireKod} data-net={c.netKurus} data-bakiye={c.bakiyeKurus} data-secili={secili.has(c.cariId)}>
                    <TD><input type="checkbox" className="size-5" checked={secili.has(c.cariId)} onChange={() => degistir(c.cariId)} aria-label={`${c.ad} hesabını seç`} data-testid="satir-sec" /></TD>
                    <TD>{c.tur === "MALIK" || c.tur === "KIRACI"
                      ? <button type="button" onClick={() => void kisiKartiAc(c.cariId)} title="Kişi kartını aç" data-testid="cari-kisi-ad" className="flex min-h-11 min-w-[8rem] items-center text-left font-medium text-primary hover:underline"><span className="line-clamp-2">{c.ad}</span>{!c.aktif && <Badge tone="neutral" className="ml-2">Eski</Badge>}</button>
                      : <Link href={`/cari/${c.cariId}`} prefetch={false} className="flex min-h-11 min-w-[8rem] items-center font-medium hover:underline"><span className="line-clamp-2">{c.ad}</span>{!c.aktif && <Badge tone="neutral" className="ml-2">Eski</Badge>}</Link>}<span className="block text-xs text-muted-foreground sm:hidden">{TUR_AD[c.tur]}{c.daireKod ? ` · ${c.daireKod}` : ""}</span></TD>
                    <TD className="hidden sm:table-cell">{TUR_AD[c.tur]}</TD>
                    <TD className="hidden whitespace-nowrap sm:table-cell">{c.daireKod ?? "—"}</TD>
                    <TD align="right" className="whitespace-nowrap">{odenecekSekmesi ? <Tutar kurus={c.alacakKurus} tur="borc" /> : odenecek ? <span className="text-xs text-muted-foreground">ödenecek </span> : <Tutar kurus={c.borcKurus} tur="borc" />}{odenecek && !odenecekSekmesi && <Tutar kurus={c.alacakKurus} tur="borc" />}</TD>
                    {!odenecekSekmesi && <TD align="right" className="hidden whitespace-nowrap sm:table-cell" data-testid="cari-yaklasan" data-kurus={c.daireYaklasanKurus ?? 0} title={odenecek || c.daireYaklasanKurus === undefined ? undefined : "Bölümün vadesi gelmemiş borcu"}>{odenecek || c.daireYaklasanKurus === undefined ? <span className="text-muted-foreground">—</span> : <Tutar kurus={c.daireYaklasanKurus} tur="notr" />}</TD>}
                    {!odenecekSekmesi && <TD align="right" className="hidden whitespace-nowrap sm:table-cell">{odenecek ? <span className="text-muted-foreground">—</span> : <Tutar kurus={c.alacakKurus} tur="alacak" />}</TD>}
                    <TD align="right" className="whitespace-nowrap">
                      <KisayolCubugu boyut="satir" etiket={`${c.ad} hızlı işlemler`} testid="kisayol-cubugu-satir" className="justify-end" ogeler={kisayollariUret({
                        kod: c.daireKod ?? "", izinVar, nesne: c.ad, testOnek: "cari-kisayol",
                        ...(daireli(c) ? { tahsilat: () => git(`/daireler?daire=${encodeURIComponent(c.daireKod!)}&ds=tahsilat`), borc: () => git(`/daireler?daire=${encodeURIComponent(c.daireKod!)}&ds=borc`), kisi: () => void kisiKartiAc(c.cariId), daire: () => git(`/daireler?daire=${encodeURIComponent(c.daireKod!)}`) } : {}),
                        cari: () => git(`/cari/${c.cariId}`),
                      })} />
                      <Link href={`/cari/${c.cariId}`} prefetch={false} aria-label={`${c.ad} ekstresi`} title="Cari hesap ekstresi" className="inline-flex size-11 items-center justify-center text-muted-foreground md:hidden"><ChevronRight className="size-4" aria-hidden /></Link>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </KaydirmaliTablo>
        </Card>
      )}
    </>
  );
}
