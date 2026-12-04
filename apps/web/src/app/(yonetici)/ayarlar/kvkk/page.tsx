import Link from "next/link";
import { FileText } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { MetinGorunumu } from "@/components/kvkk/metin-gorunumu";
import { KVKK_METINLER, kvkkBul } from "@/lib/kvkk";

export const dynamic = "force-dynamic";
export const metadata = { title: "KVKK · SiteZeka demo" };

export default async function KvkkAyarSayfasi({ searchParams }: { searchParams: Promise<{ metin?: string }> }) {
  const { metin } = await searchParams;
  const secili = kvkkBul(metin ?? "") ?? KVKK_METINLER[0]!;
  return (
    <>
      <SayfaBasligi baslik="KVKK" aciklama="Kişisel verilerin korunmasıyla ilgili metinler. Hepsi taslaktır; avukat onayından sonra sakinlere yayınlanır." />
      <div className="grid gap-5 lg:grid-cols-[20rem_1fr]">
        <nav aria-label="KVKK metinleri" className="space-y-2 print:hidden" data-testid="kvkk-liste">
          {KVKK_METINLER.map((m) => (
            <Link key={m.kod} href={`/ayarlar/kvkk?metin=${m.kod}`} aria-current={m.kod === secili.kod ? "page" : undefined}
              className={`flex min-h-14 items-start gap-2 rounded-lg border p-3 text-sm hover:bg-muted ${m.kod === secili.kod ? "border-primary bg-primary-soft" : "border-border bg-card"}`}>
              <FileText className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span><span className="block text-xs text-muted-foreground">{m.no}</span><span className="font-medium">{m.baslik}</span></span>
            </Link>
          ))}
        </nav>
        <MetinGorunumu m={secili} />
      </div>
    </>
  );
}
