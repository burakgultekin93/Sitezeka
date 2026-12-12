import { SayfaBasligi } from "@/components/sayfa-basligi";
import { LinkButton } from "@/components/ui/button";
import { AdresEtiketiEkrani } from "@/components/hukuk/adres-etiketi-ekrani";
import { birimEtiketi } from "@/lib/birim";
import { daireleriGetir, siteGetir } from "@/lib/veri/daireler";
import { yetkiMesaji } from "@/lib/oturum";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ daireler?: string | string[] }> }) {
  const sp = await searchParams;
  const b = birimEtiketi(await siteGetir());
  const mesaj = await yetkiMesaji(["YONETICI"]);
  const tum = (await daireleriGetir()).map((d) => ({ kod: d.id, blok: d.blok as string, gecikmis: d.gecikmis }));
  const bilinen = new Set(tum.map((d) => d.kod));
  const ilkSecim = [...new Set([sp.daireler ?? []].flat().flatMap((x) => x.split(",")).map((x) => x.trim().toUpperCase()).filter((x) => bilinen.has(x)))];
  return (
    <>
      <SayfaBasligi baslik="Adres etiketi" aciklama={`Seçtiğiniz ${b.cogulTamlayan} sahiplerine gönderilecek mektuplar için A4 etiket sayfası hazırlayın.`}>
        <LinkButton href="/hukuk" variant="outline" className="print:hidden">← Hukuk işlemleri</LinkButton>
      </SayfaBasligi>
      {mesaj
        ? <p role="alert" data-testid="etiket-yetki" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">{mesaj} Adres etiketi kişisel veri içerdiğinden yalnız yönetici içindir.</p>
        : <AdresEtiketiEkrani daireler={tum} ilkSecim={ilkSecim} />}
    </>
  );
}
