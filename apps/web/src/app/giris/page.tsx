import Link from "next/link";
import { demoModuAcik } from "@/lib/oturum-imza";
import { YardimDugmesi } from "@/components/yardim/yardim-dugmesi";
import { GirisSekmeleri } from "@/components/giris/giris-sekmeleri";
import { smsAktif } from "@/lib/sms-durum";
import { acikKayit } from "@/lib/yol-kapi";

export const dynamic = "force-dynamic";
export const metadata = { title: process.env.DEMO_MODE === "false" ? "Giriş · Doku Yönetim" : "Giriş · Doku Yönetim" };

// Demo kullanıcılar yalnız DEMO_MODE açıkken listelenir (sahte telefonlar).
const DEMO = [
  { ad: "Yönetici", telefon: "0555 000 00 01", not: "Tüm ekranlar" },
  { ad: "Ayşe Muhasebe (kullanıcı)", telefon: "0555 000 00 91", not: "Kayıt girer, düzeltme talep eder" },
  { ad: "Denetçi", telefon: "0555 000 00 02", not: "Yalnız görüntüler" },
  { ad: "Kurul üyesi", telefon: "0555 000 00 03", not: "Rapor ve genel kurul" },
  { ad: "Sakin (B-7)", telefon: "0555 000 00 07", not: "Kendi dairesi" },
];

export default async function GirisSayfasi({ searchParams }: { searchParams: Promise<{ git?: string; sekme?: string; yol?: string }> }) {
  const { git, sekme, yol } = await searchParams;
  const sms = smsAktif();
  // SMS yokken (pilot) varsayılan sekme "Şifre ile giriş"; demo girişi (hızlı kullanıcı seçimi) telefon sekmesinde kalır.
  const sifreSekmesi = sekme === "eposta" || yol === "sifre" || (!sms && !demoModuAcik());
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marka/logo-yatay.png" alt="Doku Yönetim" width={1200} height={275} className="h-auto w-56 max-w-full" />
      <div>
        <div className="flex items-center gap-2"><h1 className="text-2xl font-semibold tracking-tight">Giriş yapın</h1><YardimDugmesi yol="/giris" /></div>
        <p className="mt-1 text-sm text-muted-foreground">
          {demoModuAcik()
            ? "Telefonunuza gelen tek kullanımlık kodla giriş yapın. Şifre gerekmez."
            : "Site yöneticinizin verdiği e-posta ya da telefon ve şifrenizle girin. İlk girişte kendi şifrenizi belirlersiniz."}
        </p>
      </div>
      <GirisSekmeleri git={git} demoKullanicilar={demoModuAcik() ? DEMO : []} baslangic={sifreSekmesi ? "eposta" : "telefon"} smsAktif={sms} />
      {acikKayit() && <p className="text-center text-sm" data-testid="kayit-baglanti">Hesabınız yok mu? <Link href="/kayit" className="font-semibold text-primary underline">30 gün ücretsiz başlayın</Link></p>}
      <p className="text-center text-sm text-muted-foreground">
        Giriş yaparak kişisel verilerinizin işlenmesine ilişkin metni okuduğunuzu bildirirsiniz:{" "}
        <Link href="/giris/kvkk/aydinlatma" data-testid="giris-aydinlatma" className="inline-flex min-h-11 items-center font-medium text-primary underline">Kişisel verilerin işlenmesi hakkında aydınlatma metni</Link>
      </p>
      {demoModuAcik() && <p className="text-center text-xs text-muted-foreground">DEMO · sahte veri. Gerçek SMS gönderilmez.</p>}
    </main>
  );
}
