"use client";
import * as React from "react";
import { Tabs } from "@/components/ui/tabs";
import type { GidenKutusu as Kutu, SablonKaydi } from "@/lib/veri/iletisim";
import type { TaslakKayit } from "@/lib/veri/asistan-actions";
import { YeniMesaj } from "./yeni-mesaj";
import { GidenKutusu } from "./giden-kutusu";
import { Sablonlar } from "./sablonlar";
import { AsistanKuyrugu } from "./asistan-kuyrugu";

export function IletisimEkrani({ kutu, sablonlar, asistanTaslaklari, ilk }: {
  kutu: Kutu; sablonlar: SablonKaydi[]; asistanTaslaklari: TaslakKayit[]; ilk: { kitle?: string; sablon?: string; metin?: string; sekme?: string; alicilar?: string };
}) {
  const [sekme, setSekme] = React.useState(ilk.sekme && ["yeni", "giden", "sablonlar", "asistan"].includes(ilk.sekme) ? ilk.sekme : "yeni");
  const bekleyen = kutu.gonderimler.filter((g) => g.durum === "TASLAK");
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" data-testid="demo-bandi" className="rounded-lg bg-warning-soft px-3 py-2 text-sm font-medium text-warning-text">Mesajlar şimdilik gönderilmez, simüle edilir</p>
        <p className="rounded-lg border border-border bg-card px-3 py-2 text-sm" data-testid="sms-kredisi">SMS kredisi: <strong className="tabular-nums">{kutu.krediKalan}</strong></p>
      </div>
      <Tabs label="İletişim bölümleri" value={sekme} onChange={setSekme} className="self-start max-w-full overflow-x-auto"
        items={[{ value: "yeni", label: "Yeni mesaj" }, { value: "giden", label: "Giden kutusu" }, { value: "sablonlar", label: "Şablonlar" }, { value: "asistan", label: `Asistan kuyruğu${bekleyen.length + asistanTaslaklari.length ? ` (${bekleyen.length + asistanTaslaklari.length})` : ""}` }]} />
      <div role="tabpanel" aria-labelledby={`tab-${sekme}`}>
        {sekme === "yeni" && <YeniMesaj sablonlar={sablonlar} ilk={ilk} krediKalan={kutu.krediKalan} gidenKutusunaGit={() => setSekme("giden")} />}
        {sekme === "giden" && <GidenKutusu gonderimler={kutu.gonderimler} />}
        {sekme === "sablonlar" && <Sablonlar sablonlar={sablonlar} />}
        {sekme === "asistan" && <AsistanKuyrugu taslaklar={asistanTaslaklari} bekleyenler={bekleyen} />}
      </div>
    </div>
  );
}
