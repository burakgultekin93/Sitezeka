import { AlertCircle, Hammer } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { Badge } from "@/components/ui/badge";
import { PlanEkrani } from "@/components/yonetim-plani/plan-ekrani";
import { izinMesaji } from "@/lib/yetki";
import { planDurumu } from "@/lib/veri/yonetim-plani";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yönetim planı · Doku Yönetim" };

export default async function YonetimPlaniSayfasi() {
  const [durum, yazmaNedeni] = await Promise.all([
    planDurumu().then((d) => ({ d }), (e: unknown) => ({ hata: e instanceof Error ? e.message : "Bilinmeyen hata" })),
    izinMesaji("ayar.degistir"),
  ]);
  return (
    <>
      <SayfaBasligi baslik="Yönetim planı" aciklama="Planınızda yazanları işaretleyin; ayarlarınızla uyuşmayanları size gösterelim.">
        <Badge tone="accent" className="px-3 py-1" data-testid="gelistirme-rozeti"><Hammer className="size-3.5" aria-hidden />Geliştirme aşamasında</Badge>
      </SayfaBasligi>
      <p className="-mt-3 mb-6 max-w-3xl text-sm text-muted-foreground">Bu özellik yeni; öneriler taslaktır ve avukat onayı beklemektedir. Sistem hiçbir ayarı kendiliğinden değiştirmez.</p>
      {"d" in durum ? <PlanEkrani ilk={durum.d} yazmaNedeni={yazmaNedeni} /> : (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{durum.hata}</p>
      )}
    </>
  );
}
