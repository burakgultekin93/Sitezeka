"use client";
import * as React from "react";
import { aramaEslesir } from "@/lib/arama-normal";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertCircle, CheckCircle2, Download, UserPlus, UserRoundCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { katilimiKaldir } from "@/app/(yonetici)/genel-kurul/actions";
import { hizliDemoKatilim, katilimKaydet } from "@/lib/veri/genel-kurul-actions";
import type { KatilimSatiri, MalikSatiri } from "@/lib/veri/genel-kurul";
import type { AdimProps, Haber } from "./sihirbaz";
import { DogrulanmadiRozeti, sayi } from "./ortak";

type Durum = "YOK" | "KATILDI" | "VEKIL";

function VekilFormu({ m, onKaydet, onIptal, bekliyor }: { m: MalikSatiri; onKaydet: (ad: string, belge: string) => void; onIptal: () => void; bekliyor: boolean }) {
  const [ad, setAd] = React.useState("");
  const [belge, setBelge] = React.useState("");
  const id = `vekil-${m.kod}`;
  return (
    <form className="mt-3 grid gap-3 rounded-lg bg-muted p-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); onKaydet(ad, belge); }}>
      <p className="text-sm sm:col-span-3">Vekâlet veren: <strong>{m.malikler[0] ?? "—"}</strong></p>
      <label className="grid gap-1 text-sm font-medium" htmlFor={`${id}-ad`}>Vekilin adı soyadı
        <Input id={`${id}-ad`} value={ad} onChange={(e) => setAd(e.target.value)} placeholder="Vekilin adı soyadı" required />
      </label>
      <label className="grid gap-1 text-sm font-medium" htmlFor={`${id}-belge`}>Vekâletname belge no
        <Input id={`${id}-belge`} value={belge} onChange={(e) => setBelge(e.target.value)} placeholder="Örn. VK-101" required />
      </label>
      <div className="flex items-end gap-2">
        <Button type="submit" disabled={bekliyor}>Vekil olarak kaydet</Button>
        <Button type="button" variant="ghost" onClick={onIptal}>Vazgeç</Button>
      </div>
    </form>
  );
}

