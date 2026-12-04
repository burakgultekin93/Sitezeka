import { SayfaBasligi } from "@/components/sayfa-basligi";
import { IleriTarihliEkrani } from "@/components/ileri-tarihli/ileri-tarihli-ekrani";
import { ileriTarihliMatrisAction } from "@/lib/veri/ileri-tarihli-actions";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ daire?: string }> }) {
  const sp = await searchParams;
  // Tüm blok/kalem seçeneklerini süzgeçsiz sonuçtan çıkarırız; ilk görünüm de bu sonuçtur.
  const r = await ileriTarihliMatrisAction({});
  const bloklar = r.ok ? [...new Set(r.veri.satirlar.map((s) => s.blok))].sort((a, b) => a.localeCompare(b, "tr", { numeric: true })) : [];
  const kalemler = r.ok ? [...new Set(r.veri.satirlar.map((s) => s.kalem))].sort() : [];
  return (
    <>
      <SayfaBasligi baslik="İleri tarihli borç" aciklama="Önümüzdeki aylarda hangi daireden ne tahsil edeceksiniz? Vadesi henüz gelmemiş borçlar, daire daire ve ay ay." />
      <IleriTarihliEkrani ilk={r.ok ? r.veri : null} ilkHata={r.ok ? null : r.hata} bloklar={bloklar} kalemler={kalemler} ilkDaire={sp.daire?.slice(0, 12)} />
    </>
  );
}
