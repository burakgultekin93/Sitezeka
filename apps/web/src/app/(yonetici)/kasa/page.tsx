import { SayfaBasligi } from "@/components/sayfa-basligi";
import { KasaEkrani } from "@/components/kasa/kasa-ekrani";
import { BUGUN } from "@/lib/veri/daireler";
import { hariciGelirListesi, kasaHesaplari } from "@/lib/veri/kasa";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const [kasalar, gelirler] = await Promise.all([kasaHesaplari(), hariciGelirListesi()]);
  return (
    <>
      <SayfaBasligi baslik="Kasa ve banka" aciklama="Sitenin parası nerede, ne kadar? Hesaplar arası aktarım (virman) ve aidat dışı gelirleri buradan girin." />
      <KasaEkrani bugun={BUGUN} kasalar={kasalar.hesaplar} genelToplamKurus={kasalar.genelToplamKurus} gelirler={gelirler} />
    </>
  );
}
