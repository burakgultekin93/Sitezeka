import { HukukTaslakSeridi } from "@/components/ortak/taslak-seridi";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { HukukEkrani } from "@/components/hukuk/hukuk-ekrani";
import { hukukDosyalariGetir, ihtarAdaylariGetir } from "@/lib/veri/hukuk-actions";
import { birimEtiketi } from "@/lib/birim";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";
import Link from "next/link";
import { ArrowRight, BookOpen, Gavel, Tag } from "lucide-react";
import { Card } from "@/components/ui/card";

const kartlar = (cogulYonelme: string) => [
  { href: "/hukuk/bilgi-bankasi", ikon: BookOpen, baslik: "Bilgi bankası", metin: "Aidat, genel kurul, icra ve kişisel veri konularında sade özetler; ne zaman avukata gidileceği yazılı.", id: "bilgi" },
  { href: "/hukuk/icra-dosyalari", ikon: Gavel, baslik: "İcra dosyaları", metin: "Avukata verilen dosyalar, avukat bazlı toplamlar ve kalan borç.", id: "icra" },
  { href: "/hukuk/adres-etiketi", ikon: Tag, baslik: "Adres etiketi", metin: `Seçtiğiniz ${cogulYonelme} mektup için A4 etiket sayfası hazırlayın.`, id: "etiket" },
];

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ sekme?: string }> }) {
  const q = await searchParams;
  const KARTLAR = kartlar(birimEtiketi(await siteGetir()).cogulYonelme);
  const [adaylar, dosyalar] = await Promise.all([ihtarAdaylariGetir({ minAy: 0 }), hukukDosyalariGetir()]);
  if (!adaylar.ok) throw new Error(adaylar.hata);
  if (!dosyalar.ok) throw new Error(dosyalar.hata);
  return (
    <>
      <SayfaBasligi baslik="Hukuk işlemleri" aciklama="Geciken borçlar için ihtarname hazırlayın, dosyaları izleyin, antetli yazı üretin. Hiçbir belge sizin onayınız olmadan dışarı çıkmaz." />
      <HukukTaslakSeridi />
      <section aria-label="Hukuk araçları" className="mb-6 grid gap-3 md:grid-cols-3" data-testid="hukuk-kartlar">
        {KARTLAR.map(({ href, ikon: Ikon, baslik, metin, id }) => (
          <Card key={href} className="p-4">
            <Link href={href} data-testid={`hukuk-kart-${id}`} className="group flex h-full flex-col gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4">
              <span className="grid size-11 place-items-center rounded-lg bg-primary-soft text-primary"><Ikon className="size-5" aria-hidden /></span>
              <span className="text-base font-semibold">{baslik}</span>
              <span className="flex-1 text-sm text-muted-foreground">{metin}</span>
              <span className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-primary group-hover:underline">Aç <ArrowRight className="size-4" aria-hidden /></span>
            </Link>
          </Card>
        ))}
      </section>
      <HukukEkrani adaylar={adaylar.adaylar} dosyalar={dosyalar.dosyalar} bugun={BUGUN} ilkSekme={q.sekme} />
    </>
  );
}
