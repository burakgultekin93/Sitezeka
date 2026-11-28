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
      <p className="mt-1 text-2xl font-semibold tabular-nums sm:text-3xl">{sayi(oy)} <span className="text-sm font-normal text-muted-foreground">bölüm</span></p>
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
        <Button disabled={bekliyor} onClick={() => calistir(() => hizliDemoOylama(85))} data-testid="hizli-oylama"><Zap /> Demo: hızlı oylama</Button>
      </div>

      {!oyVar && (
        <div className="flex flex-col items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border bg-card px-6 py-12 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><Vote className="size-7" aria-hidden /></span>
          <h2 className="text-lg font-semibold">Henüz oy girilmedi</h2>
          <p className="max-w-md text-sm text-muted-foreground">Hazirun hazırsa "Demo: hızlı oylama" ile her gündem maddesine örnek oylar girilir. Hazirun boşsa önce 32 katılımcı otomatik eklenir.</p>
        </div>
      )}

      {oyVar && (
        <div className="grid gap-4" data-testid="oylama-listesi">
          {nisap.gundem.map((g) => {
            const gd = t.gundem.find((x) => x.id === g.gundemId);
            const s = SONUC[g.sonuc];
            return (
              <Card key={g.gundemId} className="p-4 sm:p-5" data-testid={`madde-${gd?.sira}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Madde {gd?.sira}</p>
                    <h3 className="text-base font-semibold">{gd?.baslik}</h3>
                    {gd && <Badge tone={NISAP_TON[gd.nisapTuru]} className="mt-1">{NISAP_ADI[gd.nisapTuru]}</Badge>}
                  </div>
                  <Badge tone={s.ton} className="px-3 py-1 text-sm font-semibold" data-testid="sonuc-rozeti">{s.ad}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                  <Sayac etiket="Kabul" oy={g.kabulOy} pay={g.kabulPay} ton="text-success-text" />
                  <Sayac etiket="Ret" oy={g.retOy} pay={g.retPay} ton="text-warning-text" />
                  <Sayac etiket="Çekimser" oy={g.cekimserOy} pay={g.cekimserPay} ton="text-muted-foreground" />
                </div>
                <p className="mt-3 text-sm">{g.aciklama}</p>
                {g.uyarilar.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm text-warning-text">{g.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
