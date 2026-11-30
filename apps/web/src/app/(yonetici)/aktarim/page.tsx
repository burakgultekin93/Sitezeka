import { SayfaBasligi } from "@/components/sayfa-basligi";
import { AktarimSihirbazi } from "@/components/aktarim/aktarim-sihirbazi";
import { ElleGiris } from "@/components/aktarim/elle-giris";
import { AktarimGecmisi } from "@/components/aktarim/gecmis";
import type { AlanListesi } from "@/components/aktarim/ortak";
import { aktarimGecmisi } from "@/lib/veri/aktarim";
import { siteSecimiGetir } from "@/lib/veri/site-secim";
import { ALANLAR, HEDEF_TURLER } from "../../../../../../packages/aktarim/src/alanlar";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const { aktif } = await siteSecimiGetir();
  const liste = aktif.id ? await aktarimGecmisi(aktif.id) : [];
  const alanlar = Object.fromEntries(HEDEF_TURLER.map((t) => [t, ALANLAR[t].map((a) => ({ alan: a.alan, ad: a.ad, zorunlu: a.zorunlu }))])) as AlanListesi;
  return (
    <>
      <SayfaBasligi baslik="Veri aktarımı" aciklama={`Excel dosyanızdan daire, devir bakiyesi ve banka hareketlerini alın. Hedef site: ${aktif.ad}. Önce kontrol edersiniz, sonra onaylarsınız; her aktarım geri alınabilir.`} />
      <ElleGiris key={`elle-${aktif.id}`} hedefDemo={aktif.demo} />
      <AktarimSihirbazi key={aktif.id} alanlar={alanlar} hedefAd={aktif.ad} hedefDemo={aktif.demo} />
      <AktarimGecmisi liste={liste} />
    </>
  );
}
