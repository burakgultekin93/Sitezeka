import { demoModuAcik } from "@/lib/oturum-imza";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BasvuruFormu } from "@/components/kvkk/basvuru-formu";
import { MetinGorunumu } from "@/components/kvkk/metin-gorunumu";
import { YardimDugmesi } from "@/components/yardim/yardim-dugmesi";
import { KVKK_HERKESE_ACIK, kvkkBul } from "@/lib/kvkk";

export const dynamic = "force-dynamic";
export const metadata = { title: "Aydınlatma metni · Doku Yönetim demo" };

// Giriş yapmadan da okunabilen KVKK metinleri (aydınlatma, başvuru, rıza metinleri).
export default async function KvkkOkuma({ params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params;
  const m = kvkkBul(kod);
  if (!m || !KVKK_HERKESE_ACIK.includes(kod)) notFound();
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-8">
      <div className="flex items-center justify-between gap-2 print:hidden">
        <Link href="/giris" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden /> Geri dön</Link>
        <YardimDugmesi yol="/giris/kvkk" />
      </div>
      <MetinGorunumu m={m} />
      {kod === "basvuru" && <BasvuruFormu />}
      <p className="text-xs text-muted-foreground">{demoModuAcik() ? "DEMO · sahte veri. " : ""}Köşeli parantezli alanlar site ayarlarından dolacaktır.</p>
    </main>
  );
}
