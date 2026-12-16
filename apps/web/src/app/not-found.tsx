import Link from "next/link";
import { Compass } from "lucide-react";

export const metadata = { title: "Sayfa bulunamadı · Doku Yönetim" };

export default function BulunamadiSayfasi() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-4 py-10 text-center" data-testid="bulunamadi">
      <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><Compass className="size-7" aria-hidden /></span>
      <div>
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Aradığınız sayfa bulunamadı</h1>
        <p className="mt-2 text-sm text-muted-foreground">Adres yanlış yazılmış ya da sayfa taşınmış olabilir. Ana sayfaya dönüp oradan devam edebilirsiniz.</p>
      </div>
      <Link href="/" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90">Ana sayfaya dön</Link>
    </main>
  );
}
