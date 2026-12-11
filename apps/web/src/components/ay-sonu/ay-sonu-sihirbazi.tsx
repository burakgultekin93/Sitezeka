"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Download, Info, Pencil, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Pencere } from "@/components/ui/pencere";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { cn } from "@/lib/utils";
import { paraBicim, tarihBicim, yuzdeBicim } from "@/lib/format";
import { aciklamaDuzenle, type AySonuPaketi, type RaporOzeti } from "@/lib/veri/ay-sonu-actions";
import type { AyPaketiAciklamasi } from "@/lib/veri/ay-sonu-aciklama";
import { Receipt } from "lucide-react";

const ADIMLAR = ["Kontrol listesi", "Paket önizleme", "Açıklama metni", "Paketi indir"] as const;
const YT = /\{\{\s*([A-Za-z0-9_.]+)\s*\}\}/g;

/** Metindeki {{yer_tutucu}} parçalarını renkli çipe çevirir (çip gerçek değeri gösterir; üstüne gelince anahtarı). */
function RenkliMetin({ metin, degerler }: { metin: string; degerler: Record<string, string> }) {
  const parcalar: React.ReactNode[] = [];
  let son = 0, i = 0;
  for (const m of metin.matchAll(YT)) {
    if (m.index > son) parcalar.push(metin.slice(son, m.index));
    parcalar.push(<span key={i++} title={`{{${m[1]}}}`} data-testid="yer-tutucu" data-anahtar={m[1]} className="rounded bg-accent-soft px-1.5 py-0.5 font-medium text-accent">{degerler[m[1]!] ?? `{{${m[1]}}}`}</span>);
    son = m.index + m[0].length;
  }
  if (son < metin.length) parcalar.push(metin.slice(son));
  return <>{parcalar}</>;
}

