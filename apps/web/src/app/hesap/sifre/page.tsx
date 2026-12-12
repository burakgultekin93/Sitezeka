import { redirect } from "next/navigation";
import { SifreFormu } from "@/components/giris/sifre-formu";
import { oturumGetir } from "@/lib/oturum";

export const dynamic = "force-dynamic";
export const metadata = { title: "Şifremi değiştir · Doku Yönetim" };

// SG-1: yönetici ekranlarının dışında (kendi yerleşimi); geçici şifreyle girenler buraya yönlendirilir.
export default async function SifrePage() {
  const o = await oturumGetir();
  if (!o) redirect("/giris?git=/hesap/sifre");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Şifremi değiştir</h1>
        <p className="mt-1 text-sm text-muted-foreground" data-testid="sifre-aciklama">
          {o.sifreDegistirmeli ? "Hesabınıza geçici bir şifre verildi. Devam etmeden önce kendi şifrenizi belirleyin." : "Mevcut şifrenizi ve yeni şifrenizi yazın."}
        </p>
      </div>
      <div className="rounded-xl border border-border bg-card p-5"><SifreFormu zorunlu={o.sifreDegistirmeli} /></div>
    </main>
  );
}
