"use client";
import { useBirim } from "@/components/birim-baglam";
import * as React from "react";
import { AlertTriangle, CheckCircle2, Printer, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { BosDurum } from "@/components/bos-durum";
import { cn } from "@/lib/utils";
import { adresEtiketiGetir, adresEtiketiYazdirildi } from "@/lib/veri/adres-etiketi-actions";
import type { AdresEtiketiVerisi, EtiketSecimi } from "@/lib/veri/adres-etiketi";

type Mod = "SECILI" | "TUM" | "BLOK" | "BORCLU";
export interface EtiketDaire { kod: string; blok: string; gecikmis: boolean }

// Yazdır CSS'i bu sayfaya özgüdür (globals.css'e dokunulmaz): yalnız etiket alanı ve onu taşıyan atalar görünür, sayfa kenar boşluğu 0.
const YAZDIR_CSS = `
@media print {
  @page { size: A4; margin: 0; }
  body :not(:has(.etiket-alani)):not(.etiket-alani):not(.etiket-alani *) { display: none !important; }
  body :has(.etiket-alani) { display: block !important; padding: 0 !important; margin: 0 !important; width: auto !important; max-width: none !important; height: auto !important; overflow: visible !important; position: static !important; border: 0 !important; }
  .etiket-alani { display: block !important; }
  .etiket-sayfa { box-shadow: none !important; border: 0 !important; margin: 0 !important; break-after: page; page-break-after: always; }
  .etiket-sayfa:last-child { break-after: auto; page-break-after: auto; }
  .etiket-kutu { border: 0 !important; }
}
`;

export function AdresEtiketiEkrani({ daireler, ilkSecim }: { daireler: EtiketDaire[]; ilkSecim: string[] }) {
  const b = useBirim();
  const [mod, setMod] = React.useState<Mod>("SECILI");
  const [secili, setSecili] = React.useState<Set<string>>(new Set(ilkSecim));
  const [blok, setBlok] = React.useState(daireler[0]?.blok ?? "A");
  const [muhatap, setMuhatap] = React.useState<"MALIK" | "KIRACI">("MALIK");
  const [sutun, setSutun] = React.useState("3");
  const [satir, setSatir] = React.useState("8");
  const [veri, setVeri] = React.useState<AdresEtiketiVerisi | null>(null);
  const [secim, setSecim] = React.useState<EtiketSecimi | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const bloklar = [...new Set(daireler.map((d) => d.blok))];

  const degistir = (k: string) => { setVeri(null); setSecili((s) => { const y = new Set(s); if (y.has(k)) y.delete(k); else y.add(k); return y; }); };
  const blokSec = (b: string, ac: boolean) => { setVeri(null); setSecili((s) => { const y = new Set(s); daireler.filter((d) => d.blok === b).forEach((d) => (ac ? y.add(d.kod) : y.delete(d.kod))); return y; }); };

  const onizle = React.useCallback((m: Mod = mod) => basla(async () => {
    setHata(null); setMesaj(null);
    const s: EtiketSecimi = { muhatap, ...(m === "SECILI" ? { daireler: [...secili] } : m === "BLOK" ? { blok } : m === "BORCLU" ? { borclu: true } : {}) };
    if (m === "SECILI" && secili.size === 0) { setVeri(null); return setHata(`Önce en az bir ${b.kucukTekil} seçin.`); }
    const r = await adresEtiketiGetir(s, { sutun: Number(sutun) || undefined, satir: Number(satir) || undefined });
    if (!r.ok) { setVeri(null); return setHata(r.hata); }
    setSecim(s); setVeri(r.veri);
  }), [mod, muhatap, secili, blok, sutun, satir]);

  // Daireler listesinden seçilerek gelindiyse ilk önizleme kendiliğinden açılır.
  const ilk = React.useRef(true);
  React.useEffect(() => { if (ilk.current && ilkSecim.length) onizle("SECILI"); ilk.current = false; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const yazdir = () => basla(async () => {
    if (!veri || !secim) return;
    const r = await adresEtiketiYazdirildi(secim, veri.etiketler.length);
    if (!r.ok) return setHata(r.hata);
    setMesaj(`${veri.etiketler.length} etiketlik yazdırma kaydedildi.`);
    window.print();
  });

  const sayfalar: AdresEtiketiVerisi["etiketler"][] = [];
  if (veri) for (let i = 0; i < veri.etiketler.length; i += veri.yerlesim.sayfaBasinaEtiket) sayfalar.push(veri.etiketler.slice(i, i + veri.yerlesim.sayfaBasinaEtiket));

  return (
    <div data-testid="etiket-ekrani">
      <style>{YAZDIR_CSS}</style>
      <section aria-labelledby="secim-baslik" className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card print:hidden">
        <h2 id="secim-baslik" className="text-base font-semibold">Kimlere etiket basılsın?</h2>
        <div role="radiogroup" aria-label="Seçim biçimi" className="mt-3 flex flex-wrap gap-2">
          {([["SECILI", `Seçtiğim {b.kucukCogul}`], ["TUM", `Tüm {b.kucukCogul}`], ["BLOK", "Bir blok"], ["BORCLU", `Borcu geciken {b.kucukCogul}`]] as const).map(([k, ad]) => (
            <button key={k} type="button" role="radio" aria-checked={mod === k} data-testid={`etiket-mod-${k}`} onClick={() => { setMod(k); setVeri(null); }}
              className={cn("h-11 rounded-lg border px-4 text-sm font-medium", mod === k ? "border-primary bg-primary-soft text-primary" : "border-border hover:bg-muted")}>{ad}</button>
          ))}
        </div>
        {mod === "BLOK" && (
          <label className="mt-3 grid max-w-48 gap-1 text-sm font-medium">Blok<Select value={blok} onChange={(e) => { setBlok(e.target.value); setVeri(null); }} data-testid="etiket-blok">{bloklar.map((b) => <option key={b} value={b}>{b} Blok</option>)}</Select></label>
        )}
        {mod === "SECILI" && (
          <div className="mt-4 space-y-3" data-testid="etiket-daire-secimi">
            <p className="text-sm text-muted-foreground"><span data-testid="etiket-secili-adet">{secili.size}</span> {b.kucukTekil} seçili.</p>
            {bloklar.map((b) => (
              <fieldset key={b} className="rounded-lg border border-border p-3">
                <legend className="px-1 text-sm font-medium">{b} Blok</legend>
                <div className="mb-2 flex gap-2"><Button type="button" size="sm" variant="ghost" onClick={() => blokSec(b, true)}>Hepsini seç</Button><Button type="button" size="sm" variant="ghost" onClick={() => blokSec(b, false)}>Temizle</Button></div>
                <div className="flex flex-wrap gap-2">
                  {daireler.filter((d) => d.blok === b).map((d) => (
                    <label key={d.kod} className={cn("flex min-h-11 min-w-16 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 text-sm", secili.has(d.kod) ? "border-primary bg-primary-soft font-semibold text-primary" : "border-border hover:bg-muted")}>
                      <input type="checkbox" className="size-4" checked={secili.has(d.kod)} onChange={() => degistir(d.kod)} aria-label={`${d.kod} seç`} data-testid={`etiket-daire-${d.kod}`} />{d.kod}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm font-medium">Kime yazılsın
            <Select value={muhatap} onChange={(e) => { setMuhatap(e.target.value as "MALIK" | "KIRACI"); setVeri(null); }} data-testid="etiket-muhatap"><option value="MALIK">{b.tekil} sahibi (malik)</option><option value="KIRACI">Kiracı</option></Select>
          </label>
          <label className="grid gap-1 text-sm font-medium">Sütun<Input inputMode="numeric" className="w-20" value={sutun} onChange={(e) => { setSutun(e.target.value.replace(/\D/g, "")); setVeri(null); }} /></label>
          <label className="grid gap-1 text-sm font-medium">Satır<Input inputMode="numeric" className="w-20" value={satir} onChange={(e) => { setSatir(e.target.value.replace(/\D/g, "")); setVeri(null); }} /></label>
          <Button onClick={() => onizle()} disabled={bekliyor} data-testid="etiket-onizle"><Tag /> Önizle</Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Etikete yalnızca ad, blok/{b.kucukTekil} ve site adresi basılır; telefon, T.C. kimlik no ve borç tutarı basılmaz. Varsayılan: A4, 3 sütun × 8 satır.</p>
      </section>

      {hata && <p role="alert" data-testid="etiket-hata" className="mt-4 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text print:hidden"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      {mesaj && <p role="status" data-testid="etiket-mesaj" className="mt-4 flex items-start gap-2 rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-sm text-success-text print:hidden"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />{mesaj}</p>}

      {bekliyor && !veri && <div role="status" aria-label="Önizleme hazırlanıyor" className="mt-4 h-40 animate-pulse rounded-[var(--radius-card)] bg-muted print:hidden" />}

      {veri && (
        <section aria-labelledby="onizleme-baslik" className="mt-5" data-testid="etiket-onizleme">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div>
              <h2 id="onizleme-baslik" className="text-base font-semibold">Yazdırma önizlemesi</h2>
              <p className="text-sm text-muted-foreground"><span data-testid="etiket-adet">{veri.etiketler.length}</span> etiket · <span data-testid="etiket-sayfa-adet">{veri.yerlesim.sayfaSayisi}</span> sayfa ({veri.yerlesim.sutun} × {veri.yerlesim.satir})</p>
            </div>
            <Button onClick={yazdir} disabled={bekliyor || veri.etiketler.length === 0} data-testid="etiket-yazdir"><Printer /> Yazdır</Button>
          </div>
          {veri.eksik.length > 0 && (
            <div role="note" data-testid="etiket-eksik" className="mb-3 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text print:hidden">
              <p className="font-semibold">{veri.eksik.length} {b.kucukTekil} için etiket basılmayacak:</p>
              <ul className="mt-1 list-disc pl-5">{veri.eksik.map((e) => <li key={e.daireKod}><strong>{e.daireKod}</strong>: {e.neden}</li>)}</ul>
            </div>
          )}
          {veri.etiketler.length === 0 ? (
            <BosDurum ikon={Tag} baslik="Basılacak etiket yok" aciklama={`Seçtiğiniz ${b.kucukCogul} için etiket hazırlamak gereken kayıt bulunamadı. Seçimi değiştirin.`} />
          ) : (
            <div className="etiket-alani overflow-x-auto rounded-lg bg-muted p-3 print:overflow-visible print:bg-transparent print:p-0">
              <p className="sr-only">Yazdırma önizlemesi, {sayfalar.length} sayfa</p>
              <div className="grid justify-center gap-4 print:block">
                {sayfalar.map((s, i) => (
                  <div key={i} className="etiket-sayfa bg-white text-black shadow-md" data-testid="etiket-sayfa" style={{ width: "210mm", height: "297mm", display: "grid", gridTemplateColumns: `repeat(${veri.yerlesim.sutun}, 1fr)`, gridTemplateRows: `repeat(${veri.yerlesim.satir}, 1fr)` }}>
                    {s.map((e) => (
                      <div key={e.daireKod} className="etiket-kutu flex flex-col justify-center overflow-hidden border border-dashed border-gray-300 px-[5mm] py-[2mm] text-[10pt] leading-tight" data-testid="etiket" data-daire={e.daireKod}>
                        <p className="font-bold">{e.ad}</p>
                        <p>{e.daireSatiri}</p>
                        <p>{e.siteAdi}</p>
                        <p className="text-[9pt]">{e.adres}</p>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground print:hidden"><Badge tone="neutral">Bilgi</Badge> Yazdırdığınızda tarayıcının yazdırma penceresi açılır; kâğıt boyutunu A4, ölçeği %100 seçin. Hiçbir şey otomatik gönderilmez.</p>
        </section>
      )}
    </div>
  );
}
