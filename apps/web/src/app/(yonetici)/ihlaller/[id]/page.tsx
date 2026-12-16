import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { IhlalDetayEkrani } from "@/components/ihlal/ihlal-detay";
import { Haber, TaslakSeridi } from "@/components/ihlal/ortak";
import { ihlalAyariGetir, ihlalDetay } from "@/lib/veri/ihlal-actions";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";

export const dynamic = "force-dynamic";
export const metadata = { title: "İhlal kaydı" };

export default async function Sayfa({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ fotoHata?: string }> }) {
  const { id } = await params;
  const q = await searchParams;
  const [ayar, d, site] = await Promise.all([ihlalAyariGetir(), ihlalDetay(id), siteGetir()]);
  if (ayar.ok && !ayar.ayar.ihlalModulu) redirect("/ihlaller");
  if (!d.ok) {
    if (/bulunamadı/i.test(d.hata)) notFound();
    return <><SayfaBasligi baslik="İhlal kaydı" /><Haber tur="hata">{d.hata}</Haber></>;
  }
  if (!ayar.ok) return <Haber tur="hata">{ayar.hata}</Haber>;
  return (
    <>
      <Link href="/ihlaller" className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline"><ArrowLeft className="size-4" aria-hidden /> Tüm ihlaller</Link>
      <SayfaBasligi baslik={d.ihlal.tutanakNo ? `İhlal ${d.ihlal.tutanakNo}` : "İhlal kaydı"} aciklama={`${d.ihlal.turAd} · ${d.ihlal.daireKod}`} />
      <TaslakSeridi />
      <IhlalDetayEkrani ihlal={d.ihlal} ayar={ayar.ayar} siteAdi={site.ad} bugun={BUGUN} fotoHata={q.fotoHata} />
    </>
  );
}
