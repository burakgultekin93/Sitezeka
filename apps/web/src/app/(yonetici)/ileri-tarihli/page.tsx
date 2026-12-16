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
  // ?daire=B-7 ile gelindiyse ilk görünüm de o daireye süzülmüş olur (süzgeç kutusu aynı değerle açılır).
  const daire = /^[A-Za-zÇĞİÖŞÜçğıöşü]+-\d{1,4}$/.test(sp.daire ?? "") ? sp.daire!.toUpperCase() : "";
  const ilkSonuc = daire ? await ileriTarihliMatrisAction({ daire }) : r;
  return (
    <>
      <SayfaBasligi baslik="İleri tarihli borç" aciklama="Önümüzdeki aylarda hangi daireden ne tahsil edeceksiniz? Vadesi henüz gelmemiş borçlar, daire daire ve ay ay." />
      <IleriTarihliEkrani ilk={ilkSonuc.ok ? ilkSonuc.veri : null} ilkHata={ilkSonuc.ok ? null : ilkSonuc.hata} bloklar={bloklar} kalemler={kalemler} ilkDaire={daire || undefined} />
    </>
  );
}
