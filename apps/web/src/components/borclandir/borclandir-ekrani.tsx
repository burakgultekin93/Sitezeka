"use client";
import * as React from "react";
import { Tabs } from "@/components/ui/tabs";
import type { IslemOzet, PlanKaydi } from "@/lib/veri/borclandirma";
import { YeniBorclandirma, type KurulumOnDolum } from "./yeni-borclandirma";
import { Taslaklar } from "./taslaklar";
import { Planlar } from "./planlar";
import { Gecmis } from "./gecmis";
import type { DaireKisa } from "./ortak";
import { OtomatikTaslakAnahtari, OtomatikTaslakKarti } from "./otomatik-taslak";

type Sekme = "yeni" | "taslak" | "plan" | "gecmis";

export function BorclandirEkrani({ islemler, planlar, daireler, otomatikAcik, otomatikTaslak, gecenAyVar, kurulumPlani = null }: { islemler: IslemOzet[]; planlar: PlanKaydi[]; daireler: DaireKisa[]; otomatikAcik: boolean; otomatikTaslak: { islemId: string; ad: string; donem: string } | null; gecenAyVar: boolean; kurulumPlani?: KurulumOnDolum | null }) {
  const [sekme, setSekme] = React.useState<Sekme>("yeni");
  const bekleyen = islemler.filter((i) => i.durum === "TASLAK" || i.durum === "ZAMANLANDI").length;
  return (
    <div className="grid gap-5">
      {otomatikTaslak && <OtomatikTaslakKarti taslak={otomatikTaslak} onKontrol={() => setSekme("taslak")} />}
      <div className="max-w-full overflow-x-auto">
        <Tabs label="Borçlandırma bölümleri" value={sekme} onChange={(v) => setSekme(v as Sekme)}
          items={[{ value: "yeni", label: "Yeni borçlandırma" }, { value: "taslak", label: `Bekleyen taslaklar${bekleyen ? ` (${bekleyen})` : ""}` }, { value: "plan", label: "Otomatik planlar" }, { value: "gecmis", label: "İşlem geçmişi" }]} />
      </div>
      <div role="tabpanel" aria-labelledby={`tab-${sekme}`}>
        {sekme === "yeni" && (
          <div className="grid gap-4">
            <OtomatikTaslakAnahtari acik={otomatikAcik} />
            <YeniBorclandirma daireler={daireler} gecenAyVar={gecenAyVar} kurulumPlani={kurulumPlani} />
          </div>
        )}
        {sekme === "taslak" && <Taslaklar islemler={islemler} />}
        {sekme === "plan" && <Planlar planlar={planlar} daireler={daireler} />}
        {sekme === "gecmis" && <Gecmis islemler={islemler} />}
      </div>
    </div>
  );
}
