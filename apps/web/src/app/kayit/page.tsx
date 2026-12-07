// F1: kayıt ekranı (yalnız ACIK_KAYIT=true; kapalıyken giriş ekranına gider). Başarıda /kurulum (site kurulum sihirbazı).
import Link from "next/link";
import { redirect } from "next/navigation";
import { acikKayit } from "@/lib/yol-kapi";
import { denemeGunu } from "@/lib/ticari-ayar";
import { KayitFormu } from "@/components/giris/kayit-formu";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ücretsiz başla · Doku Yönetim" };

export default async function KayitSayfasi({ searchParams }: { searchParams: Promise<{ plan?: string; donem?: string }> }) {
  if (!acikKayit()) redirect("/giris");
  const { plan, donem } = await searchParams;
  const planGuvenli = plan === "PROFESYONEL" ? plan : undefined;
  const donemGuvenli = donem === "yillik" ? "yillik" : donem === "aylik" ? "aylik" : undefined;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marka/logo-yatay.png" alt="Doku Yönetim" width={1200} height={275} className="h-auto w-56 max-w-full" />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{denemeGunu()} gün ücretsiz başlayın</h1>
        <p className="mt-1 text-sm text-muted-foreground">Kart bilgisi gerekmez. Hesabınızı açın, sitenizi birkaç adımda kurun.{planGuvenli && donemGuvenli ? ` Seçtiğiniz plan: Profesyonel, ${donemGuvenli === "yillik" ? "yıllık" : "aylık"} (deneme sonunda değiştirebilirsiniz).` : ""}</p>
      </div>
      <div className="rounded-xl border border-border bg-card p-5"><KayitFormu plan={planGuvenli} donem={donemGuvenli} /></div>
      <p className="text-center text-sm">Zaten hesabınız var mı? <Link href="/giris?sekme=eposta" className="font-semibold text-primary underline">Giriş yapın</Link></p>
    </main>
  );
}
