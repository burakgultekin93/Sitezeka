import { YardimDugmesi } from "@/components/yardim/yardim-dugmesi";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ArrowLeft, FileX2, Lightbulb } from "lucide-react";
import { MuhasebeHatasi } from "@sitezeka/muhasebe";
import { BosDurum } from "@/components/bos-durum";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DonemSecici } from "@/components/rapor/donem-secici";
import { KanitRozeti } from "@/components/rapor/kanit-rozeti";
import { RaporTablo } from "@/components/rapor/rapor-tablo";
import { UstSerit } from "@/components/rapor/ust-serit";
import { SekmeSerit } from "@/components/rapor/sekme-serit";
import { DonemDisiBandi } from "@/components/rapor/donem-disi-bandi";
import { GelirGiderSonuc } from "@/components/rapor/gelir-gider-sonuc";
import { raporBilgisi } from "@/components/rapor/rapor-katalog";
import { damgaBicim } from "@/lib/zaman-bicim";
import { tarihBicim } from "@/lib/format";
import { donemHesapla } from "@/lib/rapor-donem";
import { BUGUN } from "@/lib/veri/daireler";
import { raporGetir, raporTuruMu } from "@/lib/veri/rapor";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
const ACIKLAMALI = new Set(["gelir-gider", "gider"]);
const BELGELI = new Set(["denetim", "faaliyet"]);