function hucre(tur: string, v: string | number | null | undefined): React.ReactNode {
  if (v === null || v === undefined || v === "") return "";
  if (tur === "TUTAR" && typeof v === "number") return paraBicim(v);
  if (tur === "TARIH" && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return tarihBicim(v);
  if (tur === "YUZDE" && typeof v === "number") return yuzdeBicim(v);
  return String(v);
}
function RaporTablo({ r, ad }: { r: RaporOzeti; ad: string }) {
  const sag = (t: string) => t === "TUTAR" || t === "SAYI" || t === "YUZDE";
  const kalin = new Set(r.kalinSatirlar);
  return (
    <div className="max-h-96 overflow-auto rounded-lg border border-border">
      <table className="w-full min-w-[32rem] text-sm">
        <caption className="sr-only">{ad}</caption>
        <thead className="sticky top-0 bg-muted text-xs text-muted-foreground"><tr>{r.sutunlar.map((s) => <th key={s.anahtar} scope="col" className={cn("px-3 py-2 font-medium", sag(s.tur) ? "text-right" : "text-left")}>{s.ad}</th>)}</tr></thead>
        <tbody className="divide-y divide-border">
          {r.satirlar.map((x, i) => <tr key={i} className={kalin.has(i) ? "font-semibold" : ""}>{r.sutunlar.map((s) => <td key={s.anahtar} className={cn("px-3 py-1.5 tabular-nums", sag(s.tur) && "text-right")}>{hucre(s.tur, x[s.anahtar])}</td>)}</tr>)}
          {r.toplamlar && <tr className="bg-muted font-semibold">{r.sutunlar.map((s) => <td key={s.anahtar} className={cn("px-3 py-2 tabular-nums", sag(s.tur) && "text-right")}>{hucre(s.tur, r.toplamlar![s.anahtar])}</td>)}</tr>}
        </tbody>
      </table>
    </div>
  );
}

export function AySonuSihirbazi({ paket, aciklama: ilkAciklama, donemler, taslakUyarisi, kvkkUyarisi }: {
  paket: AySonuPaketi; aciklama: AyPaketiAciklamasi; donemler: { donem: string; ad: string }[]; taslakUyarisi: string; kvkkUyarisi: string;
}) {
  const router = useRouter();
  const [adim, setAdim] = React.useState(0);
  const [aciklama, setAciklama] = React.useState(ilkAciklama);
  const [duzenlendi, setDuzenlendi] = React.useState(false);
  const [onayli, setOnayli] = React.useState(false);
  const [sekme, setSekme] = React.useState("mizan");
  const k = paket.kapanis;

  // adım 3 düzenleme
  const [duzenle, setDuzenle] = React.useState(false);
  const [metin, setMetin] = React.useState("");
  const [hata, setHata] = React.useState<{ hata: string; ayrinti?: string[] } | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const alanRef = React.useRef<HTMLTextAreaElement>(null);
  const [eklenecek, setEklenecek] = React.useState("");
  const sablonMetni = (a: AyPaketiAciklamasi) => a.paragraflar.map((p) => p.sablon).join("\n\n");

  const duzenlemeyeGec = () => { setMetin(sablonMetni(aciklama)); setHata(null); setDuzenle(true); };
  const yerTutucuEkle = () => {
    if (!eklenecek) return;
    const el = alanRef.current, t = `{{${eklenecek}}}`;
    const bas = el?.selectionStart ?? metin.length, son = el?.selectionEnd ?? metin.length;
    setMetin(metin.slice(0, bas) + t + metin.slice(son));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(bas + t.length, bas + t.length); });
  };
  const kaydet = () => basla(async () => {
    setHata(null);
    const r = await aciklamaDuzenle(paket.donem, metin.split(/\n\s*\n/));
    if (!r.ok) return setHata({ hata: r.hata, ayrinti: r.ayrinti });
    setAciklama(r.aciklama); setDuzenlendi(true); setDuzenle(false); setOnayli(false);
  });

  // adım 4 indirme
  const [pencere, setPencere] = React.useState(false);
  const [okudum, setOkudum] = React.useState(false);
  const [indirHata, setIndirHata] = React.useState<string | null>(null);
  const [indirildi, setIndirildi] = React.useState(false);
  const indir = () => basla(async () => {
    setIndirHata(null);
    const w = window.open("", "_blank"); // tıklamayla aynı anda açılır (engelleyiciye takılmaz)
    try {
      const url = `/api/ay-sonu/${paket.donem}`;
      const yanit = duzenlendi
        ? await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ onay: true, sablon: aciklama.paragraflar.map((p) => p.sablon) }) })
        : await fetch(`${url}?onay=1`);
      if (!yanit.ok) { const j = (await yanit.json().catch(() => null)) as { hata?: string } | null; throw new Error(j?.hata ?? "Paket üretilemedi."); }
      const blob = new Blob([await yanit.text()], { type: "text/html;charset=utf-8" });
      const obje = URL.createObjectURL(blob);
      if (w) w.location.href = obje; else { const a = document.createElement("a"); a.href = obje; a.download = `ay-sonu-paketi-${paket.donem}.html`; a.click(); }
      setIndirildi(true); setPencere(false); setOkudum(false);
    } catch (e) {
      w?.close();
      setIndirHata(e instanceof Error ? e.message : "Paket üretilemedi.");
      setPencere(false);
    }
  });

  const ileri = () => setAdim((a) => Math.min(3, a + 1));
  const geri = () => setAdim((a) => Math.max(0, a - 1));
  const yerTutucular = Object.keys(paket.yerTutucular).sort();

  return (
    <div data-testid="ay-sonu-sihirbazi">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 print:hidden">
        <label className="grid gap-1 text-sm font-medium">Dönem
          <Select value={paket.donem} onChange={(e) => router.push(`/ay-sonu?donem=${e.target.value}`)} data-testid="ay-sonu-donem" className="min-w-44">{donemler.map((d) => <option key={d.donem} value={d.donem}>{d.ad}</option>)}</Select>
        </label>
        <p className="text-sm text-muted-foreground">{paket.siteAdi} · hesap tarihi {tarihBicim(paket.hesapTarihi)}</p>
      </div>

      <ol className="mb-6 grid gap-2 sm:grid-cols-4" aria-label="Adımlar" data-testid="ay-sonu-adimlar">
        {ADIMLAR.map((ad, i) => (
          <li key={ad}>
            <button type="button" onClick={() => setAdim(i)} aria-current={adim === i ? "step" : undefined} data-testid={`adim-${i + 1}`}
              className={cn("flex min-h-11 w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm", adim === i ? "border-primary bg-primary-soft font-semibold text-primary" : "border-border bg-card hover:bg-muted")}>
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-xs", adim === i ? "bg-primary text-primary-foreground" : "bg-muted")}>{i + 1}</span>{ad}
            </button>
          </li>
        ))}
      </ol>

      {adim === 0 && (
        <section aria-labelledby="a1" data-testid="adim-kontrol">
          <h2 id="a1" className="text-lg font-semibold">Dönemi kapatmadan önce kontrol edin</h2>
          <p className="mt-1 text-sm text-muted-foreground">Eksik bir şey varsa &quot;Çöz&quot; ile ilgili ekrana gidin. Eksik olsa da pakete devam edebilirsiniz; uyarılar paketin başına yazılır.</p>
          <ul className="mt-4 divide-y divide-border rounded-[var(--radius-card)] border border-border bg-card" data-testid="kontrol-listesi">
            {k.satirlar.map((s) => (
              <li key={s.anahtar} data-testid="kontrol-satir" data-anahtar={s.anahtar} data-durum={s.durum} className="flex flex-wrap items-center gap-3 p-4">
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", s.durum === "TAMAM" ? "bg-success-soft text-success-text" : "bg-warning-soft text-warning-text")}>
                  {s.durum === "TAMAM" ? <CheckCircle2 className="size-5" aria-hidden /> : <AlertTriangle className="size-5" aria-hidden />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{s.ad}</p>
                  <p className="text-sm text-muted-foreground">{s.aciklama}</p>
                </div>
                <span className="text-2xl font-semibold tabular-nums" data-testid="kontrol-sayi">{s.sayi}</span>
                <Badge tone={s.durum === "TAMAM" ? "success" : "warning"}>{s.durum === "TAMAM" ? "Tamam" : "Eksik var"}</Badge>
                {s.durum === "UYARI" && <a href={s.href} data-testid="kontrol-coz" className="inline-flex h-11 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium text-primary hover:bg-muted">Çöz <ArrowRight className="size-4" aria-hidden /></a>}
              </li>
            ))}
          </ul>
          {k.donemKilidi.kilitli && <p role="note" className="mt-3 flex items-start gap-2 text-sm text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />Bu dönem {k.donemKilidi.kilitTarihi ? tarihBicim(k.donemKilidi.kilitTarihi) : ""} tarihine kadar kilitli; kayıtlar değiştirilemez.</p>}
          {k.tamam
            ? <p role="status" data-testid="kontrol-ozet" className="mt-4 flex items-center gap-2 rounded-lg bg-success-soft px-4 py-3 text-sm text-success-text"><CheckCircle2 className="size-4" aria-hidden />Kontrol listesi temiz; paketi hazırlayabilirsiniz.</p>
            : <p role="status" data-testid="kontrol-ozet" className="mt-4 flex items-center gap-2 rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-text"><AlertTriangle className="size-4" aria-hidden />{k.uyariSayisi} başlıkta eksik var. İsterseniz yine de paketi hazırlayabilirsiniz; uyarılar pakette yazar.</p>}
        </section>
      )}

      {adim === 1 && (
        <section aria-labelledby="a2" data-testid="adim-onizleme">
          <h2 id="a2" className="text-lg font-semibold">Paketin içeriği</h2>
          <p className="mt-1 text-sm text-muted-foreground">Rakamlar muhasebe kayıtlarından gelir; burada değiştirilemez.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Card className="p-4"><p className="text-sm text-muted-foreground">Giren para (nakit)</p><p className="mt-1 text-xl"><Tutar kurus={paket.gelirGider.ozet.nakitGelir ?? 0} tur="alacak" className="text-xl font-semibold" /></p></Card>
            <Card className="p-4"><p className="text-sm text-muted-foreground">Çıkan para (nakit)</p><p className="mt-1 text-xl"><Tutar kurus={paket.gelirGider.ozet.nakitGider ?? 0} tur="notr" className="text-xl font-semibold" /></p></Card>
            <Card className="p-4"><p className="text-sm text-muted-foreground">Açık borç ({paket.borcluToplam.daireSayisi} daire)</p><p className="mt-1 text-xl"><Tutar kurus={paket.borcluToplam.toplamKurus} tur="borc" className="text-xl font-semibold" /></p></Card>
          </div>
          <div className="mt-5"><Tabs label="Paket bölümleri" value={sekme} onChange={setSekme} items={[{ value: "mizan", label: "Mizan" }, { value: "gelir", label: "Gelir-gider" }, { value: "borclu", label: "Borçlu listesi" }]} /></div>
          <div className="mt-3" role="tabpanel" aria-label="Seçili bölüm">
            {sekme === "mizan" && (
              <>
                <p data-testid="mizan-denge" className={cn("mb-3 flex items-center gap-2 text-sm font-medium", paket.mizanDengeli ? "text-success-text" : "text-warning-text")}>
                  {paket.mizanDengeli ? <CheckCircle2 className="size-4" aria-hidden /> : <AlertTriangle className="size-4" aria-hidden />}
                  Toplam borç {paraBicim(paket.mizan.ozet.toplamBorc ?? 0)} {paket.mizanDengeli ? "=" : "≠"} toplam alacak {paraBicim(paket.mizan.ozet.toplamAlacak ?? 0)}{paket.mizanDengeli ? " (dengeli)" : " (denge yok, muhasebe kayıtlarını kontrol edin)"}
                </p>
                <RaporTablo r={paket.mizan} ad="Mizan" />
              </>
            )}
            {sekme === "gelir" && <RaporTablo r={paket.gelirGider} ad="Gelir-gider tablosu" />}
            {sekme === "borclu" && (
              paket.borclular.length === 0
                ? <BosDurum ikon={Receipt} baslik="Borcu olan daire yok" aciklama="Bu dönem sonunda açık borcu bulunan daire görünmüyor." />
                : (
                  <>
                    <p role="note" className="mb-3 flex items-start gap-2 text-sm text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />{kvkkUyarisi}</p>
                    <div className="max-h-96 overflow-auto rounded-lg border border-border">
                      <table className="w-full min-w-[32rem] text-sm" data-testid="borclu-tablo">
                        <caption className="sr-only">Borçlu daireler</caption>
                        <thead className="sticky top-0 bg-muted text-xs text-muted-foreground"><tr><th scope="col" className="px-3 py-2 text-left font-medium">Daire</th><th scope="col" className="px-3 py-2 text-right font-medium">Anapara</th><th scope="col" className="px-3 py-2 text-right font-medium">Gecikme tazminatı</th><th scope="col" className="px-3 py-2 text-right font-medium">Toplam</th><th scope="col" className="px-3 py-2 text-right font-medium">Gecikme (gün)</th></tr></thead>
                        <tbody className="divide-y divide-border">
                          {paket.borclular.map((b) => <tr key={b.daire} data-testid="borclu-satir"><th scope="row" className="px-3 py-1.5 text-left font-semibold">{b.daire}</th><td className="px-3 py-1.5 text-right"><Tutar kurus={b.anaparaKurus} tur="borc" /></td><td className="px-3 py-1.5 text-right"><Tutar kurus={b.tazminatKurus} tur="borc" /></td><td className="px-3 py-1.5 text-right"><Tutar kurus={b.toplamKurus} tur="borc" className="font-semibold" /></td><td className="px-3 py-1.5 text-right tabular-nums">{b.gun}</td></tr>)}
                          <tr className="bg-muted font-semibold"><th scope="row" className="px-3 py-2 text-left">Toplam ({paket.borcluToplam.daireSayisi} daire)</th><td className="px-3 py-2 text-right"><Tutar kurus={paket.borcluToplam.anaparaKurus} tur="borc" /></td><td className="px-3 py-2 text-right"><Tutar kurus={paket.borcluToplam.tazminatKurus} tur="borc" /></td><td className="px-3 py-2 text-right"><Tutar kurus={paket.borcluToplam.toplamKurus} tur="borc" /></td><td /></tr>
                        </tbody>
                      </table>
                    </div>
                  </>
                )
            )}
          </div>
        </section>
      )}

      {adim === 2 && (
        <section aria-labelledby="a3" data-testid="adim-aciklama">
          <h2 id="a3" className="text-lg font-semibold">Yönetim kuruluna açıklama</h2>
          <Card className="mt-3 border-accent/40 bg-accent-soft/40 p-4 sm:p-5" data-testid="ai-karti">
            <div className="flex flex-wrap items-center gap-2">
              <span className="grid size-8 place-items-center rounded-full bg-accent text-white"><Sparkles className="size-4" aria-hidden /></span>
              <p className="font-semibold" data-testid="ai-notu">Bu açıklama yapay zekâ ile taslak hazırlanmıştır</p>
              {aciklama.demoModu && <Badge tone="accent" data-testid="demo-rozet">Hazır metin</Badge>}
              {duzenlendi && <Badge tone="primary" data-testid="duzenlendi-rozet">Sizin düzeltmeniz</Badge>}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Rakamların hepsi muhasebe kayıtlarından gelir; yapay zekâ rakam yazmaz. Okuyun, uygunsa Onayla deyin; değilse Düzelt ile değiştirin. Siz onaylamadan hiçbir şey kullanılmaz.</p>

            {!duzenle ? (
              <div className="mt-4 space-y-3 rounded-lg bg-card p-4 text-[0.95rem] leading-relaxed" data-testid="aciklama-metni">
                {aciklama.paragraflar.map((p, i) => (
                  <div key={i} data-testid="aciklama-paragraf">
                    <p><RenkliMetin metin={p.sablon} degerler={paket.yerTutucular} /></p>
                    <details className="mt-1 text-xs text-muted-foreground"><summary className="cursor-pointer select-none py-1">Neden böyle yazıldı?</summary>Bu paragraftaki rakamlar şuradan alındı: {p.dayanak.length ? p.dayanak.join(", ") : "dayanak yok"}.</details>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-lg bg-card p-4" data-testid="aciklama-duzenle">
                <label className="grid gap-1 text-sm font-medium">Metin (paragrafları boş satırla ayırın)
                  <textarea ref={alanRef} value={metin} onChange={(e) => setMetin(e.target.value)} rows={12} data-testid="aciklama-alan" className="w-full rounded-lg border border-border bg-card p-3 text-sm leading-relaxed" />
                </label>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <label className="grid gap-1 text-sm font-medium">Rakam eklemek için yer tutucu seçin
                    <Select value={eklenecek} onChange={(e) => setEklenecek(e.target.value)} data-testid="yer-tutucu-sec" className="min-w-64"><option value="">Seçin…</option>{yerTutucular.map((y) => <option key={y} value={y}>{`{{${y}}} = ${paket.yerTutucular[y]}`}</option>)}</Select>
                  </label>
                  <Button type="button" variant="outline" onClick={yerTutucuEkle} disabled={!eklenecek}>Metne ekle</Button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Tutar, sayı ya da yüzdeyi elle yazmayın; <span className="rounded bg-accent-soft px-1 text-accent">{"{{…}}"}</span> yer tutucusu kullanın. Yer tutucular kaydedince gerçek değerle dolar.</p>
                {hata && (
                  <div role="alert" data-testid="aciklama-hata" className="mt-3 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text">
                    <p className="flex items-start gap-2 font-semibold"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata.hata}</p>
                    {hata.ayrinti && <ul className="mt-1 list-disc pl-6">{hata.ayrinti.map((a, i) => <li key={i}>{a}</li>)}</ul>}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-2"><Button onClick={kaydet} disabled={bekliyor} data-testid="aciklama-kaydet">{bekliyor ? "Denetleniyor…" : "Kaydet"}</Button><Button variant="ghost" onClick={() => { setDuzenle(false); setHata(null); }}>Vazgeç</Button></div>
              </div>
            )}
            {aciklama.uyarilar.length > 0 && <ul className="mt-3 list-disc pl-5 text-xs text-muted-foreground" data-testid="aciklama-uyarilar">{aciklama.uyarilar.map((u, i) => <li key={i}>{u}</li>)}</ul>}
            {!duzenle && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => { setOnayli(true); setAdim(3); }} data-testid="aciklama-onayla"><CheckCircle2 /> Onayla</Button>
                <Button variant="outline" onClick={duzenlemeyeGec} data-testid="aciklama-duzelt"><Pencil /> Düzelt</Button>
              </div>
            )}
          </Card>
        </section>
      )}

      {adim === 3 && (
        <section aria-labelledby="a4" data-testid="adim-indir">
          <h2 id="a4" className="text-lg font-semibold">Paketi indirin</h2>
          <p className="mt-1 text-sm text-muted-foreground">Paket yazdırılabilir bir sayfa olarak açılır; tarayıcıdan yazdırın ya da PDF olarak kaydedin. Hiçbir muhasebe kaydı oluşmaz, hiçbir şey otomatik gönderilmez.</p>
          {!k.tamam && (
            <p role="alert" data-testid="indir-uyari" className="mt-4 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span><strong>{k.uyariSayisi} başlıkta eksik var</strong> ({k.satirlar.filter((s) => s.durum === "UYARI").map((s) => `${s.ad}: ${s.sayi}`).join("; ")}). Yine de indirebilirsiniz; bu uyarılar paketin başına yazılır.</span>
            </p>
          )}
          {!onayli && <p role="note" className="mt-3 text-sm text-muted-foreground">Açıklama metnini henüz onaylamadınız. İsterseniz önce <button type="button" className="font-medium text-primary underline" onClick={() => setAdim(2)}>metne dönüp</button> onaylayabilirsiniz.</p>}
          {indirHata && <p role="alert" data-testid="indir-hata" className="mt-3 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text">{indirHata}</p>}
          {indirildi && <p role="status" data-testid="indir-tamam" className="mt-3 flex items-center gap-2 rounded-lg bg-success-soft px-4 py-3 text-sm text-success-text"><CheckCircle2 className="size-4" aria-hidden />Paket yeni sekmede açıldı ve indirme kaydı tutuldu. Yazdırmak için sekmede Ctrl+P (PDF olarak kaydedebilirsiniz).</p>}
          <Button className="mt-4" onClick={() => { setIndirHata(null); setPencere(true); }} data-testid="paketi-indir"><Download /> Paketi indir</Button>
        </section>
      )}

      <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-border pt-4 print:hidden">
        <Button variant="ghost" onClick={geri} disabled={adim === 0}><ArrowLeft /> Geri</Button>
        {adim < 2 && <Button onClick={ileri} data-testid="adim-ileri">{adim === 0 && !k.tamam ? "Yine de devam et" : "Devam"} <ArrowRight /></Button>}
      </div>

      <Pencere acik={pencere} kapat={() => { setPencere(false); setOkudum(false); }} baslik="Paketi indirmeden önce onaylayın" testid="indir-pencere">
        <p className="mt-2 text-sm">{taslakUyarisi}</p>
        <p className="mt-2 text-sm text-muted-foreground">{kvkkUyarisi}</p>
        {!k.tamam && <p className="mt-2 text-sm text-warning-text">Kontrol listesinde {k.uyariSayisi} başlıkta eksik var; pakette uyarı olarak yazılır.</p>}
        <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-5" checked={okudum} onChange={(e) => setOkudum(e.target.checked)} data-testid="indir-okudum" />Paketin taslak olduğunu, sunumun benim sorumluluğumda olduğunu anlıyorum.</label>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => { setPencere(false); setOkudum(false); }}>Vazgeç</Button><Button onClick={indir} disabled={!okudum || bekliyor} data-testid="indir-onayla"><Download /> Onayla ve indir</Button></div>
      </Pencere>
    </div>
  );
}
