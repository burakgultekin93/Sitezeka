import Link from "next/link";
import { Clock, FileText, FileSignature, Archive, HelpCircle, Mail, ShieldCheck, UserCheck, type LucideIcon } from "lucide-react";
import { SayfaBasligi } from "@/components/sayfa-basligi";
import { BasvurularPaneli } from "@/components/kvkk/basvurular-paneli";
import { siteGetir } from "@/lib/veri/daireler";
import { basvuruListele, rizaIstatistigi } from "@/lib/veri/kvkk";
import { MetinGorunumu } from "@/components/kvkk/metin-gorunumu";
import { KVKK_METINLER, kvkkBul, kvkkOku, okumaSuresiDk } from "@/lib/kvkk";

const IKON: Record<string, LucideIcon> = { aydinlatma: ShieldCheck, "yonetici-aydinlatma": UserCheck, riza: FileSignature, basvuru: HelpCircle, "basvuru-yanit": Mail, "saklama-imha": Archive, "veri-isleme": FileText };

export const dynamic = "force-dynamic";
export const metadata = { title: "KVKK · Doku Yönetim demo" };

export default async function KvkkAyarSayfasi({ searchParams }: { searchParams: Promise<{ metin?: string }> }) {
  const { metin } = await searchParams;
  const secili = kvkkBul(metin ?? "") ?? KVKK_METINLER[0]!;
  const siteId = (await siteGetir()).id;
  const [basvurular, istatistik] = [await basvuruListele(siteId), await rizaIstatistigi(siteId)];
  return (
    <>
      <SayfaBasligi baslik="KVKK" aciklama="Kişisel verilerin korunmasıyla ilgili metinler. Hepsi taslaktır; avukat onayından sonra sakinlere yayınlanır." />
      <div className="grid gap-5 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <nav aria-label="KVKK metinleri" className="space-y-2 print:hidden" data-testid="kvkk-liste">
          {KVKK_METINLER.map((m) => (
            <Link key={m.kod} href={`/ayarlar/kvkk?metin=${m.kod}`} aria-current={m.kod === secili.kod ? "page" : undefined}
              className={`flex min-h-14 items-start gap-2 rounded-lg border p-3 text-sm hover:bg-muted ${m.kod === secili.kod ? "border-primary bg-primary-soft" : "border-border bg-card"}`}>
              {(() => { const I = IKON[m.kod] ?? FileText; return <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><I className="size-4" aria-hidden /></span>; })()}
              <span className="min-w-0"><span className="block text-xs text-muted-foreground">{m.no}</span><span className="font-medium">{m.baslik}</span>
                <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3" aria-hidden />~{okumaSuresiDk(kvkkOku(m))} dk okuma</span></span>
            </Link>
          ))}
        </nav>
        <MetinGorunumu m={secili} />
      </div>
      <BasvurularPaneli basvurular={basvurular} istatistik={istatistik} />
    </>
  );
}
