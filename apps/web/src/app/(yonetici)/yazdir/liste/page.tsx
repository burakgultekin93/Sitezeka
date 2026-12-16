import { YazdirListe } from "@/components/yazdir/yazdir-liste";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ ekran?: string; ids?: string; durum?: string; bakiye?: string; arama?: string; oto?: string }> }) {
  const sp = await searchParams;
  const site = await siteGetir();
  const ids = sp.ids?.split(",").map((x) => x.trim()).filter(Boolean);
  return <YazdirListe site={{ ad: site.ad, logo: (site as { logoYol?: string | null }).logoYol ?? null }} bugun={BUGUN} oto={sp.oto === "pdf" ? "pdf" : sp.oto === "yazdir" ? "yazdir" : null}
    istek={{ ekran: sp.ekran ?? "daireler", ids: ids?.length ? ids : undefined, durum: sp.durum, bakiye: sp.bakiye, arama: sp.arama }} />;
}
