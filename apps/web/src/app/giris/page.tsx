import { demoModuAcik } from "@/lib/oturum-imza";
import { GirisFormu } from "@/components/giris/giris-formu";

export const dynamic = "force-dynamic";
export const metadata = { title: "Giriş · SiteZeka demo" };

// Demo kullanıcılar yalnız DEMO_MODE açıkken listelenir (sahte telefonlar).
const DEMO = [
  { ad: "Yönetici", telefon: "0555 000 00 01" },
  { ad: "Denetçi", telefon: "0555 000 00 02" },
  { ad: "Kurul üyesi", telefon: "0555 000 00 03" },
  { ad: "Sakin (B-7)", telefon: "0555 000 00 07" },
];

export default async function GirisSayfasi({ searchParams }: { searchParams: Promise<{ git?: string }> }) {
  const { git } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">SiteZeka’ya giriş</h1>
        <p className="mt-1 text-muted-foreground">Telefonunuza gelen tek kullanımlık kodla giriş yapın.</p>
      </div>
      <GirisFormu git={git} demoKullanicilar={demoModuAcik() ? DEMO : []} />
    </main>
  );
}
