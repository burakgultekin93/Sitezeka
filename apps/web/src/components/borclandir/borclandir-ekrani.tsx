"use client";
import * as React from "react";
import { Tabs } from "@/components/ui/tabs";
import type { IslemOzet, PlanKaydi } from "@/lib/veri/borclandirma";
import { YeniBorclandirma } from "./yeni-borclandirma";
import { Taslaklar } from "./taslaklar";
import { Planlar } from "./planlar";
import { Gecmis } from "./gecmis";
import type { DaireKisa } from "./ortak";

type Sekme = "yeni" | "taslak" | "plan" | "gecmis";

export function BorclandirEkrani({ islemler, planlar, daireler }: { islemler: IslemOzet[]; planlar: PlanKaydi[]; daireler: DaireKisa[] }) {
  const [sekme, setSekme] = React.useState<Sekme>("yeni");
  const bekleyen = islemler.filter((i) => i.durum === "TASLAK" || i.durum === "ZAMANLANDI").length;
  return (
    <div className="grid gap-5">
      <div className="max-w-full overflow-x-auto">
        <Tabs label="Borçlandırma bölümleri" value={sekme} onChange={(v) => setSekme(v as Sekme)}
          items={[{ value: "yeni", label: "Yeni borçlandırma" }, { value: "taslak", label: `Bekleyen taslaklar${bekleyen ? ` (${bekleyen})` : ""}` }, { value: "plan", label: "Otomatik planlar" }, { value: "gecmis", label: "İşlem geçmişi" }]} />
      </div>
      <div role="tabpanel" aria-labelledby={`tab-${sekme}`}>
        {sekme === "yeni" && <YeniBorclandirma daireler={daireler} />}
        {sekme === "taslak" && <Taslaklar islemler={islemler} />}
        {sekme === "plan" && <Planlar planlar={planlar} daireler={daireler} />}
        {sekme === "gecmis" && <Gecmis islemler={islemler} />}
      </div>
    </div>
  );
}
