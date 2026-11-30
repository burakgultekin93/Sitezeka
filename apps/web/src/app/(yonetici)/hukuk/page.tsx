import { SayfaBasligi } from "@/components/sayfa-basligi";
import { HukukEkrani } from "@/components/hukuk/hukuk-ekrani";
import { hukukDosyalariGetir, ihtarAdaylariGetir } from "@/lib/veri/hukuk-actions";
import { BUGUN } from "@/lib/veri/daireler";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ sekme?: string }> }) {
  const q = await searchParams;
  const [adaylar, dosyalar] = await Promise.all([ihtarAdaylariGetir({ minAy: 0 }), hukukDosyalariGetir()]);
  if (!adaylar.ok) throw new Error(adaylar.hata);
  if (!dosyalar.ok) throw new Error(dosyalar.hata);
  return (
    <>
      <SayfaBasligi baslik="Hukuk işlemleri" aciklama="Geciken borçlar için ihtarname hazırlayın, dosyaları izleyin, antetli yazı üretin. Hiçbir belge sizin onayınız olmadan dışarı çıkmaz." />
      <p role="note" data-testid="taslak-uyari" className="mb-5 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm font-semibold text-warning-text">TASLAK — AVUKAT ONAYI BEKLİYOR</p>
      <HukukEkrani adaylar={adaylar.adaylar} dosyalar={dosyalar.dosyalar} bugun={BUGUN} ilkSekme={q.sekme} />
    </>
  );
}
