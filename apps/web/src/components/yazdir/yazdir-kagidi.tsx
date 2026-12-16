"use client";
import * as React from "react";
import { ArrowLeft, Info, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { tarihBicim } from "@/lib/format";

export interface SiteBasligi { ad: string; logo?: string | null }

/**
 * Yazdırma / "PDF olarak kaydet" kâğıdı (ayrı PDF paketi yok): A4, başlıkta site adı (logo varsa logo), tarih, her sayfada sayfa numarası.
 * oto="yazdir": veri gelince tarayıcı yazdırma penceresi kendiliğinden açılır. oto="pdf": aynısı + üstte "PDF olarak kaydet" ipucu.
 */
export function YazdirKagidi({ site, baslik, altBaslik, tarih, oto, hazir, yatay, children }: {
  site: SiteBasligi; baslik: string; altBaslik?: string; tarih: string; oto: "yazdir" | "pdf" | null; hazir: boolean; yatay?: boolean; children: React.ReactNode;
}) {
  const bir = React.useRef(false);
  const [logoHata, setLogoHata] = React.useState(false);
  React.useEffect(() => {
    if (!hazir || !oto || bir.current) return;
    bir.current = true;
    const t = setTimeout(() => window.print(), 600);
    return () => clearTimeout(t);
  }, [hazir, oto]);
  return (
    <div data-testid="yazdir-sayfa" data-hazir={hazir}>
      <style>{`@page { size: A4 ${yatay ? "landscape" : "portrait"}; margin: 14mm 12mm 16mm; @bottom-right { content: "Sayfa " counter(page) " / " counter(pages); font-size: 9px; color: #52525b; } @bottom-left { content: "${site.ad.replace(/["\\\n]/g, " ")} · ${tarihBicim(tarih)}"; font-size: 9px; color: #52525b; } }`}</style>
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden" data-testid="yazdir-arac">
        <Button variant="outline" size="sm" onClick={() => history.length > 1 ? history.back() : window.close()}><ArrowLeft aria-hidden /> Geri</Button>
        <Button size="sm" onClick={() => window.print()} data-testid="yazdir-dugme"><Printer aria-hidden /> {oto === "pdf" ? "Yazdırma penceresini aç" : "Yazdır"}</Button>
      </div>
      {oto === "pdf" && (
        <p role="note" data-testid="pdf-ipucu" className="mb-4 flex items-start gap-2 rounded-lg border border-primary/30 bg-primary-soft px-3 py-2.5 text-sm print:hidden"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /><span><strong>PDF olarak kaydet:</strong> yazdırma penceresinde hedef (yazıcı) olarak “PDF olarak kaydet” seçin.</span></p>
      )}
      <article className="rounded-[var(--radius-card)] border border-border bg-white p-6 text-black print:rounded-none print:border-0 print:p-0">
        <header className="mb-4 flex items-start justify-between gap-4 border-b border-zinc-300 pb-3">
          <div className="flex items-center gap-3">
            {site.logo && !logoHata ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={site.logo} alt="" onError={() => setLogoHata(true)} className="h-12 w-auto max-w-32 object-contain" /> : null}
            <div><p className="text-base font-semibold" data-testid="yazdir-site">{site.ad}</p><h1 className="text-lg font-semibold tracking-tight" data-testid="yazdir-baslik">{baslik}</h1>{altBaslik && <p className="text-xs text-zinc-600">{altBaslik}</p>}</div>
          </div>
          <p className="shrink-0 text-right text-xs text-zinc-600">Tarih<br /><strong className="text-sm text-black tabular-nums" data-testid="yazdir-tarih">{tarihBicim(tarih)}</strong></p>
        </header>
        {children}
      </article>
    </div>
  );
}
