import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { ErisimYok } from "@/components/talimat/ortak";
import { TalimatDetayEkrani } from "@/components/talimat/talimat-detay";
import { talimatGetir } from "@/lib/veri/talimat-actions";

export const dynamic = "force-dynamic";

export default async function Sayfa({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await talimatGetir(decodeURIComponent(id));
  return (
    <>
      <Link href="/talimat" className="mb-3 inline-flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground print:hidden"><ChevronLeft className="size-4" aria-hidden /> Ödeme talimatları</Link>
      <div className="print:hidden"><SayfaBasligi baslik={r.ok ? `Ödeme talimatı ${r.talimat.kod}` : "Ödeme talimatı"} aciklama={r.ok ? `${r.talimat.turEtiket} · ${r.talimat.satirSayisi} satır` : undefined} /></div>
      {r.ok ? <TalimatDetayEkrani talimat={r.talimat} /> : <ErisimYok mesaj={r.hata} />}
    </>
  );
}
