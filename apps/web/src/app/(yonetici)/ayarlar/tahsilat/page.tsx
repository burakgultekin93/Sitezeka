import Link from "next/link";
import { Gavel, ShieldCheck } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { TahsilatAyarFormu } from "@/components/tahsilat-ayar-formu";
import { ayarGetir, daireleriGetir } from "@/lib/veri/daireler";
import { SayacKullanimAnahtari } from "@/components/sayac/sayac-kullanim-anahtari";
import type { AyarDegerleri } from "./actions";

export const dynamic = "force-dynamic";

export default async function TahsilatAyarSayfasi() {
  const [{ ayar }, daireler] = await Promise.all([ayarGetir(), daireleriGetir()]);
  const baslangic = {
    mahsupSirasi: ayar.mahsupSirasi,
    tazminatSirasi: ayar.tazminatSirasi,
    kalemSirasi: ayar.kalemSirasi,
    gecikmeYontemi: ayar.gecikmeYontemi,
  } as AyarDegerleri;
  return (
    <>
      <SayfaBasligi baslik="Tahsilat ayarları" aciklama="Ödemelerin borçlara nasıl dağıtılacağını ve gecikme bedelinin nasıl hesaplanacağını seçin." />
      <TahsilatAyarFormu
        kayitli={baslangic}
        daireler={daireler.filter((d) => d.borcKurus > 0 || d.odemeler.length > 0).map((d) => ({ id: d.id, sakin: d.sakin, malik: d.malikler.join("; "), kiraci: d.kiraci }))}
        varsayilanDaire={daireler.some((d) => d.id === "B-7") ? "B-7" : daireler[0]!.id}
      />
      <SayacKullanimAnahtari acik={ayar.sayacKullan !== false} />
      <Link href="/ayarlar/genel-kurul" data-testid="ayar-genel-kurul-karti" className="mt-6 flex min-h-16 items-center gap-4 rounded-[var(--radius-card)] border border-border bg-card p-4 hover:bg-muted">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><Gavel className="size-5" aria-hidden /></span>
        <span><span className="block font-semibold">Genel kurul ayarları</span><span className="block text-sm text-muted-foreground">Toplantı sıklığı ve toplantının açılması için gereken katılım →</span></span>
      </Link>
      <Link href="/ayarlar/kvkk" data-testid="ayar-kvkk-karti" className="mt-6 flex min-h-16 items-center gap-4 rounded-[var(--radius-card)] border border-border bg-card p-4 hover:bg-muted">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><ShieldCheck className="size-5" aria-hidden /></span>
        <span><span className="block font-semibold">KVKK metinleri</span><span className="block text-sm text-muted-foreground">Aydınlatma ve açık rıza metinlerini görün →</span></span>
      </Link>
    </>
  );
}