export function AdimHazirun({ veri, bekliyor, calistir, setHaber }: AdimProps & { setHaber: (h: Haber | null) => void }) {
  const router = useRouter();
  const [mesgul, basla] = React.useTransition();
  const [vekilAcik, setVekilAcik] = React.useState<string | null>(null);
  const [hatalar, setHatalar] = React.useState<Record<string, string>>({});
  const [ara, setAra] = React.useState("");
  const { malikler, toplanti: t, nisap } = veri;
  const katilim = new Map<string, KatilimSatiri>(t.katilimlar.map((k) => [k.daireKod, k]));
  const dusen = new Set(nisap.vekalet.dusenDaireler);
  const mesul = bekliyor || mesgul;

  function satirIslem(kod: string, is: () => Promise<{ ok: boolean; hata?: string }>) {
    basla(async () => {
      try {
        const s = await is();
        setHatalar((h) => { const y = { ...h }; if (s.ok) delete y[kod]; else y[kod] = s.hata ?? "Kaydedilemedi."; return y; });
        if (s.ok) { setVekilAcik(null); setHaber(null); }
        sonraYenile(router);
      } catch {
        setHatalar((h) => ({ ...h, [kod]: "Kaydedilemedi. Tekrar deneyin." }));
      }
    });
  }
  const durumu = (kod: string): Durum => { const k = katilim.get(kod); return !k ? "YOK" : k.vekilMi ? "VEKIL" : "KATILDI"; };
  const sagla = nisap.toplanti.saglandi;
  const hazirVar = nisap.hazirOy > 0;

  return (
    <div className="grid gap-5">
      <Card className={`p-5 sm:p-6 ${!hazirVar ? "" : sagla ? "border-success/30 bg-success-soft" : "border-warning/40 bg-warning-soft"}`} data-testid="nisap-kutusu" role="status" aria-live="polite">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Canlı toplantı nisabı</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl" data-testid="nisap-hazir">
              Hazır: {sayi(nisap.hazirOy)}/{sayi(nisap.toplamOy)} bölüm · {sayi(nisap.hazirPay)}/{sayi(nisap.toplamPay)} arsa payı
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-lg font-semibold" data-testid="nisap-durum">
              Toplantı nisabı: <span className={sagla ? "text-success-text" : "text-warning-text"}>{sagla ? "SAĞLANDI" : "SAĞLANMADI"}</span>
              <DogrulanmadiRozeti />
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{nisap.toplanti.aciklama}</p>
          </div>
          {sagla && hazirVar && <CheckCircle2 className="size-10 text-success" aria-hidden />}
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        {veri.demoMode && <Button disabled={mesul} onClick={() => calistir(() => hizliDemoKatilim(32))} data-testid="hizli-katilim"><Users /> Demo: 32 katılımcı ekle</Button>}
        <LinkButton variant="outline" href="/api/genel-kurul/belge/hazirun" download data-testid="hazirun-indir"><Download /> Hazirun cetvelini indir (.docx)</LinkButton>
        <p className="text-sm text-muted-foreground">Vekâlet: bir kişi en fazla {nisap.vekalet.sinir} bölümü temsil edebilir <DogrulanmadiRozeti /></p>
      </div>

      <Input type="search" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Daire ya da malik adı ara…" aria-label="Daire ya da malik adı ara" className="max-w-sm" data-testid="hazirun-ara" />
      <Card>
        <ul className="divide-y divide-border" aria-label="Daire listesi" data-testid="hazirun-listesi">
          {malikler.filter((m) => aramaEslesir([m.kod, ...m.malikler], ara)).map((m) => {
            const d = durumu(m.kod);
            const k = katilim.get(m.kod);
            const hata = hatalar[m.kod];
            const sinirAsti = dusen.has(m.kod);
            const sec = (hedef: Durum) => {
              if (hedef === d && hedef !== "VEKIL") return;
              if (hedef === "YOK") satirIslem(m.kod, () => katilimiKaldir(m.kod));
              else if (hedef === "KATILDI") satirIslem(m.kod, () => katilimKaydet({ daireKod: m.kod, katilanAd: m.malikler[0] ?? "Malik" }));
              else setVekilAcik(m.kod);
            };
            const dugme = (hedef: Durum, etiket: string) => (
              <button type="button" key={hedef} aria-pressed={d === hedef} aria-label={`${m.kod} ${etiket}`} disabled={mesul} onClick={() => sec(hedef)}
                className={`min-h-11 flex-1 px-3 text-sm font-medium transition-colors first:rounded-l-lg last:rounded-r-lg disabled:opacity-60 ${d === hedef ? (hedef === "YOK" ? "bg-muted-foreground text-white" : "bg-primary text-primary-foreground") : "bg-card hover:bg-muted"}`}>
                {etiket}
              </button>
            );
            return (
              <li key={m.kod} className={`p-4 ${hata || sinirAsti ? "bg-danger-soft" : ""}`} data-testid={`satir-${m.kod}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {m.kod} {m.payli && <Badge tone="accent">paylı</Badge>}
                      <span className="text-xs font-normal text-muted-foreground tabular-nums">arsa payı {sayi(m.arsaPayi)}/{sayi(m.payda)}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">{m.malikler.join("; ") || "—"}</p>
                    {k?.vekilMi && (
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <p className="flex items-center gap-1.5 text-sm"><UserRoundCheck className="size-4 text-primary" aria-hidden /> Vekil: <strong>{k.katilanAd}</strong> · belge {k.vekaletBelgeNo}{k.vekaletVerenAd ? ` · veren ${k.vekaletVerenAd}` : ""}</p>
                        <a href={`/api/hukuk/belge/vekaletname?${new URLSearchParams({ daire: m.kod, toplanti: t.id, ...(k.katilanAd ? { vekil: k.katilanAd } : {}) })}`} download className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline-offset-2 hover:underline" data-testid={`vekaletname-${m.kod}`}>
                          <Download className="size-4" aria-hidden /> Vekâletname indir
                        </a>
                      </div>
                    )}
                  </div>
                  <div role="group" aria-label={`${m.kod} katılım durumu`} className="flex w-full divide-x divide-border overflow-hidden rounded-lg border border-border sm:w-72">
                    {dugme("YOK", "Gelmedi")}{dugme("KATILDI", "Katıldı")}{dugme("VEKIL", "Vekil")}
                  </div>
                </div>
                {vekilAcik === m.kod && (
                  <VekilFormu m={m} bekliyor={mesul} onIptal={() => setVekilAcik(null)}
                    onKaydet={(ad, belge) => satirIslem(m.kod, () => katilimKaydet({ daireKod: m.kod, katilanAd: ad, vekilMi: true, vekaletVerenAd: m.malikler[0], vekaletBelgeNo: belge }))} />
                )}
                {(hata || sinirAsti) && (
                  <p role="alert" className="mt-3 flex items-start gap-2 text-sm font-medium text-[#b91c1c]">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {hata ?? "Vekil sınırı aşıldı; bu bölümün oyu sayılmaz."}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
      {malikler.length === 0 && <p className="text-sm text-muted-foreground"><UserPlus className="mr-1 inline size-4" aria-hidden /> Malik listesi boş.</p>}
    </div>
  );
}
