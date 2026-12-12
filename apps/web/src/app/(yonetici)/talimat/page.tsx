import { SayfaBasligi } from "@/components/sayfa-basligi";
import { LinkButton } from "@/components/ui/button";
import { ErisimYok } from "@/components/talimat/ortak";
import { TalimatListesi, YeniTalimatDugmesi } from "@/components/talimat/talimat-listesi";
import { talimatListele } from "@/lib/veri/talimat-actions";

export const dynamic = "force-dynamic";

export default async function Sayfa() {
  const r = await talimatListele();
  return (
    <>
      <SayfaBasligi baslik="Ödeme talimatı" aciklama="Ödenecek fatura ve maaşları tek listede toplayın, yazdırın ya da Excel'e alın; ödemeyi bankada kendiniz yaparsınız.">
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/banka" variant="outline" data-testid="banka-excel-baglanti">Banka hareketini Excel'den al</LinkButton>
          <YeniTalimatDugmesi />
        </div>
      </SayfaBasligi>
      {r.ok ? <TalimatListesi talimatlar={r.talimatlar} taslakToplamKurus={r.taslakToplamKurus} /> : <ErisimYok mesaj={`${r.hata} Ödeme talimatı yalnız yönetici içindir.`} />}
    </>
  );
}
