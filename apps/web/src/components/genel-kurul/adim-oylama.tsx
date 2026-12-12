import { Vote, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { hizliDemoOylama } from "@/lib/veri/genel-kurul-actions";
import type { AdimProps } from "./sihirbaz";
import { DogrulanmadiRozeti, NISAP_ADI, NISAP_TON, sayi } from "./ortak";

const SONUC = {
  KABUL: { ad: "KABUL", ton: "success" },
  RET: { ad: "RET", ton: "warning" },
  NISAP_YOK: { ad: "NİSAP YOK", ton: "neutral" },
} as const;

function Sayac({ etiket, oy, pay, ton }: { etiket: string; oy: number; pay: number; ton: string }) {
  return (
    <div className="rounded-lg bg-muted p-3">
      <p className={`text-xs font-semibold uppercase tracking-wide ${ton}`}>{etiket}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{sayi(oy)} <span className="text-sm font-normal text-muted-foreground">bölüm</span></p>
      <p className="text-sm tabular-nums text-muted-foreground">{sayi(pay)} arsa payı</p>
    </div>
  );
}

export function AdimOylama({ veri, bekliyor, calistir }: AdimProps) {
  const { toplanti: t, nisap } = veri;
  const tabanAdi = veri.kararNisabiTabani === "TOPLAM" ? "TOPLAM (kabul, tüm bölümlerin yarısından fazla olmalı)" : "KATILAN (kabul, hazır bölümlerin yarısından fazla olmalı)";
  const oyVar = t.oylar.length > 0;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <p className="flex flex-wrap items-center gap-2 font-medium">Karar nisabı tabanı: {tabanAdi} <DogrulanmadiRozeti /></p>
          <p className="mt-1 text-muted-foreground">Sonuçlar nisap motorundan gelir; arayüz hesap yapmaz. Hazirunda {sayi(nisap.hazirOy)} bölüm var.</p>
        </div>
        {veri.demoMode && <Button disabled={bekliyor} onClick={() => calistir(() => hizliDemoOylama())} data-testid="hizli-oylama"><Zap /> Demo: hızlı oylama</Button>}
      </div>

      {!oyVar && (
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-12 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><Vote className="size-7" aria-hidden /></span>
          <h2 className="text-lg font-semibold">Henüz oy girilmedi</h2>
          <p className="max-w-md text-sm text-muted-foreground">{veri.demoMode ? 'Hazirun hazırsa "Demo: hızlı oylama" ile her gündem maddesine örnek oylar girilir. Hazirun boşsa önce 32 katılımcı otomatik eklenir.' : "Hazirun tamamlandıktan sonra oylar burada görünür."}</p>
        </div>
      )}

      {oyVar && (
        <div className="grid gap-3 lg:grid-cols-2" data-testid="oylama-listesi">
          {nisap.gundem.map((g) => {
            const gd = t.gundem.find((x) => x.id === g.gundemId);
            const s = SONUC[g.sonuc];
            if (gd && /dilek/i.test(gd.baslik)) {
              return (
                <Card key={g.gundemId} className="border-dashed p-4" data-testid={`madde-${gd.sira}`}>
                  <p className="text-xs font-medium text-muted-foreground">Madde {gd.sira}</p>
                  <h3 className="text-base font-semibold">{gd.baslik}</h3>
                  <p className="mt-1 text-sm text-muted-foreground" data-testid="karar-alinmaz">Bu maddede karar alınmaz; dilekler tutanağa geçirilir.</p>
                </Card>
              );
            }
            const sayiVarPayYok = !!g.sayi?.saglandi && !!g.pay && !g.pay.saglandi;
            return (
              <Card key={g.gundemId} className={`p-4 ${sayiVarPayYok ? "border-warning/50 ring-1 ring-warning/30" : ""}`} data-testid={`madde-${gd?.sira}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Madde {gd?.sira}</p>
                    <h3 className="text-base font-semibold leading-snug">{gd?.baslik}</h3>
                    {gd && <Badge tone={NISAP_TON[gd.nisapTuru]} className="mt-1">{NISAP_ADI[gd.nisapTuru]}</Badge>}
                  </div>
                  <Badge tone={s.ton} className="px-3 py-1 text-sm font-semibold" data-testid="sonuc-rozeti">{s.ad}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Sayac etiket="Kabul" oy={g.kabulOy} pay={g.kabulPay} ton="text-success-text" />
                  <Sayac etiket="Ret" oy={g.retOy} pay={g.retPay} ton="text-warning-text" />
                  <Sayac etiket="Çekimser" oy={g.cekimserOy} pay={g.cekimserPay} ton="text-muted-foreground" />
                </div>
                {sayiVarPayYok && (
                  <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-sm font-semibold text-warning-text" data-testid="sayi-var-pay-yok">
                    Sayı çoğunluğu var ({g.sayi!.deger}/{g.sayi!.taban}), arsa payı çoğunluğu yok ({g.pay!.deger}/{g.pay!.taban}): karar kabul edilmedi.
                  </p>
                )}
                {gd && gd.ibraEdilenDaireKodlari.length > 0 && (
                  <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm" data-testid="ibra-oy-yasagi">
                    {gd.ibraEdilenDaireKodlari.join(", ")}: <span className="font-semibold">Bu maddede oy kullanamaz</span> (ibra edilen; oyu sayılmaz ve nisap paydasından düşülür). Hukuki dayanak DOĞRULANMADI.
                  </p>
                )}
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer select-none py-1 font-medium text-primary">Hesap açıklaması</summary>
                  <p className="mt-1 text-muted-foreground">{g.aciklama}</p>
                  {g.uyarilar.length > 0 && <ul className="mt-2 list-disc pl-5 text-warning-text">{g.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>}
                </details>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
