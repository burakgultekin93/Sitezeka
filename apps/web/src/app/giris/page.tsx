import Link from "next/link";
import { Home } from "lucide-react";
import { demoModuAcik } from "@/lib/oturum-imza";
import { YardimDugmesi } from "@/components/yardim/yardim-dugmesi";
import { GirisFormu } from "@/components/giris/giris-formu";

export const dynamic = "force-dynamic";
export const metadata = { title: process.env.DEMO_MODE === "false" ? "Giriş · SiteZeka" : "Giriş · SiteZeka demo" };

// Demo kullanıcılar yalnız DEMO_MODE açıkken listelenir (sahte telefonlar).
const DEMO = [
  { ad: "Yönetici", telefon: "0555 000 00 01", not: "Tüm ekranlar" },
  { ad: "Ayşe Muhasebe (kullanıcı)", telefon: "0555 000 00 91", not: "Kayıt girer, düzeltme talep eder" },
  { ad: "Denetçi", telefon: "0555 000 00 02", not: "Yalnız görüntüler" },
  { ad: "Kurul üyesi", telefon: "0555 000 00 03", not: "Rapor ve genel kurul" },
  { ad: "Sakin (B-7)", telefon: "0555 000 00 07", not: "Kendi dairesi" },
];

export default async function GirisSayfasi({ searchParams }: { searchParams: Promise<{ git?: string }> }) {
  const { git } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
        <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground"><Home className="size-5" aria-hidden /></span>
        SiteZeka
      </div>
      <div>
        <div className="flex items-center gap-2"><h1 className="text-2xl font-semibold tracking-tight">Giriş yapın</h1><YardimDugmesi yol="/giris" /></div>
        <p className="mt-1 text-sm text-muted-foreground">
          {demoModuAcik()
            ? "Telefonunuza gelen tek kullanımlık kodla giriş yapın. Şifre gerekmez."
            : "Telefon numaranızı yazın. Giriş kodunu site yöneticinizden alın (kod size ayrıca iletilir, SMS gönderilmez). Şifre gerekmez."}
        </p>
      </div>
      <GirisFormu git={git} demoKullanicilar={demoModuAcik() ? DEMO : []} />
      <p className="text-center text-sm text-muted-foreground">
        Giriş yaparak kişisel verilerinizin işlenmesine ilişkin metni okuduğunuzu bildirirsiniz:{" "}
        <Link href="/giris/kvkk/aydinlatma" data-testid="giris-aydinlatma" className="font-medium text-primary underline">Kişisel verilerin işlenmesi hakkında aydınlatma metni</Link>
      </p>
      {demoModuAcik() && <p className="text-center text-xs text-muted-foreground">DEMO · sahte veri. Gerçek SMS gönderilmez.</p>}
    </main>
  );
}