export default async function RaporSayfasi({ params, searchParams }: { params: Promise<{ tur: string }>; searchParams: Promise<{ donem?: string; baslangic?: string; bitis?: string }> }) {
  const { tur } = await params;
  if (!raporTuruMu(tur)) notFound();
  const sp = await searchParams;
  const varsayilan = tur === "denetim" || tur === "faaliyet" ? "bu-yil" : sp.donem;
  const d = donemHesapla(sp.donem ?? varsayilan, BUGUN, sp.baslangic, sp.bitis);
  const ad = raporBilgisi(tur)!.ad;
  let rapor = null, hata = "";
  try { rapor = await raporGetir(tur, { baslangic: d.baslangic, bitis: d.bitis }); }
  catch (e) { hata = e instanceof MuhasebeHatasi ? e.message : "Rapor hazırlanamadı. Dönemi değiştirip tekrar deneyin."; if (!(e instanceof MuhasebeHatasi)) console.error("[rapor]", e); }

  const tekTarih = tur === "bilanco";
  const donemMetni = tekTarih ? `${tarihBicim(d.bitis)} tarihi itibarıyla` : `${tarihBicim(d.baslangic)} – ${tarihBicim(d.bitis)}`;
  const q = `baslangic=${d.baslangic}&bitis=${d.bitis}`;
  const yatay = (rapor?.sutunlar.length ?? 0) > 6;
  const belgeli = BELGELI.has(tur);
  const sekmeSorgu = `?donem=${d.kod}${d.kod === "ozel" ? `&baslangic=${d.baslangic}&bitis=${d.bitis}` : ""}`;
  const eksik = (rapor?.ek?.eksikAlanlar as string[] | undefined) ?? [];

  return (
    <div className={cn(yatay && "rapor-yatay")} data-testid="rapor-sayfasi" data-tur={tur}>
      <Link href="/raporlar" prefetch={false} className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary hover:underline print:hidden"><ArrowLeft className="size-4" aria-hidden /> Tüm raporlar</Link>

      {/* Yazdırma başlığı: ekranda gizli */}
      <header className="mb-4 hidden border-b border-foreground/40 pb-3 print:block" data-testid="yazdir-baslik">
        <p className="text-sm">{rapor?.siteAdi ?? "Site"}</p>
        <h1 className="text-xl font-bold">{ad}</h1>
        <p className="text-sm">Dönem: {donemMetni} · Hazırlanma tarihi: {tarihBicim(rapor?.uretimTarihi ?? BUGUN)}</p>
        {rapor?.esasEtiketi && <p className="text-sm">{rapor.esasEtiketi}{damgaBicim(rapor.veriZamani) ? ` · Veri: ${damgaBicim(rapor.veriZamani)}` : ""}</p>}
      </header>

      <div className="mb-4 print:hidden">
        <div className="flex items-center gap-2"><h1 className="text-2xl font-semibold tracking-tight">{ad}</h1><YardimDugmesi /></div>
        <p className="mt-1 text-sm text-muted-foreground">{donemMetni}</p>
      </div>

      <SekmeSerit tur={tur} sorgu={sekmeSorgu} />

      <UstSerit esas={rapor?.esas} esasEtiketi={rapor?.esasEtiketi} veriMetni={damgaBicim(rapor?.veriZamani)}
        excelHref={rapor && !belgeli ? `/api/rapor/${tur}?${q}&bicim=xlsx` : undefined} wordHref={rapor && belgeli ? `/api/rapor/${tur}?${q}&bicim=docx` : undefined}>
        <DonemSecici tur={tur} aktif={d.kod} baslangic={d.baslangic} bitis={d.bitis} tekTarih={tekTarih} />
      </UstSerit>

      {hata && (
        <div role="alert" data-testid="rapor-hata" className="flex items-start gap-3 rounded-[var(--radius-card)] border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">
          <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden /> <p>{hata}</p>
        </div>
      )}

      {rapor && (
        <div className="grid gap-4">
          {rapor.donemDisiSonKayit && !tekTarih && <DonemDisiBandi sonKayit={rapor.donemDisiSonKayit} tur={tur} />}
          <KanitRozeti kanit={rapor.kanit} />
          {tur === "gelir-gider" && <GelirGiderSonuc ozet={rapor.ozet} />}

          {belgeli && (
            <div role="note" data-testid="taslak-uyari" className="rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text">
              <p>Bu belge resmî değildir. Word dosyasındaki rakamlar defterden dolar; boş kalan alanları siz tamamlarsınız.</p>
              {eksik.length > 0 && <p className="mt-1" data-testid="eksik-alanlar">Sizin dolduracağınız alanlar: {eksik.join(", ")}.</p>}
            </div>
          )}

          {ACIKLAMALI.has(tur) && rapor.aciklama && rapor.aciklama.length > 0 && (
            <Card className="border-primary/20 bg-primary-soft/40 p-4 print:break-inside-avoid" data-testid="one-cikanlar">
              <div className="flex flex-wrap items-center gap-2">
                <Lightbulb className="size-4 text-primary" aria-hidden />
                <h2 className="text-sm font-semibold">Bu dönem öne çıkanlar</h2>
                <Badge tone="neutral">otomatik açıklama</Badge>
              </div>
              {rapor.aciklama.map((p, i) => <p key={i} className="mt-2 text-sm leading-relaxed">{p}</p>)}
              <p className="mt-2 text-xs text-muted-foreground">Bu metin defter rakamlarından kurallarla yazılır; yapay zekâ yorumu değildir.</p>
            </Card>
          )}

          {rapor.satirlar.length === 0 ? (
            <BosDurum ikon={FileX2} baslik="Bu dönemde kayıt yok" aciklama="Seçtiğiniz dönemde bu rapora girecek hareket bulunmuyor. Dönemi genişletmeyi deneyin." eylem={{ href: `/raporlar/${tur}?donem=bu-yil`, etiket: "Bu yılı göster" }} />
          ) : (
            <RaporTablo rapor={rapor} />
          )}

          {rapor.dipnotlar.length > 0 && (
            <section aria-label="Dipnotlar" className="text-sm text-muted-foreground" data-testid="dipnotlar">
              <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide">Dipnotlar</h2>
              <ol className="grid list-decimal gap-1 pl-5">{rapor.dipnotlar.map((n, i) => <li key={i}>{n}</li>)}</ol>
            </section>
          )}
          <p className="hidden text-xs print:block">Bilgilendirme amaçlıdır; noter onaylı resmî defter yerine geçmez.</p>
        </div>
      )}
    </div>
  );
}
