"use client";
import * as React from "react";
import Link from "next/link";
import { CalendarClock, CalendarRange, Info, Printer, Sparkles, Wallet, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { IleriGrafik } from "./ileri-grafik";
import { BosDurum } from "@/components/bos-durum";
import { ExcelGetirDugmesi } from "@/components/liste/excel-getir-dugmesi";
import { KALEM_ADI, kisaAy, paraBicim, tarihBicim } from "@/lib/format";
import { ileriTarihliExcelAction, ileriTarihliMatrisAction, odemePlaniAction, odemePlaniExcelAction } from "@/lib/veri/ileri-tarihli-actions";
import type { IleriFiltre, IleriTarihliSonuc, OdemePlani } from "@/lib/veri/ileri-tarihli";

type Plan = OdemePlani & { siteAdi: string; uretimTarihi: string };
const kalemAd = (k: string) => KALEM_ADI[k] ?? k;
const ayBasligi = (ay: string) => `${kisaAy(ay)} ${ay.slice(0, 4)}`;

/** Kesin tutar normal, tahmin soluk + italik + "Tahmin" etiketiyle; ikisi de varsa alt alta. */
function Hucre({ kesin, tahmin }: { kesin: number; tahmin: number }) {
  if (!kesin && !tahmin) return <span className="text-muted-foreground" aria-label="Tutar yok">—</span>;
  return (
    <span className="inline-flex flex-col items-end whitespace-nowrap leading-tight">
      {kesin > 0 && <span className="font-medium tabular-nums" data-tur="kesin">{paraBicim(kesin)}</span>}
      {tahmin > 0 && <span className="italic tabular-nums text-muted-foreground" data-tur="tahmin" title="Tahmin: henüz borçlandırılmadı"><span className="mr-1 not-italic text-[10px] font-semibold uppercase tracking-wide">Tahmin</span>{paraBicim(tahmin)}</span>}
    </span>
  );
}

export function IleriTarihliEkrani({ ilk, ilkHata, bloklar, kalemler, ilkDaire }: { ilk: IleriTarihliSonuc | null; ilkHata: string | null; bloklar: string[]; kalemler: string[]; ilkDaire?: string }) {
  const [blok, setBlok] = React.useState("");
  const [kalem, setKalem] = React.useState("");
  const [daireGirdi, setDaireGirdi] = React.useState(ilkDaire?.toUpperCase() ?? "");
  const [tahminDahil, setTahminDahil] = React.useState(true);
  const [bitis, setBitis] = React.useState(ilk?.bitis ?? "");
  const [sonuc, setSonuc] = React.useState<IleriTarihliSonuc | null>(ilk);
  const [hata, setHata] = React.useState<string | null>(ilkHata);
  const [yukleniyor, setYukleniyor] = React.useState(false);
  const [plan, setPlan] = React.useState<Plan | null>(null);
  const [planHata, setPlanHata] = React.useState<string | null>(null);
  const [planYukleniyor, setPlanYukleniyor] = React.useState<string | null>(null);
  const planRef = React.useRef<HTMLElement>(null);

  const daire = /^[A-ZÇĞİÖŞÜ]+-\d{1,4}$/.test(daireGirdi.trim().toUpperCase()) ? daireGirdi.trim().toUpperCase() : "";
  const filtre = React.useMemo<IleriFiltre>(() => ({ ...(daire ? { daire } : {}), ...(blok ? { blok } : {}), ...(kalem ? { kalem } : {}), ...(bitis ? { bitis } : {}), tahminDahil }), [daire, blok, kalem, bitis, tahminDahil]);
  const ilkYuk = React.useRef(true);

  React.useEffect(() => {
    if (ilkYuk.current) { ilkYuk.current = false; return; }
    let iptal = false;
    setYukleniyor(true);
    ileriTarihliMatrisAction(filtre).then((r) => {
      if (iptal) return;
      setYukleniyor(false);
      if (r.ok) { setSonuc(r.veri); setHata(null); } else setHata(r.hata);
    });
    return () => { iptal = true; };
  }, [filtre]);

  const planAc = React.useCallback(async (daire: string) => {
    setPlanYukleniyor(daire); setPlanHata(null);
    const r = await odemePlaniAction(daire, filtre);
    setPlanYukleniyor(null);
    if (r.ok) { setPlan(r.veri); setTimeout(() => planRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); } else { setPlan(null); setPlanHata(r.hata); }
  }, [filtre]);

  const acildi = React.useRef(false);
  React.useEffect(() => { if (ilkDaire && !acildi.current) { acildi.current = true; void planAc(ilkDaire); } }, [ilkDaire, planAc]);

  const excelGetir = async () => { const r = await ileriTarihliExcelAction(filtre); return r.ok ? r.veri : r.hata; };
  const planExcel = async () => { if (!plan) return "Plan yok."; const r = await odemePlaniExcelAction(plan.daireId, filtre); return r.ok ? r.veri : r.hata; };

  const planAcik = plan !== null;
  return (
    <div className="grid min-w-0 gap-5 [&>*]:min-w-0" data-testid="ileri-tarihli">
      <div className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary-soft p-4 text-sm" data-testid="tazminat-notu" role="note">
        <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <p><strong>Vadeden önce gecikme tazminatı işlemez.</strong> {sonuc?.tazminatNotu ?? "Vadesi gelince gecikme, vade ertesi günden başlar."} Bu ekran bilgi amaçlıdır; borca eklenmiş tutarlar değildir.</p>
      </div>

      <section aria-label="Süzgeçler" className={`flex flex-wrap items-end gap-3 print:hidden`}>
        <div className="grid gap-1"><label htmlFor="it-daire" className="text-sm font-medium">Daire</label>
          <input id="it-daire" value={daireGirdi} onChange={(e) => setDaireGirdi(e.target.value)} placeholder="örn. B-7" maxLength={12} data-testid="filtre-daire" autoComplete="off"
            aria-invalid={daireGirdi.trim() !== "" && !daire ? true : undefined} className="h-11 w-28 rounded-lg border border-border bg-card px-3 text-sm placeholder:text-muted-foreground" /></div>
        <div className="grid gap-1"><label htmlFor="it-blok" className="text-sm font-medium">Blok</label>
          <Select id="it-blok" value={blok} onChange={(e) => setBlok(e.target.value)} className="w-36" data-testid="filtre-blok"><option value="">Tümü</option>{bloklar.map((b) => <option key={b} value={b}>{b}</option>)}</Select></div>
        <div className="grid gap-1"><label htmlFor="it-kalem" className="text-sm font-medium">Kalem</label>
          <Select id="it-kalem" value={kalem} onChange={(e) => setKalem(e.target.value)} className="w-44" data-testid="filtre-kalem"><option value="">Tümü</option>{kalemler.map((k) => <option key={k} value={k}>{kalemAd(k)}</option>)}</Select></div>
        <div className="grid gap-1"><label htmlFor="it-bitis" className="text-sm font-medium">Şu tarihe kadar</label><TarihAlani id="it-bitis" value={bitis} onChange={(e) => setBitis(e.target.value)} className="w-40" /></div>
        <label className="flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm">
          <input type="checkbox" className="size-5" checked={tahminDahil} onChange={(e) => setTahminDahil(e.target.checked)} data-testid="filtre-tahmin" /> Tahminleri de göster
        </label>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <ExcelGetirDugmesi getir={excelGetir} disabled={!sonuc || sonuc.bos} />
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()} data-testid="liste-yazdir"><Printer aria-hidden />Yazdır</Button>
        </div>
      </section>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground print:hidden" data-testid="aciklama-etiketleri">
        <span className="inline-flex items-center gap-1.5"><Badge tone="primary">Vadesi gelmedi</Badge> borçlandırılmış, vadesi henüz gelmemiş tutar</span>
        <span className="inline-flex items-center gap-1.5"><Badge className="border border-dashed border-border bg-card italic text-muted-foreground">Tahmin</Badge> henüz borçlandırılmadı; plana ve taslaklara göre öngörü</span>
      </p>

      {hata && <p role="alert" data-testid="ileri-hata" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">{hata}</p>}
      {yukleniyor && <div role="status" aria-label="Yükleniyor" className="grid gap-2">{[0, 1, 2].map((i) => <div key={i} className="h-11 animate-pulse rounded bg-muted" />)}</div>}

      {sonuc && !hata && !yukleniyor && (sonuc.bos ? (
        <BosDurum ikon={CalendarClock} baslik={sonuc.bosMesaj ?? "Önümüzdeki dönemde vadesi gelmemiş borç yok"} aciklama="Süzgeçleri genişletmeyi ya da tahminleri göstermeyi deneyin." />
      ) : (
        <div className={planAcik ? "grid min-w-0 gap-5 print:hidden [&>*]:min-w-0" : "grid min-w-0 gap-5 [&>*]:min-w-0"}>
          <section aria-label="Özet" className="grid gap-3 sm:grid-cols-3" data-testid="ileri-ozet">
            <Card className="flex items-start gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><CalendarRange className="size-5" aria-hidden /></span>
              <div className="min-w-0"><p className="text-sm text-muted-foreground">Önümüzdeki 30 gün</p><p className="mt-1 text-2xl font-semibold tabular-nums" data-testid="yakin-30">{paraBicim(sonuc.yakin30GunKurus)}</p><p className="mt-1 text-xs text-muted-foreground">{sonuc.etkilenenDaireSayisi} daire</p></div></Card>
            <Card className="flex items-start gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-success-soft text-success-text"><Wallet className="size-5" aria-hidden /></span>
              <div className="min-w-0"><p className="text-sm text-muted-foreground">Kesin toplam</p><p className="mt-1 text-2xl font-semibold tabular-nums" data-testid="kesin-toplam" data-kurus={sonuc.kesinToplamKurus}>{paraBicim(sonuc.kesinToplamKurus)}</p><p className="mt-1 text-xs text-muted-foreground">Borçlandırılmış, vadesi gelmemiş</p></div></Card>
            <Card className="flex items-start gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"><Sparkles className="size-5" aria-hidden /></span>
              <div className="min-w-0"><p className="text-sm text-muted-foreground">Tahmin toplamı</p><p className="mt-1 text-2xl font-semibold italic tabular-nums text-muted-foreground" data-testid="tahmin-toplam" data-kurus={sonuc.tahminToplamKurus}>{paraBicim(sonuc.tahminToplamKurus)}</p><p className="mt-1 text-xs text-muted-foreground">Henüz borçlandırılmadı</p></div></Card>
          </section>
          <Card>
            <CardContent className="p-4">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-sm font-semibold">Aylara göre vadesi gelecek tutar</h2>
                <p className="text-xs text-muted-foreground">Genel toplam: <span className="font-medium tabular-nums" data-testid="genel-toplam" data-kurus={sonuc.genelToplamKurus}>{paraBicim(sonuc.genelToplamKurus)}</span></p></div>
              <IleriGrafik sonuc={sonuc} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-0">
              <div className="hidden border-b border-black p-3 print:block"><p className="text-lg font-bold">İleri tarihli borç (bilgi amaçlı)</p><p className="text-sm">{tarihBicim(sonuc.bugun)} – {tarihBicim(sonuc.bitis)}. {sonuc.tazminatNotu}</p></div>
              <Table data-testid="ileri-matris">
                <THead><TR className="hover:bg-transparent"><TH className="sticky left-0 z-10 bg-card">Daire</TH>{sonuc.aylar.map((a) => <TH key={a} align="right" className="whitespace-nowrap">{ayBasligi(a)}</TH>)}<TH align="right">Toplam</TH></TR></THead>
                <TBody>
                  {sonuc.matris.map((m) => (
                    <TR key={m.daireId} data-testid="ileri-satir" data-daire={m.daireId}>
                      <TD className="sticky left-0 z-10 whitespace-nowrap bg-card">
                        <button type="button" onClick={() => planAc(m.daireId)} disabled={planYukleniyor === m.daireId} data-testid="daire-plan" aria-label={`${m.daireId} ödeme planını aç`}
                          className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-2 hover:underline">{m.daireId}</button>
                      </TD>
                      {sonuc.aylar.map((a) => <TD key={a} align="right"><Hucre kesin={m.hucreler[a]?.kesinKurus ?? 0} tahmin={m.hucreler[a]?.tahminKurus ?? 0} /></TD>)}
                      <TD align="right" className="font-semibold"><Hucre kesin={m.kesinKurus} tahmin={m.tahminKurus} /></TD>
                    </TR>
                  ))}
                  <TR className="border-t-2 border-foreground/30 bg-muted/60 font-semibold hover:bg-muted/60" data-testid="ileri-toplam-satiri">
                    <TD className="sticky left-0 z-10 bg-muted">Toplam</TD>
                    {sonuc.aylar.map((a) => <TD key={a} align="right"><Hucre kesin={sonuc.sutunToplamlari[a]?.kesinKurus ?? 0} tahmin={sonuc.sutunToplamlari[a]?.tahminKurus ?? 0} /></TD>)}
                    <TD align="right">{paraBicim(sonuc.genelToplamKurus)}</TD>
                  </TR>
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      ))}

      {planHata && <p role="alert" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text print:hidden">{planHata}</p>}

      {plan && (
        <section ref={planRef} aria-label={`${plan.daireId} ödeme planı`} data-testid="odeme-plani" data-daire={plan.daireId} className="scroll-mt-4">
          <Card>
            <CardContent className="grid gap-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="hidden text-sm print:block">{plan.siteAdi}</p>
                  <h2 className="text-lg font-semibold">Ödeme planı · Daire {plan.daireId}</h2>
                  <p className="text-sm text-muted-foreground">Hazırlanma tarihi: {tarihBicim(plan.uretimTarihi)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 print:hidden">
                  <ExcelGetirDugmesi getir={planExcel} testid="plan-excel" />
                  <Button type="button" variant="outline" size="sm" onClick={() => window.print()} data-testid="plan-yazdir"><Printer aria-hidden />Yazdır</Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setPlan(null)} data-testid="plan-kapat"><X aria-hidden />Kapat</Button>
                </div>
              </div>
              {plan.satirlar.length === 0 ? <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Bu daire için vadesi gelmemiş borç yok.</p> : (
                <Table>
                  <THead><TR className="hover:bg-transparent"><TH>Sıra</TH><TH>Vade</TH><TH>Kalem</TH><TH>Taksit</TH><TH>Durum</TH><TH align="right">Tutar</TH></TR></THead>
                  <TBody>
                    {plan.satirlar.map((s) => (
                      <TR key={s.sira} data-testid="plan-satir" data-kaynak={s.kaynak} className={s.kaynak === "TAHMIN" ? "italic text-muted-foreground" : ""}>
                        <TD>{s.sira}</TD><TD className="whitespace-nowrap">{tarihBicim(s.vade)}</TD><TD>{s.kaynakMetni || kalemAd(s.kalem)}{s.kararNo ? <span className="block text-xs text-muted-foreground">Karar no: {s.kararNo}</span> : null}</TD>
                        <TD>{s.taksitNo ? `${s.taksitNo}/${s.taksitSayisi}` : "—"}</TD>
                        <TD>{s.kaynak === "TAHMIN" ? <Badge className="border border-dashed border-border bg-card italic">Tahmin</Badge> : <Badge tone="primary">Vadesi gelmedi</Badge>}</TD>
                        <TD align="right" className="whitespace-nowrap">{paraBicim(s.tutarKurus)}</TD>
                      </TR>
                    ))}
                    <TR className="border-t-2 border-foreground/30 bg-muted/60 font-semibold hover:bg-muted/60"><TD colSpan={5}>Toplam</TD><TD align="right" data-testid="plan-toplam" data-kurus={plan.toplamKurus}>{paraBicim(plan.toplamKurus)}</TD></TR>
                  </TBody>
                </Table>
              )}
              <p className="text-xs text-muted-foreground">{plan.not}</p>
              <p className="text-sm print:hidden"><Link href={`/bakiye/${encodeURIComponent(plan.daireId)}`} className="font-medium text-primary hover:underline">{plan.daireId} güncel bakiyesine git</Link></p>
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
