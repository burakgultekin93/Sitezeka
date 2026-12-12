"use client";
// Alan formu: her alan için dört durum. Boş (doldurmadım) / değer / "Planda yok" / "Emin değilim".
// Kurallar yalnız "Planda yok" ve "Emin değilim" işaretli alanlarda (ve girilen değerlerde) çalışır; boş alan değerlendirilmez.
import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DIGER_ALANLAR, TEMEL_ALANLAR, type AlanDurumu, type AlanTanim, type FormTam, type Parca } from "./alan-tanimlari";

function Parcalar({ p, deger, set, kapali, id }: { p: Parca; deger: string | string[] | undefined; set: (v: string | string[]) => void; kapali: boolean; id: string }) {
  if (p.tur === "coklu") {
    const secili = Array.isArray(deger) ? deger : [];
    return (
      <fieldset disabled={kapali} className="min-w-0">
        <legend className="mb-1.5 text-xs font-medium text-muted-foreground">{p.ad}</legend>
        <div className="flex flex-wrap gap-2">
          {p.secenekler!.map((s) => {
            const acik = secili.includes(s.v);
            return (
              <label key={s.v} className={cn("inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary", acik ? "border-primary bg-primary-soft font-medium" : "border-border bg-card", kapali && "cursor-not-allowed opacity-50")}>
                <input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={acik} onChange={() => set(acik ? secili.filter((x) => x !== s.v) : [...secili, s.v])} />
                {s.ad}
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }
  const v = typeof deger === "string" ? deger : "";
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted-foreground">{p.ad}</label>
      {p.tur === "sec" ? (
        <Select id={id} value={v} disabled={kapali} onChange={(e) => set(e.target.value)}>
          <option value="">Seçin…</option>
          {p.secenekler!.map((s) => <option key={s.v} value={s.v}>{s.ad}</option>)}
        </Select>
      ) : p.tur === "tarih" ? (
        <TarihAlani id={id} value={v} disabled={kapali} onChange={(e) => set(e.target.value)} />
      ) : (
        <div className="relative">
          <Input id={id} inputMode={p.tur === "yuzde" ? "decimal" : "numeric"} value={v} disabled={kapali} placeholder={p.tur === "yuzde" ? "örn. 5" : p.min !== undefined ? `${p.min}-${p.max}` : ""}
            className={p.birim ? "pr-14" : undefined} onChange={(e) => set(e.target.value)} />
          {p.birim && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground" aria-hidden>{p.birim}</span>}
        </div>
      )}
    </div>
  );
}

function AlanKarti({ t, d, degis, pasif }: { t: AlanTanim; d: AlanDurumu; degis: (d: AlanDurumu) => void; pasif: boolean }) {
  const baslikId = `yp-${t.kod}`;
  const deger = d.mod === "yok" || d.mod === "emin" ? "kapali" : "acik";
  const doldu = (v: AlanDurumu["v"]) => Object.values(v).some((x) => (Array.isArray(x) ? x.length > 0 : x !== ""));
  const durumRozeti = d.mod === "deger" ? <Badge tone="success">Değer girildi</Badge> : d.mod === "yok" ? <Badge tone="warning">Planda yok</Badge> : d.mod === "emin" ? <Badge tone="warning">Emin değilim</Badge> : <Badge tone="neutral">Girilmedi</Badge>;
  return (
    <div className={cn("rounded-xl border p-4", d.mod === "bos" ? "border-border bg-card" : "border-primary/30 bg-card")} data-testid="alan" data-alan={t.kod} data-mod={d.mod} role="group" aria-labelledby={baslikId}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id={baslikId} className="text-sm font-semibold">{t.ad}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{t.ipucu}</p>
        </div>
        {durumRozeti}
      </div>
      <fieldset disabled={pasif} className="mt-3 min-w-0">
        <div className={cn("grid gap-3", t.parcalar.length > 1 && t.parcalar.length < 3 ? "sm:grid-cols-2" : t.parcalar.length >= 3 ? "sm:grid-cols-3" : "")}>
          {t.parcalar.map((p) => (
            <Parcalar key={p.k} p={p} id={`${baslikId}-${p.k}`} kapali={deger === "kapali" || pasif} deger={d.v[p.k]}
              set={(x) => { const v = { ...d.v, [p.k]: x }; degis({ ...d, v, mod: doldu(v) ? "deger" : "bos" }); }} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          {([["yok", "Planda yok"], ["emin", "Emin değilim"]] as const).map(([m, ad]) => (
            <button key={m} type="button" aria-pressed={d.mod === m} data-testid={`isaret-${m}`}
              onClick={() => degis(d.mod === m ? { ...d, mod: "bos", v: {} } : { mod: m, v: {}, sayfa: "" })}
              className={cn("inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50", d.mod === m ? "border-warning bg-warning-soft text-warning-text" : "border-border bg-card text-foreground hover:bg-muted")}>
              {ad}
            </button>
          ))}
          {d.mod === "deger" && (
            <div className="ml-auto w-28">
              <label htmlFor={`${baslikId}-sayfa`} className="mb-1 block text-xs text-muted-foreground">Plan sayfası</label>
              <Input id={`${baslikId}-sayfa`} inputMode="numeric" value={d.sayfa} placeholder="isteğe bağlı" onChange={(e) => degis({ ...d, sayfa: e.target.value })} />
            </div>
          )}
        </div>
      </fieldset>
    </div>
  );
}

export function AlanFormu({ form, setForm, pasif }: { form: FormTam; setForm: (f: FormTam) => void; pasif: boolean }) {
  const [digerAcik, setDigerAcik] = React.useState(false);
  const alan = (t: AlanTanim) => <AlanKarti key={t.kod} t={t} d={form.alanlar[t.kod]!} pasif={pasif} degis={(d) => setForm({ ...form, alanlar: { ...form.alanlar, [t.kod]: d } })} />;
  const digerDolu = DIGER_ALANLAR.filter((t) => form.alanlar[t.kod]!.mod !== "bos").length;
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-primary/20 bg-primary-soft px-4 py-3 text-sm" data-testid="form-yardim">
        <p className="font-medium">Bilmediğiniz alanı boş bırakabilirsiniz.</p>
        <p className="mt-1 text-muted-foreground">Boş alan için öneri üretilmez. <b className="font-semibold text-foreground">&quot;Planda yok&quot;</b> ya da <b className="font-semibold text-foreground">&quot;Emin değilim&quot;</b> işaretlerseniz o konuda sistemin standart ayarı hatırlatma olarak önerilir. İşaretlemediğiniz hiçbir alan için kural çalışmaz.</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">{TEMEL_ALANLAR.map(alan)}</div>
      <div>
        <button type="button" aria-expanded={digerAcik} aria-controls="yp-diger" onClick={() => setDigerAcik((a) => !a)} data-testid="diger-alanlar"
          className="flex min-h-11 w-full items-center justify-between rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <span>Diğer alanlar ({DIGER_ALANLAR.length}){digerDolu > 0 && <span className="ml-2 text-muted-foreground">· {digerDolu} dolu</span>}</span>
          <ChevronDown className={cn("size-4 transition-transform", digerAcik && "rotate-180")} aria-hidden />
        </button>
        {digerAcik && (
          <div id="yp-diger" className="mt-3 space-y-3">
            <div className="grid gap-3 lg:grid-cols-2">{DIGER_ALANLAR.map(alan)}</div>
            <fieldset disabled={pasif} className="space-y-2 rounded-xl border border-border bg-card p-4">
              <legend className="px-1 text-sm font-semibold">Dosya hakkında</legend>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={form.ekTadilVar} onChange={(e) => setForm({ ...form, ekTadilVar: e.target.checked })} />Planın ekleri veya sonradan yapılmış değişiklikleri var</label>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" className="size-4 accent-[var(--color-primary)]" checked={form.okunamiyor} onChange={(e) => setForm({ ...form, okunamiyor: e.target.checked })} />Dosya taranmış, bazı yerleri okunamıyor</label>
            </fieldset>
          </div>
        )}
      </div>
    </div>
  );
}
