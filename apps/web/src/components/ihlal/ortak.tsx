"use client";
// KI-2: kural ihlali ekranları için ortak parçalar. TASLAK — AVUKAT ONAYI BEKLİYOR (metinler backend sabitinden gelir).
import * as React from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { IhlalOzet } from "@/lib/veri/ihlal";

export type DurumKodu = "KAYIT" | "UYARI" | "IHTAR" | "CEZA" | "ITIRAZ" | "KESINLESTI" | "IPTAL";
export const DURUM_AD: Record<DurumKodu, { ad: string; tone: "neutral" | "primary" | "warning" | "success" | "accent" }> = {
  KAYIT: { ad: "Kayıt", tone: "neutral" },
  UYARI: { ad: "Uyarı", tone: "primary" },
  IHTAR: { ad: "İhtar", tone: "accent" },
  CEZA: { ad: "Ceza", tone: "warning" },
  ITIRAZ: { ad: "İtiraz", tone: "accent" },
  KESINLESTI: { ad: "Kesinleşti", tone: "success" },
  IPTAL: { ad: "İptal", tone: "neutral" },
};

/** Listedeki tek durum rozeti: kayıt → uyarı → ihtar → ceza → itiraz → kesinleşti / iptal. */
export function ihlalDurumKodu(o: Pick<IhlalOzet, "durum" | "uyariSayisi" | "ihtarSayisi" | "ceza">): DurumKodu {
  if (o.durum === "IPTAL") return "IPTAL";
  const c = o.ceza;
  if (c) {
    if (c.durum === "IPTAL") return "IPTAL";
    if (c.durum === "KESINLESTI") return "KESINLESTI";
    if (c.durum === "ITIRAZLI") return "ITIRAZ";
    return "CEZA";
  }
  if (o.ihtarSayisi > 0) return "IHTAR";
  if (o.uyariSayisi > 0) return "UYARI";
  return "KAYIT";
}
export function DurumRozeti({ kod }: { kod: DurumKodu }) {
  const d = DURUM_AD[kod];
  return <Badge tone={d.tone} data-testid="ihlal-durum" data-durum={kod}>{d.ad}</Badge>;
}

export const DAYANAK_AD: Record<string, string> = {
  YP_MADDESI: "Yönetim planı maddesi", KURUL_KARARI: "Kat malikleri kurulu kararı", YONETIM_KARARI: "Yönetim kararı", YOK: "Dayanak yok",
};

export function Haber({ tur, children, testid }: { tur: "ok" | "hata"; children: React.ReactNode; testid?: string }) {
  return (
    <p role={tur === "hata" ? "alert" : "status"} data-testid={testid ?? (tur === "hata" ? "ihlal-hata" : "ihlal-bildirim")}
      className={cn("mb-4 flex items-start gap-2 rounded-lg border px-4 py-3 text-sm", tur === "hata" ? "border-warning/40 bg-warning-soft text-warning-text" : "border-success/30 bg-success-soft text-success-text")}>
      {tur === "hata" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

/** Bilgi metni kutusu: dayanaksızsa sarı uyarı çerçevesi; metin değiştirilemez, kısaltılamaz (R-01). */
export function BilgiMetniKutusu({ metin, dayanakVar, testid = "bilgi-metni" }: { metin: string; dayanakVar: boolean; testid?: string }) {
  return (
    <div data-testid={testid} data-dayanak={dayanakVar ? "var" : "yok"}
      className={cn("rounded-lg border p-3 text-sm leading-relaxed", dayanakVar ? "border-border bg-muted" : "border-amber-400 bg-amber-50 text-amber-950")}>
      {!dayanakVar && <p className="mb-1 flex items-center gap-1.5 font-semibold"><AlertTriangle className="size-4" aria-hidden /> Bu ceza dayanaksız sayılır</p>}
      <p className="whitespace-pre-line break-words">{metin}</p>
    </div>
  );
}

export const taslakNotu = "TASLAK — AVUKAT ONAYI BEKLİYOR";
export function TaslakSeridi() {
  return <p className="mb-4 rounded-lg border border-border bg-muted px-3 py-2 text-xs font-medium text-muted-foreground" data-testid="ihlal-taslak">{taslakNotu}. Bu ekrandaki belge ve metinler hukuki görüş değildir.</p>;
}

export const alanSinifi = "grid gap-1 text-sm font-medium";
export const alanKutu = "h-11 w-full rounded-lg border border-border bg-card px-3 text-sm";
export const alanMetin = "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm";
