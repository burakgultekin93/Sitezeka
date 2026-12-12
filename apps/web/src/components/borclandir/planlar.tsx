"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { CalendarClock, Play, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { BosDurum } from "@/components/bos-durum";
import { ayBicim, paraBicim, tutarMetniniCevir } from "@/lib/format";
import { planCalistir, planKaydet } from "@/lib/veri/borclandirma-actions";
import type { BorcHedef, BorcTuru, BorcYontemi, PlanCalistirSonuc, PlanKaydi, SorumluSecim } from "@/lib/veri/borclandirma";
import { Alan, HedefSecici, SORUMLU_ADI, TUR_ADI, YONTEM_ADI, tutarEtiketi, type DaireKisa } from "./ortak";

const TURLER: BorcTuru[] = ["AIDAT", "YAKIT", "DEMIRBAS", "EK_BUTCE", "DIGER"];
const YONTEMLER: BorcYontemi[] = ["SABIT", "ARSA_PAYI", "M2", "M2_BIRIM", "KISI_BASI", "ESIT", "AIDAT_GRUBU"];
const HEDEF_ADI: Record<BorcHedef, string> = { TUMU: "Tüm site", BLOK: "Seçili bloklar", DAIRELER: "Seçili daireler" };

export function Planlar({ planlar, daireler }: { planlar: PlanKaydi[]; daireler: DaireKisa[] }) {
  const router = useRouter();
  const [yeni, setYeni] = React.useState(false);
  const [f, setF] = React.useState({ ad: "", tur: "AIDAT" as BorcTuru, yontem: "SABIT" as BorcYontemi, tutar: "", gun: "1", vadeGunu: "15", hedef: "TUMU" as BorcHedef, blokIds: [] as string[], dairelerIds: [] as string[], sorumlu: "MALIK" as SorumluSecim, kararNo: "" });
  const [hata, setHata] = React.useState<string | null>(null);
  const [sonuclar, setSonuclar] = React.useState<PlanCalistirSonuc[] | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const g = (p: Partial<typeof f>) => { setF((x) => { const y = { ...x, ...p }; if (p.tur && p.tur !== "AIDAT" && y.yontem === "AIDAT_GRUBU") y.yontem = "SABIT"; return y; }); setHata(null); };
  const tk = tutarEtiketi(f.yontem);
  const m2Eksik = daireler.filter((d) => d.m2 !== undefined && !(d.m2 > 0)).map((d) => d.id);

  function kaydet() {
    let tutarKurus = 0;
    if (f.yontem !== "AIDAT_GRUBU") {
      const t = tutarMetniniCevir(f.tutar);
      if (t === null || t <= 0) { setHata("Tutarı 1.500,00 gibi yazın."); return; }
      tutarKurus = t;
    }
    basla(async () => {
      const s = await planKaydet({
        ad: f.ad, tur: f.tur, yontem: f.yontem, tutarKurus, gun: Number(f.gun), vadeGunu: Number(f.vadeGunu), hedef: f.hedef,
        ...(f.hedef === "BLOK" ? { blokIds: f.blokIds } : {}), ...(f.hedef === "DAIRELER" ? { dairelerIds: f.dairelerIds } : {}),
        sorumlu: f.sorumlu, ...(f.kararNo.trim() ? { kararNo: f.kararNo } : {}),
      });
      if (!s.ok) { setHata(s.hata); return; }
      setYeni(false); setF({ ...f, ad: "", tutar: "" });
      sonraYenile(router);
    });
  }
  function calistir() {
    basla(async () => {
      const s = await planCalistir();
      if (!s.ok) { setHata(s.hata); return; }
      setSonuclar(s.sonuclar);
      sonraYenile(router);
    });
  }

  return (
    <div className="grid gap-4" data-testid="planlar">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted-foreground">Plan, her ay belirlediğiniz günde bir <strong>taslak</strong> hazırlar. Siz onaylamadan kimseye borç yazılmaz.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={calistir} disabled={bekliyor || planlar.length === 0} data-testid="plan-calistir"><Play className="size-4" aria-hidden /> Şimdi çalıştır</Button>
          <Button onClick={() => setYeni((y) => !y)} data-testid="plan-yeni"><Plus className="size-4" aria-hidden /> Yeni plan</Button>
        </div>
      </div>
      {sonuclar && (
        <div role="status" data-testid="plan-sonuc" className="rounded-lg border border-border bg-muted p-4 text-sm">
          {sonuclar.length === 0 ? "Çalışacak aktif plan yok." : (
            <ul className="grid gap-1">{sonuclar.map((s) => <li key={s.planId}><strong>{s.planAd}:</strong> {s.sonuc === "TASLAK_URETILDI" ? "Taslak hazırlandı. “Bekleyen taslaklar” sekmesinden onaylayabilirsiniz." : `Atlandı${s.neden ? ` (${s.neden})` : ""}.`}</li>)}</ul>
          )}
        </div>
      )}
      {yeni && (
        <Card>
          <CardHeader><CardTitle>Yeni otomatik plan</CardTitle><CardDescription>Her ay aynı borçlandırmayı yeniden yazmak zorunda kalmazsınız.</CardDescription></CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Alan etiket="Plan adı" htmlFor="p-ad"><Input id="p-ad" value={f.ad} onChange={(e) => g({ ad: e.target.value })} placeholder="Örn. Aylık aidat" /></Alan>
              <Alan etiket="Tür" htmlFor="p-tur"><Select id="p-tur" value={f.tur} onChange={(e) => g({ tur: e.target.value as BorcTuru })}>{TURLER.map((t) => <option key={t} value={t}>{TUR_ADI[t]}</option>)}</Select></Alan>
              <Alan etiket="Nasıl dağıtılsın?" htmlFor="p-yontem"><Select id="p-yontem" value={f.yontem} onChange={(e) => g({ yontem: e.target.value as BorcYontemi })}>{YONTEMLER.filter((y) => y !== "AIDAT_GRUBU" || f.tur === "AIDAT").map((y) => <option key={y} value={y}>{YONTEM_ADI[y]}</option>)}</Select></Alan>
              {tk && <Alan etiket={tk.etiket} htmlFor="p-tutar" ipucu={tk.ipucu}><Input id="p-tutar" inputMode="decimal" value={f.tutar} onChange={(e) => g({ tutar: e.target.value })} placeholder={f.yontem === "M2_BIRIM" ? "Örn. 27,50" : "Örn. 1.500,00"} /></Alan>}
              <Alan etiket="Her ayın kaçında taslak hazırlansın?" htmlFor="p-gun" ipucu="1 ile 28 arası bir gün."><Input id="p-gun" type="number" min={1} max={28} value={f.gun} onChange={(e) => g({ gun: e.target.value })} /></Alan>
              <Alan etiket="Son ödeme günü (vade)" htmlFor="p-vade" ipucu="Ayın kaçına kadar ödensin? (1-28)"><Input id="p-vade" type="number" min={1} max={28} value={f.vadeGunu} onChange={(e) => g({ vadeGunu: e.target.value })} /></Alan>
              <Alan etiket="Borç kimin hesabına yazılsın?" htmlFor="p-sorumlu"><Select id="p-sorumlu" value={f.sorumlu} onChange={(e) => g({ sorumlu: e.target.value as SorumluSecim })}>{(Object.keys(SORUMLU_ADI) as SorumluSecim[]).map((s) => <option key={s} value={s}>{SORUMLU_ADI[s]}</option>)}</Select></Alan>
              <Alan etiket="Genel kurul karar no (isteğe bağlı)" htmlFor="p-karar" ipucu={f.tur === "AIDAT" && !f.kararNo.trim() ? "Aidat tutarı genel kurul kararına dayanmalı; yazmanız önerilir." : undefined}><Input id="p-karar" value={f.kararNo} onChange={(e) => g({ kararNo: e.target.value })} /></Alan>
            </div>
            {f.yontem === "M2_BIRIM" && m2Eksik.length > 0 && (
              <p role="status" data-testid="plan-m2-eksik" className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">
                m²'si girilmemiş {m2Eksik.length} bölüm var: {m2Eksik.slice(0, 10).join(", ")}{m2Eksik.length > 10 ? "…" : ""}. Bu planın taslağı, m² girilene kadar hazırlanmaz; bu bölümler borçlandırılmaz. Önce Daireler ekranında m² girin.
              </p>
            )}
            <HedefSecici daireler={daireler} hedef={f.hedef} blokIds={f.blokIds} dairelerIds={f.dairelerIds} onChange={g} />
            {hata && <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft p-3 text-sm font-medium text-danger">{hata}</p>}
            <div className="flex gap-2"><Button onClick={kaydet} disabled={bekliyor} data-testid="plan-kaydet">Planı kaydet</Button><Button variant="ghost" onClick={() => setYeni(false)}>Vazgeç</Button></div>
          </CardContent>
        </Card>
      )}
      {!yeni && hata && <p role="alert" className="rounded-lg border border-danger/40 bg-danger-soft p-3 text-sm font-medium text-danger">{hata}</p>}
      {planlar.length === 0 ? (
        <BosDurum ikon={CalendarClock} baslik="Henüz otomatik plan yok" aciklama="Aylık aidat gibi tekrar eden borçlandırmalar için plan kurun; her ay onayınıza hazır bir taslak gelsin." />
      ) : (
        <ul className="grid gap-3" aria-label="Otomatik planlar">
          {planlar.map((p) => (
            <li key={p.id} data-testid="plan" data-ad={p.ad} className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card">
              <p className="flex flex-wrap items-center gap-2 font-semibold">{p.ad} <Badge tone={p.aktif ? "success" : "neutral"}>{p.aktif ? "Aktif" : "Durduruldu"}</Badge></p>
              <p className="mt-1 text-sm text-muted-foreground">
                Her ayın {p.gun}. günü taslak · vade {p.vadeGunu}. gün · {TUR_ADI[p.tur]} · {YONTEM_ADI[p.yontem]}{p.yontem === "M2_BIRIM" ? ` · ${paraBicim(p.tutarKurus)} / m²` : p.yontem !== "AIDAT_GRUBU" ? ` · ${paraBicim(p.tutarKurus)}${p.yontem === "SABIT" ? "" : " toplam"}` : ""} · {HEDEF_ADI[p.hedef]}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{p.sonCalisanDonem ? `Son hazırlanan dönem: ${ayBicim(p.sonCalisanDonem)}` : "Henüz çalışmadı."}{p.kararNo ? ` · karar ${p.kararNo}` : ""}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
