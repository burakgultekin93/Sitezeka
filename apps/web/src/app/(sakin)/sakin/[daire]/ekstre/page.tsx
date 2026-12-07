import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileSearch, Printer } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button, LinkButton } from "@/components/ui/button";
import { Tutar } from "@/components/tutar";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";
import { birimEtiketi } from "@/lib/birim";
import { sakinEkstreGetir } from "@/lib/veri/sakin-portal-actions";
import { kalemAdi } from "@/lib/veri/sakin";
import { OnizlemeSeridi } from "@/components/sakin/onizleme-seridi";
import { onizlemeModu } from "@/lib/veri/sakin-erisim";
import { paraBicim, tarihBicim } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hesap ekstresi · Doku Yönetim" };

const DONEMLER = [{ k: "3", ad: "Son 3 ay" }, { k: "6", ad: "Son 6 ay" }, { k: "12", ad: "Son 12 ay" }, { k: "yil", ad: "Bu yıl" }] as const;
/** Yalnız tarih metni kaydırma (para hesabı yok). */
const ayOnce = (iso: string, n: number) => { const d = new Date(`${iso.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 10); };
const TUR_AD = { TAHAKKUK: "Borçlandırma", GECIKME: "Gecikme bedeli", ODEME: "Ödeme" } as const;

export default async function EkstreSayfasi({ params, searchParams }: { params: Promise<{ daire: string }>; searchParams: Promise<{ donem?: string; kalem?: string | string[]; onizleme?: string }> }) {
  const { daire } = await params;
  const q = await searchParams;
  const kod = decodeURIComponent(daire);
  const onizleme = await onizlemeModu(q.onizleme === "1");
  const oz = onizleme ? "?onizleme=1" : "";
  const donem = DONEMLER.some((d) => d.k === q.donem) ? q.donem! : "12";
  const baslangic = donem === "yil" ? `${BUGUN.slice(0, 4)}-01-01` : ayOnce(BUGUN, Number(donem) - 1);
  const secili = (Array.isArray(q.kalem) ? q.kalem : q.kalem ? [q.kalem] : []).filter((k) => /^[A-Z]{2,12}$/.test(k));

  const tum = await sakinEkstreGetir(kod, { baslangic, bitis: BUGUN });
  if (!tum.ok) notFound();
  const sonuc = secili.length ? await sakinEkstreGetir(kod, { baslangic, bitis: BUGUN, kalemler: secili }) : tum;
  if (!sonuc.ok) notFound();
  const e = sonuc.ekstre;
  const birim = birimEtiketi(await siteGetir());
  const kalemler = tum.ekstre.kalemOzeti;
  const pdfYol = `/sakin/${e.daireKod}/ekstre/pdf?baslangic=${baslangic}&bitis=${BUGUN}${secili.length ? `&kalem=${secili.join(",")}` : ""}`;

  return (
    <div className="space-y-5">
      {onizleme && <OnizlemeSeridi />}
      <div>
        <LinkButton href={`/sakin/${e.daireKod}${oz}`} variant="ghost" size="sm" className="-ml-3"><ArrowLeft /> Ana ekran</LinkButton>
        <h1 className="text-2xl font-semibold tracking-tight">Hesap ekstresi</h1>
        <p className="text-sm text-muted-foreground">{birim.tekil} {e.daireKod} · {tarihBicim(e.baslangic)} – {tarihBicim(e.bitis)}</p>
      </div>

      <Card className="p-4">
        <form method="get" className="space-y-4" data-testid="ekstre-suzgec">
          {onizleme && <input type="hidden" name="onizleme" value="1" />}
          <div className="grid gap-1.5">
            <label htmlFor="donem" className="text-sm font-medium">Dönem</label>
            <select id="donem" name="donem" defaultValue={donem} className="h-12 rounded-lg border border-border bg-card px-3 text-base">
              {DONEMLER.map((d) => <option key={d.k} value={d.k}>{d.ad}</option>)}
            </select>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Kalem (boşsa hepsi)</legend>
            <div className="flex flex-wrap gap-2">
              {kalemler.map((k) => (
                <label key={k.kalem} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary-soft">
                  <input type="checkbox" name="kalem" value={k.kalem} defaultChecked={secili.includes(k.kalem)} className="size-5" />{k.ad}
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" className="h-12 w-full sm:w-auto" data-testid="ekstre-uygula">Göster</Button>
        </form>
      </Card>

      {e.bosDonem ? (
        <Card className="flex flex-col items-center gap-2 p-8 text-center" data-testid="ekstre-bos">
          <FileSearch className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">Bu dönemde hareket yok.</p>
          <p className="text-sm text-muted-foreground">Farklı bir dönem veya kalem seçebilirsiniz.</p>
        </Card>
      ) : (
        <>
          <section aria-labelledby="kalem-ozet">
            <h2 id="kalem-ozet" className="mb-2 text-lg font-semibold">Kalem özeti</h2>
            <Card className="divide-y divide-border" data-testid="kalem-ozeti">
              {e.kalemOzeti.map((k) => (
                <div key={k.kalem} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0"><p className="font-medium">{k.ad}</p><p className="text-xs text-muted-foreground">Borç {paraBicim(k.borcKurus)} · Ödenen {paraBicim(k.alacakKurus)}</p></div>
                  <div className="text-right"><p className="text-xs text-muted-foreground">Güncel bakiye</p><Tutar kurus={k.guncelBakiyeKurus} tur="borc" /></div>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 bg-muted/50 p-4 font-semibold"><span>Güncel borç</span><Tutar kurus={e.guncelBorcKurus} tur="borc" className="text-lg" /></div>
            </Card>
            {e.avansKurus > 0 && <p className="mt-2 text-sm text-success-text">Ayrıca ileriki borçlara sayılan fazla ödemeniz: {paraBicim(e.avansKurus)}</p>}
          </section>

          <section aria-labelledby="hareketler">
            <h2 id="hareketler" className="mb-2 text-lg font-semibold">Hareketler</h2>
            {/* Geniş ekran: tablo */}
            <Card className="hidden overflow-x-auto md:block" data-testid="ekstre-tablo">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left text-xs text-muted-foreground"><tr><th scope="col" className="px-4 py-3">Tarih</th><th scope="col" className="px-4 py-3">Açıklama</th><th scope="col" className="px-4 py-3 text-right">Borç</th><th scope="col" className="px-4 py-3 text-right">Ödeme</th><th scope="col" className="px-4 py-3 text-right">Bakiye</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {e.satirlar.map((s, i) => (
                    <tr key={i}>
                      <td className="px-4 py-3 whitespace-nowrap">{tarihBicim(s.tarih)}</td>
                      <td className="px-4 py-3">{s.aciklama}</td>
                      <td className="px-4 py-3 text-right">{s.borcKurus ? <Tutar kurus={s.borcKurus} tur="borc" /> : ""}</td>
                      <td className="px-4 py-3 text-right">{s.alacakKurus ? <Tutar kurus={s.alacakKurus} tur="alacak" /> : ""}</td>
                      <td className="px-4 py-3 text-right"><Tutar kurus={s.bakiyeKurus} tur="notr" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            {/* 390px: kart listesi */}
            <Card className="divide-y divide-border md:hidden" data-testid="ekstre-kartlar">
              {e.satirlar.map((s, i) => (
                <article key={i} className="space-y-1 p-4">
                  <div className="flex items-center justify-between gap-3"><p className="text-sm font-medium">{tarihBicim(s.tarih)}</p><span className="text-xs text-muted-foreground">{TUR_AD[s.tur]} · {kalemAdi(s.kalem)}</span></div>
                  <p className="text-sm text-muted-foreground">{s.aciklama}</p>
                  <div className="flex items-center justify-between gap-3">
                    {s.alacakKurus ? <Tutar kurus={s.alacakKurus} tur="alacak" /> : <Tutar kurus={s.borcKurus} tur="borc" />}
                    <span className="text-xs text-muted-foreground">Bakiye <span className="tabular-nums">{paraBicim(s.bakiyeKurus)}</span></span>
                  </div>
                </article>
              ))}
            </Card>
          </section>
        </>
      )}

      <div className="space-y-3">
        <a href={pdfYol} target="_blank" rel="noreferrer" data-testid="ekstre-yazdir" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 font-medium text-primary-foreground hover:bg-primary/90 sm:w-auto">
          <Printer className="size-4" aria-hidden /> Yazdır / PDF olarak kaydet<span className="sr-only"> (yeni sekmede açılır)</span>
        </a>
        <p className="text-xs text-muted-foreground" data-testid="ekstre-alt-not">{e.altNot}</p>
        <p className="text-xs text-muted-foreground">{e.tasdik}</p>
        <Link href={`/sakin/${e.daireKod}${oz}`} className="inline-flex min-h-11 items-center text-sm text-primary underline">Ana ekrana dön</Link>
      </div>
    </div>
  );
}
