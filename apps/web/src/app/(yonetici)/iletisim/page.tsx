import { SayfaBasligi } from "@/components/sayfa-basligi";
import { IletisimEkrani } from "@/components/iletisim/iletisim-ekrani";
import { iletisimGidenKutusu, iletisimSablonlar } from "@/lib/veri/iletisim-actions";
import { taslaklariListele } from "@/lib/veri/asistan-actions";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ kitle?: string; sablon?: string; metin?: string; sekme?: string; alicilar?: string }> }) {
  const q = await searchParams;
  const [kutu, sablonlar, taslaklar] = await Promise.all([iletisimGidenKutusu(), iletisimSablonlar(), taslaklariListele().catch(() => [])]);
  if (!kutu.ok) throw new Error(kutu.hata);
  if (!sablonlar.ok) throw new Error(sablonlar.hata);
  return (
    <>
      <SayfaBasligi baslik="İletişim" aciklama="Sakinlere SMS ve e-posta hazırlayın. Önce ilk üç alıcının mesajını görürsünüz; siz onaylamadan hiçbir şey gönderilmez." />
      <IletisimEkrani kutu={kutu.kutu} sablonlar={sablonlar.sablonlar} asistanTaslaklari={taslaklar} ilk={{ kitle: q.kitle, sablon: q.sablon, metin: q.metin, sekme: q.sekme, alicilar: q.alicilar }} />
    </>
  );
}
