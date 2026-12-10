"use client";
// GK-5: çağrı tebliğ kanıtı (malik başına yöntem + tarih + isteğe bağlı belge adı). Eksik tebliğ UYARIDIR, toplantıyı engellemez.
import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { tebligKaydet } from "@/lib/veri/genel-kurul-gk5-actions";
import { CAGRI_YONTEMI_ETIKET, CAGRI_YONTEMLERI } from "@sitezeka/genel-kurul/src/gk5";
import type { AdimProps } from "./sihirbaz";

export function TebligKarti({ veri, bekliyor, calistir }: AdimProps) {
  const g = veri.gk5;
  const [kisiId, setKisiId] = React.useState("");
  const [yontem, setYontem] = React.useState<string>("ELDEN_IMZALI");
  const [tarih, setTarih] = React.useState(veri.bugun);
  const [ek, setEk] = React.useState("");
  return (
    <Card className={g.teblig.eksik.length ? "border-warning/40" : ""} data-testid="teblig-karti">
      <CardHeader>
        <CardTitle>Çağrı tebliğ kanıtı</CardTitle>
        <CardDescription>{g.teblig.tamam}/{g.teblig.toplam} malik için kayıt var. Her malik için çağrı yöntemi ve tarihi tutulur.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {g.teblig.eksik.length > 0 && (
          <div role="alert" data-testid="teblig-eksik" className="flex gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>Tebliği eksik {g.teblig.eksik.length} malik var (uyarıdır, toplantıyı engellemez): {g.teblig.eksik.map((e) => e.kod).join(", ")}</span>
          </div>
        )}
        <div className="grid gap-2 sm:grid-cols-4">
          <select aria-label="Malik" value={kisiId} onChange={(e) => setKisiId(e.target.value)} className="h-10 rounded-md border border-border bg-card px-2 text-sm" data-testid="teblig-malik">
            <option value="">Malik seçin</option>
            {g.teblig.eksik.map((e) => <option key={e.kisiId} value={e.kisiId}>{e.kod} · {e.ad}</option>)}
          </select>
          <select aria-label="Çağrı yöntemi" value={yontem} onChange={(e) => setYontem(e.target.value)} className="h-10 rounded-md border border-border bg-card px-2 text-sm" data-testid="teblig-yontem">
            {CAGRI_YONTEMLERI.filter((y) => y !== "EPOSTA" || g.planElektronikCagri).map((y) => <option key={y} value={y}>{CAGRI_YONTEMI_ETIKET[y]}</option>)}
          </select>
          <Input type="date" aria-label="Tebliğ tarihi" value={tarih} onChange={(e) => setTarih(e.target.value)} className="h-10" />
          <Input aria-label="Belge (isteğe bağlı)" placeholder="Belge adı (isteğe bağlı)" value={ek} onChange={(e) => setEk(e.target.value)} className="h-10" />
        </div>
        {!g.planElektronikCagri && <p className="text-xs text-muted-foreground">E-posta ile çağrı, yönetim planında elektronik çağrı hükmü varsa Ayarlar &gt; Genel kurul'dan işaretlenince seçilebilir.</p>}
        <div><Button type="button" disabled={bekliyor || !kisiId} data-testid="teblig-kaydet" onClick={() => calistir(() => tebligKaydet({ kisiId, yontem, tarih, ekler: ek.trim() ? [ek.trim()] : [] }), "Tebliğ kaydı alındı.")}>Tebliği kaydet</Button></div>
      </CardContent>
    </Card>
  );
}
