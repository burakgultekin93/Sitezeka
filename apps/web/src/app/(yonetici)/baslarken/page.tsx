import { Building2 } from "lucide-react";
import { BosDurum } from "@/components/bos-durum";
import { BaslarkenListesi } from "@/components/kurulum/baslarken-listesi";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { demoModuAcik } from "@/lib/oturum-imza";
import { baslarkenGetir } from "@/lib/veri/baslarken";
import { siteSecimiGetir } from "@/lib/veri/site-secim";

export const dynamic = "force-dynamic";

export default async function BaslarkenSayfasi() {
  const { aktif } = await siteSecimiGetir();
  if (aktif.demo) {
    return (
      <>
        <SayfaBasligi baslik="Başlarken" />
        <BosDurum ikon={Building2} baslik="Henüz kendi sitenizi kurmadınız" aciklama="Şu an demo siteyi görüyorsunuz. Kendi sitenizi kurunca burada ilk adımlar listelenir." eylem={{ href: "/kurulum", etiket: "Yeni site kur" }} />
      </>
    );
  }
  const d = await baslarkenGetir(aktif.id);
  return (
    <>
      <SayfaBasligi baslik="Başlarken" aciklama={`${d.ad}${d.konum ? ` · ${d.konum}` : ""} için ilk adımlar`} />
      <BaslarkenListesi yuzde={d.yuzde} maddeler={d.maddeler} demo={demoModuAcik()} />
    </>
  );
}
