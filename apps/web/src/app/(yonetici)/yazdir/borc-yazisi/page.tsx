import { YazdirBorcYazisi } from "@/components/yazdir/yazdir-borc-yazisi";
import { siteGetir } from "@/lib/veri/daireler";
import { borcBildirimOnizle } from "@/lib/veri/kisi-karti-actions";

export const dynamic = "force-dynamic";

/** Borç yazısı yazdırma sayfası: veri önizlemeden (kayıt yazmaz). ?daire=A-3&kisi=<id>&oto=yazdir|pdf */
export default async function Sayfa({ searchParams }: { searchParams: Promise<{ daire?: string; kisi?: string; oto?: string }> }) {
  const sp = await searchParams;
  const site = await siteGetir();
  const r = sp.daire && sp.kisi ? await borcBildirimOnizle(sp.daire, sp.kisi) : null;
  if (!r || !r.ok) {
    return <p role="alert" data-testid="yazdir-hata" className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-text">{r && !r.ok ? r.hata : "Yazı için bağımsız bölüm ve kişi seçilmedi. Daire kartındaki Bildirim sekmesinden açın."}</p>;
  }
  return <YazdirBorcYazisi site={{ ad: site.ad, logo: (site as { logoYol?: string | null }).logoYol ?? null }} yazi={r.onizleme.yazi} oto={sp.oto === "pdf" ? "pdf" : sp.oto === "yazdir" ? "yazdir" : null} />;
}
