import Link from "next/link";
import { notFound } from "next/navigation";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { Markdown } from "@/components/hukuk/markdown";
import { DanismaKutusu, DurumRozeti, SeviyeEtiketi, TaslakSeridi } from "@/components/hukuk/bilgi-ortak";
import { bilgiMaddesiOku } from "@/lib/veri/bilgi-bankasi-actions";
import { tarihBicim } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Sayfa({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await bilgiMaddesiOku(slug);
  if (!r.ok) {
    if (r.hata === "Madde bulunamadı.") notFound();
    return <p role="alert" data-testid="bilgi-hata" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">{r.hata}</p>;
  }
  const m = r.madde;
  // Gövdedeki ilk "TASLAK" satırı ve ilk başlık sayfa başlığında zaten var; metinden çıkarılır.
  const govde = m.metin.replace(/^\s*TASLAK[^\n]*\n/, "").replace(/^\s*#\s[^\n]*\n/, "");
  return (
    <>
      <SayfaBasligi baslik={m.baslik} aciklama={`${m.kategori}${m.guncelleme ? ` · Son güncelleme ${tarihBicim(m.guncelleme)}` : ""}`}>
        <LinkButton href="/hukuk/bilgi-bankasi" variant="outline">← Bilgi bankası</LinkButton>
      </SayfaBasligi>
      <TaslakSeridi />
      <div className="mb-4 flex flex-wrap items-center gap-2"><DurumRozeti durum={m.durum} /><SeviyeEtiketi seviye={m.danismaSeviyesi} />
        {m.durum === "DOGRULANMADI" && <span className="text-sm text-muted-foreground">Kaynak atıfları henüz avukat tarafından doğrulanmadı.</span>}
      </div>
      <Card className="max-w-3xl p-5 sm:p-7" data-testid="madde" data-slug={m.slug}>
        <Markdown metin={govde} />
        <DanismaKutusu seviye={m.danismaSeviyesi} esik={m.avukataDanisinEsigi} />
        {m.etiketler.length > 0 && (
          <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">Etiketler:
            {m.etiketler.map((e) => <Link key={e} href={`/hukuk/bilgi-bankasi?etiket=${encodeURIComponent(e)}`}><Badge tone="neutral">{e}</Badge></Link>)}
          </p>
        )}
      </Card>
    </>
  );
}
