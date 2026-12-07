// WEB-2/B4: yasal sayfalar. Metin apps/web/content/yasal/*.md; YASAL_YAYIN=true + zorunlu yer tutucular (YASAL_SORUMLU vb.) doluysa yayınlanır, değilse "hazırlanıyor". Herkese açık (yol-kapi.ts /yasal).
import Link from "next/link";
import { notFound } from "next/navigation";
import { YASAL_SAYFALAR, yasalSayfaGetir } from "@/lib/yasal";
import { yasalAyar } from "@/lib/ticari-ayar";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: `${YASAL_SAYFALAR[slug]?.baslik ?? "Yasal"} · Doku Yönetim` };
}

export default async function YasalSayfa({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = yasalSayfaGetir(slug);
  if (s.durum === "yok") notFound();
  const eposta = yasalAyar().eposta;
  return (
    <main className={`mx-auto flex min-h-dvh max-w-3xl flex-col gap-4 px-4 py-10 ${s.durum === "yayinda" ? "" : "justify-center"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marka/logo-yatay.png" alt="Doku Yönetim" width={1200} height={275} className="h-auto w-48 max-w-full" />
      {s.durum === "yayinda" ? (
        <>
          <article data-testid="yasal-metin" className="text-[15px] leading-relaxed" dangerouslySetInnerHTML={{ __html: s.html }} />
          <nav aria-label="Diğer yasal metinler" className="mt-8 flex flex-wrap gap-x-5 gap-y-1 border-t border-border pt-4 text-sm">
            {Object.entries(YASAL_SAYFALAR).filter(([k]) => k !== slug).map(([k, v]) => <Link key={k} href={`/yasal/${k}`} className="inline-flex min-h-9 items-center text-primary underline">{v.baslik}</Link>)}
          </nav>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="yasal-baslik">{s.baslik}</h1>
          <p className="rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text">Bu metin hazırlanıyor. Sorularınız için {eposta}</p>
          <p className="text-muted-foreground">Bize <a className="underline" href={`mailto:${eposta}`}>{eposta}</a> adresinden ulaşabilirsiniz.</p>
        </>
      )}
      <Link href="/" className="font-medium text-primary underline">Ana sayfaya dön</Link>
    </main>
  );
}
