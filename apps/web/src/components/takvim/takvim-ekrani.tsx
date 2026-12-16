"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertCircle, CalendarCheck, CheckCircle2, Lightbulb, Plus, RotateCcw } from "lucide-react";
import type { OlayDurumu } from "@sitezeka/takvim";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { takvimDemoSifirla } from "@/app/(yonetici)/takvim/actions";
import { ayBicim, tarihBicim } from "@/lib/format";
import type { TakvimVeri } from "@/lib/veri/takvim-tipler";
import { AyGorunumu } from "./ay-gorunumu";
import { DurumRozet, KATEGORI_ADI } from "./durum";
import { YapildiFormu } from "./yapildi-formu";
import { YukumlulukListesi } from "./yukumluluk-listesi";

function EksikKart({ o, bugun, acik, onAc, onKapat, onBitti }: {
  o: OlayDurumu; bugun: string; acik: boolean; onAc: () => void; onKapat: () => void; onBitti: (m: string) => void;
}) {
  return (
    <Card className="p-4 sm:p-5" data-testid="eksik-kart">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">{o.ad}</h3>
            <Badge tone="neutral">{KATEGORI_ADI[o.kategori]}</Badge>
          </div>
          <p className="mt-1 text-sm font-semibold text-[#b91c1c]">{o.gecikmeGun} gün gecikti <span className="font-normal text-muted-foreground">· son gün {tarihBicim(o.vade)}</span></p>
        </div>
        <DurumRozet durum="GECIKTI" />
      </div>
      {o.oneri && (
        <p className="mt-3 flex gap-2 text-sm text-foreground">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>{o.oneri}</span>
        </p>
      )}
      {acik ? (
        <YapildiFormu yukumlulukId={o.yukumlulukId} donem={o.donem} bugun={bugun} onBitti={onBitti} onIptal={onKapat} />
      ) : (
        <div className="mt-4">
          <Button variant="outline" onClick={onAc} aria-label={`Yapıldı olarak işaretle: ${o.ad}`}><CheckCircle2 /> Yapıldı olarak işaretle</Button>
        </div>
      )}
    </Card>
  );
}

export function TakvimEkrani({ veri }: { veri: TakvimVeri }) {
  const router = useRouter();
  const [sekme, setSekme] = React.useState("takvim");
  const [acikId, setAcikId] = React.useState<string | null>(null);
  const [bildirim, setBildirim] = React.useState<{ ok: boolean; mesaj: string } | null>(null);
  const [bekliyor, basla] = React.useTransition();

  function sifirla() {
    basla(async () => {
      try {
        const s = await takvimDemoSifirla();
        setBildirim({ ok: s.tamam, mesaj: s.mesaj });
        setAcikId(null);
        sonraYenile(router);
      } catch {
        setBildirim({ ok: false, mesaj: "Sıfırlanamadı. Tekrar deneyin." });
      }
    });
  }

  const kat = Object.entries(veri.ozet.kategoriBazli) as [keyof typeof KATEGORI_ADI, number][];
  const yok = veri.yukumlulukler.length === 0;
  const bos = veri.ozet.eksik === 0 && veri.eksikler.length === 0;
  const kart = (o: OlayDurumu) => {
    const id = o.yukumlulukId + o.donem;
    return (
      <EksikKart key={id} o={o} bugun={veri.bugun} acik={acikId === id}
        onAc={() => setAcikId(id)} onKapat={() => setAcikId(null)}
        onBitti={(m) => { setAcikId(null); setBildirim({ ok: true, mesaj: m }); sonraYenile(router); }} />
    );
  };

  return (
    <div>
      <Tabs label="Takvim bölümleri" value={sekme} onChange={setSekme} className="mb-5"
        items={[{ value: "takvim", label: "Eksikler ve takvim" }, { value: "yukumluluk", label: "Yükümlülükler" }]} />

      {bildirim && (
        <div role={bildirim.ok ? "status" : "alert"} className={`mb-4 flex items-center gap-2 rounded-lg border p-4 text-sm font-medium ${bildirim.ok ? "border-success/30 bg-success-soft text-success-text" : "border-warning/40 bg-warning-soft text-warning-text"}`}>
          {bildirim.ok ? <CheckCircle2 className="size-5 shrink-0" aria-hidden /> : <AlertCircle className="size-5 shrink-0" aria-hidden />}
          {bildirim.mesaj}
        </div>
      )}

      {sekme === "takvim" ? (
        <div className="grid gap-8">
          <section aria-label="Bu ay eksikler">
            <Card className={`p-5 sm:p-6 ${bos ? "border-success/30 bg-success-soft" : ""}`}>
              <p className="text-sm font-medium text-muted-foreground" data-testid="eksik-ay">{ayBicim(veri.bugun)}</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl" data-testid="eksik-ozet">
                {bos ? "Bu ay eksik yok" : `${veri.ozet.eksik} eksik iş`}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {bos ? (yok ? "Takip edilen bir iş henüz yok." : "Harika, bu ay unutulan bir iş yok.") : "Vadesi geçmiş ve yapıldı olarak işaretlenmemiş işler."}
              </p>
              {kat.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2" aria-label="Kategoriye göre eksikler">
                  {kat.map(([k, n]) => <li key={k}><Badge tone="warning" className="px-3 py-1 text-sm">{KATEGORI_ADI[k]} {n}</Badge></li>)}
                </ul>
              )}
            </Card>

            {bos ? (
              <div className="mt-4 flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-12 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-success-soft text-success-text"><CalendarCheck className="size-7" aria-hidden /></span>
                <h2 className="text-lg font-semibold">{yok ? "Henüz takip edilen iş yok" : "Eksik iş yok"}</h2>
                <p className="max-w-md text-sm text-muted-foreground">
                  {yok ? "Asansör bakımı, fatura, maaş gibi tekrar eden işleri ekleyin. Yükümlülükleriniz eklendikçe eksikler burada görünür."
                    : "Tüm bakım, fatura ve kontroller yapıldı olarak görünüyor."}
                </p>
                {yok && <Button className="mt-2" onClick={() => setSekme("yukumluluk")} data-testid="yukumluluk-ekle-yonlendir"><Plus /> Yükümlülük ekle</Button>}
              </div>
            ) : (
              <div className="mt-4 grid gap-3" data-testid="eksik-listesi">
                {veri.eksikler.map(kart)}
              </div>
            )}
            {veri.gecmisEksikler.length > 0 && (
              <div className="mt-6" data-testid="gecmis-eksikler">
                <h2 className="mb-1 text-base font-semibold">Önceki aylardan kalanlar ({veri.gecmisEksikler.length})</h2>
                <p className="mb-3 text-sm text-muted-foreground">Geçen aylarda yapılmamış ve hâlâ işaretlenmemiş işler.</p>
                <div className="grid gap-3">{veri.gecmisEksikler.map(kart)}</div>
              </div>
            )}
          </section>

          <AyGorunumu olaylar={veri.olaylar} baslangicAy={veri.bugun.slice(0, 7)} ilkAy={veri.ilkAy} sonAy={veri.sonAy} bugun={veri.bugun} />
        </div>
      ) : (
        <YukumlulukListesi yukumlulukler={veri.yukumlulukler} sablonlar={veri.sablonlar} />
      )}

      {veri.demoMode && (
        <div className="mt-6">
          <Button variant="ghost" size="sm" disabled={bekliyor} onClick={sifirla}><RotateCcw /> Demo verisini sıfırla</Button>
        </div>
      )}
    </div>
  );
}
