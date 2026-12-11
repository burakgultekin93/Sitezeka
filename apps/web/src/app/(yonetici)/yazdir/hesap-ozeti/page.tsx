import { YazdirHesapOzeti } from "@/components/yazdir/yazdir-hesap-ozeti";
import { BUGUN, siteGetir } from "@/lib/veri/daireler";

export const dynamic = "force-dynamic";

export default async function Sayfa({ searchParams }: { searchParams: Promise<{ tur?: string; ids?: string; bas?: string; bit?: string; oto?: string }> }) {
  const sp = await searchParams;
  const site = await siteGetir();
  const ids = sp.ids === "TUMU" ? "TUMU" as const : (sp.ids ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return <YazdirHesapOzeti site={{ ad: site.ad, logo: (site as { logoYol?: string | null }).logoYol ?? null }} bugun={BUGUN} oto={sp.oto === "pdf" ? "pdf" : sp.oto === "yazdir" ? "yazdir" : null}
    istek={{ tur: sp.tur === "cari" ? "cari" : "daire", ids, bas: sp.bas ?? `${BUGUN.slice(0, 4)}-01-01`, bit: sp.bit ?? BUGUN }} />;
}
