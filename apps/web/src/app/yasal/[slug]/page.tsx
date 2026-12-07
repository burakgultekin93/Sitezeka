// WEB-2: yasal sayfa YER TUTUCULARI. Metinler hukuk ajanından/avukat onayıyla gelecek; şimdilik "hazırlanıyor". Herkese açık (yol-kapi.ts /yasal).
import Link from "next/link";
import { notFound } from "next/navigation";

const SAYFALAR: Record<string, string> = {
  "kullanim-kosullari": "Kullanım koşulları",
  kvkk: "KVKK aydınlatma metni",
  cerez: "Çerez politikası",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `${SAYFALAR[slug] ?? "Yasal"} · Doku Yönetim` };
}

export default async function YasalSayfa({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const baslik = SAYFALAR[slug];
  if (!baslik) notFound();
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-4 px-4 py-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marka/logo-yatay.png" alt="Doku Yönetim" width={1200} height={275} className="h-auto w-48 max-w-full" />
      <h1 className="text-2xl font-semibold tracking-tight" data-testid="yasal-baslik">{baslik}</h1>
      <p className="rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text">Bu metin hazırlanıyor. Sorularınız için info@dokuyonetim.com</p>
      <p className="text-muted-foreground">Bize <a className="underline" href="mailto:info@dokuyonetim.com">info@dokuyonetim.com</a> adresinden ulaşabilirsiniz.</p>
      <Link href="/" className="font-medium text-primary underline">Ana sayfaya dön</Link>
    </main>
  );
}
