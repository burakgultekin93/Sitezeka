"use client";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertTriangle, CalendarClock, CheckCircle2, Info, Send, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { tarihBicim } from "@/lib/format";
import { iletisimGonderSimule, iletisimOnizle, iletisimZamanla } from "@/lib/veri/iletisim-actions";
import type { GonderimSonuc, KitleFiltre, Onizleme, SablonKaydi, SablonSecimi } from "@/lib/veri/iletisim";
import { kitleAdlari, PARAMETRELER } from "./ortak";
import { useBirim } from "@/components/birim-baglam";

type Kanal = "SMS" | "EPOSTA";
type KitleTur = KitleFiltre["tur"];
const DILIMLER = [{ k: "0-30", ad: "0-30 gün" }, { k: "31-60", ad: "31-60 gün" }, { k: "61-90", ad: "61-90 gün" }, { k: "90+", ad: "90 gün üzeri" }] as const;
const BLOKLAR = ["A", "B", "C"];
/** UY-1: ?alicilar=kisiId.ROL,kisiId.ROL (Üye listesinden). Geçersiz parçalar atılır; en çok 300 kişi. */
export function seciliKisileriCoz(s: string | undefined): { kisiId: string; rol: "MALIK" | "KIRACI" }[] {
  return (s ?? "").split(",").map((p) => /^([\w-]{1,64})\.(MALIK|KIRACI)$/.exec(p.trim())).filter((m): m is RegExpExecArray => !!m).slice(0, 300).map((m) => ({ kisiId: m[1]!, rol: m[2] as "MALIK" | "KIRACI" }));
}
const KITLE_SIRASI: KitleTur[] = ["TUMU", "BORCLULAR", "YAS_DILIMI", "KIRACILAR", "MALIKLER", "BLOK", "KIRACI_BORCLU_MALIKLER"];
const SERBEST = "SERBEST";
const alan = "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm placeholder:text-muted-foreground";

const sablonMetni = (s: SablonKaydi | undefined, kanal: Kanal) => (!s ? "" : kanal === "SMS" ? s.sms : (s.epostaGovde ?? s.sms));

export function YeniMesaj({ sablonlar, ilk, krediKalan, gidenKutusunaGit }: {
  sablonlar: SablonKaydi[]; ilk: { kitle?: string; sablon?: string; metin?: string; alicilar?: string }; krediKalan: number; gidenKutusunaGit: () => void;
}) {
  const b = useBirim();
  const KITLE_ADI = kitleAdlari(b);
  const router = useRouter();
  const ilkSablon = ilk.metin ? SERBEST : (sablonlar.find((s) => s.kod === ilk.sablon)?.kod ?? (ilk.kitle === "SECILI" ? "GENEL_DUYURU" : "BORC_NAZIK"));
  const ilkS = sablonlar.find((s) => s.kod === ilkSablon);
  const [kanal, setKanal] = React.useState<Kanal>("SMS");
  const [sablonKod, setSablonKod] = React.useState(ilkSablon);
  const [metin, setMetin] = React.useState(ilk.metin ?? sablonMetni(ilkS, "SMS"));
  const [konu, setKonu] = React.useState(ilkS?.epostaKonu ?? "Duyuru");
  const [kitleTur, setKitleTur] = React.useState<KitleTur>(ilk.kitle === "SECILI" && seciliKisileriCoz(ilk.alicilar).length > 0 ? "SECILI" : (KITLE_SIRASI as string[]).includes(ilk.kitle ?? "") ? (ilk.kitle as KitleTur) : ilk.kitle === "borclular" ? "BORCLULAR" : (ilkS?.varsayilanKitle.tur ?? "TUMU"));
  const seciliKisiler = React.useMemo(() => seciliKisileriCoz(ilk.alicilar), [ilk.alicilar]);
  const [bloklar, setBloklar] = React.useState<string[]>(["A"]);
  const [dilimler, setDilimler] = React.useState<string[]>(["61-90"]);
  const [minBorc, setMinBorc] = React.useState("");
  const [birlestir, setBirlestir] = React.useState(true);
  const [sadelestir, setSadelestir] = React.useState(true);
  const [tarih, setTarih] = React.useState("");
  const [gerekce, setGerekce] = React.useState("");
  const [on, setOn] = React.useState<Onizleme | null>(null);
  const [onHata, setOnHata] = React.useState<string | null>(null);
  const [yuk, setYuk] = React.useState(false);
  const [sonuc, setSonuc] = React.useState<GonderimSonuc | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [gonderiyor, basla] = React.useTransition();
  const ta = React.useRef<HTMLTextAreaElement>(null);

  const secili = sablonlar.find((s) => s.kod === sablonKod);
  const serbest = sablonKod === SERBEST || (secili !== undefined && metin !== sablonMetni(secili, kanal)) || (secili !== undefined && kanal === "EPOSTA" && konu !== (secili.epostaKonu ?? konu));

  const kitle = React.useMemo<KitleFiltre>(() => {
    switch (kitleTur) {
      case "SECILI": return { tur: "SECILI", kisiler: seciliKisiler };
      case "BLOK": return { tur: "BLOK", bloklar };
      case "BORCLULAR": { const t = Number(minBorc.replace(",", ".")); return { tur: "BORCLULAR", ...(t > 0 ? { minBorcKurus: Math.round(t * 100) } : {}) }; }
      case "YAS_DILIMI": return { tur: "YAS_DILIMI", dilimler: dilimler as never };
      default: return { tur: kitleTur } as KitleFiltre;
    }
  }, [kitleTur, bloklar, dilimler, minBorc, seciliKisiler]);
  const sablonSecimi = React.useMemo<SablonSecimi>(() => (serbest ? { govde: metin, konu: kanal === "EPOSTA" ? konu : undefined, ad: secili?.ad ?? "Serbest metin" } : { kod: sablonKod }), [serbest, metin, konu, kanal, secili?.ad, sablonKod]);
  const secenek = { sadelestir: kanal === "SMS" ? sadelestir : false, ...(gerekce.trim() ? { yasakliOverrideGerekce: gerekce.trim() } : {}) };
  const hazir = metin.trim().length > 0 && (kitleTur !== "BLOK" || bloklar.length > 0) && (kitleTur !== "YAS_DILIMI" || dilimler.length > 0);

  // Otomatik önizleme (her değişiklikte, kısa gecikmeyle); veritabanına hiçbir şey yazılmaz.
  const sira = React.useRef(0);
  React.useEffect(() => {
    setSonuc(null);
    if (!hazir) { setOn(null); setOnHata(null); return; }
    const n = ++sira.current;
    setYuk(true);
    const t = setTimeout(async () => {
      const r = await iletisimOnizle({ kitle, birlestir }, sablonSecimi, kanal, { sadelestir: kanal === "SMS" ? sadelestir : false });
      if (n !== sira.current) return;
      setYuk(false);
      if (r.ok) { setOn(r.onizleme); setOnHata(null); } else { setOn(null); setOnHata(r.hata); }
    }, 350);
    return () => clearTimeout(t);
  }, [kitle, birlestir, sablonSecimi, kanal, sadelestir, hazir]);

  function sablonDegis(kod: string) {
    setSablonKod(kod);
    const s = sablonlar.find((x) => x.kod === kod);
    if (s) { setMetin(sablonMetni(s, kanal)); setKonu(s.epostaKonu ?? "Duyuru"); if (kitleTur !== "SECILI") setKitleTur(s.varsayilanKitle.tur); }
    else setMetin("");
  }
  function kanalDegis(k: Kanal) {
    setKanal(k);
    if (secili && !serbest) setMetin(sablonMetni(secili, k));
  }
  function cipEkle(p: string) {
    const e = ta.current; const ek = `{${p}}`;
    const b = e?.selectionStart ?? metin.length, s = e?.selectionEnd ?? metin.length;
    setMetin(metin.slice(0, b) + ek + metin.slice(s));
    requestAnimationFrame(() => { e?.focus(); e?.setSelectionRange(b + ek.length, b + ek.length); });
  }
  const gec = (a: string[], k: string) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]);

  const riskli = (on?.yasakliIfadeler.length ?? 0) > 0;
  const gerekceEksik = riskli && !gerekce.trim();
  const engel = !on || on.toplamAlici === 0 || !on.krediYeterli || gerekceEksik || yuk;

  function gonder(zamanla: boolean) {
    basla(async () => {
      setHata(null);
      const r = zamanla ? await iletisimZamanla({ kitle, birlestir }, sablonSecimi, kanal, tarih, secenek) : await iletisimGonderSimule({ kitle, birlestir }, sablonSecimi, kanal, secenek);
      if (!r.ok) { setHata(r.hata); return; }
      setSonuc(r.sonuc);
      sonraYenile(router);
    });
  }

  if (sonuc) {
    const zam = sonuc.durum === "ZAMANLANDI";
    return (
      <div role="status" data-testid="gonderim-sonuc" className="rounded-[var(--radius-card)] border border-success/40 bg-success-soft p-5">
        <p className="flex items-center gap-2 font-semibold text-success-text"><CheckCircle2 className="size-5" aria-hidden />
          {zam ? `Zamanlandı: ${sonuc.aliciSayisi} alıcı, ${tarihBicim(sonuc.zamanlama ?? tarih)} tarihinde simüle edilecek.` : `Simüle edildi: ${sonuc.aliciSayisi} alıcı.`}
        </p>
        <p className="mt-1 text-sm">Mesajlar gerçekten gönderilmedi; simülasyondur. {zam ? "Kredi, simülasyon günü düşer." : <>Düşen kredi: <strong data-testid="kredi-dusen">{sonuc.krediDusen}</strong>. Kalan SMS kredisi: <strong data-testid="kredi-kalan">{sonuc.krediKalan}</strong>.</>}
          {sonuc.atlananSayisi > 0 && ` ${sonuc.atlananSayisi} kişi atlandı (telefon/e-posta yok ya da iletişim izni yok).`}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={gidenKutusunaGit}>Giden kutusunu aç</Button>
          <Button variant="ghost" onClick={() => setSonuc(null)}>Yeni mesaj hazırla</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-4">
        <Card>
          <CardHeader><CardTitle>1. Mesaj</CardTitle><CardDescription>Hazır şablonu seçin ya da kendi metninizi yazın.</CardDescription></CardHeader>
          <CardContent className="grid gap-4">
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Kanal</legend>
              <div className="flex gap-2" role="radiogroup" aria-label="Kanal">
                {([["SMS", "SMS"], ["EPOSTA", "E-posta"]] as const).map(([k, ad]) => (
                  <Button key={k} type="button" variant={kanal === k ? "default" : "outline"} role="radio" aria-checked={kanal === k} data-testid={`kanal-${k}`} onClick={() => kanalDegis(k)}>{ad}</Button>
                ))}
              </div>
            </fieldset>
            <label className="grid gap-1.5 text-sm font-medium">Şablon
              <Select value={sablonKod} onChange={(e) => sablonDegis(e.target.value)} data-testid="sablon-sec">
                {sablonlar.map((s) => <option key={s.kod} value={s.kod}>{s.ad}</option>)}
                <option value={SERBEST}>Serbest metin (boş başla)</option>
              </Select>
            </label>
            {secili?.hukuki && <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning-text"><ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />Hukuki içerikli şablon: gönderimden önce metni gözden geçirin. Bu metin genel bilgilendirme amaçlıdır; somut durumunuz için hukuki destek alın.</p>}
            {kanal === "EPOSTA" && <label className="grid gap-1.5 text-sm font-medium">Konu<Input value={konu} onChange={(e) => setKonu(e.target.value)} /></label>}
            <div>
              <label htmlFor="mesaj-metni" className="mb-1.5 block text-sm font-medium">Mesaj metni</label>
              <textarea id="mesaj-metni" ref={ta} data-testid="mesaj-metni" rows={kanal === "SMS" ? 5 : 9} value={metin} onChange={(e) => setMetin(e.target.value)} className={alan} placeholder="Mesajınızı yazın; kişiye özel bilgi için aşağıdaki düğmeleri kullanın." />
              <p className="mt-2 text-xs text-muted-foreground">Kişiye özel bilgi ekle (tıklayınca imlecin olduğu yere eklenir):</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5" data-testid="parametre-cipleri">
                {PARAMETRELER.map((p) => (
                  <button key={p} type="button" onClick={() => cipEkle(p)} className="min-h-9 rounded-full border border-border bg-muted px-3 text-xs font-medium hover:bg-primary-soft hover:text-primary">{`{${p}}`}</button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>2. Kime gidecek</CardTitle><CardDescription>Her kişi yalnız kendi {b.kucukTekil} bilgisini görür.</CardDescription></CardHeader>
          <CardContent className="grid gap-4">
            <label className="grid gap-1.5 text-sm font-medium">Kitle
              <Select value={kitleTur} onChange={(e) => setKitleTur(e.target.value as KitleTur)} data-testid="kitle-sec">
                {(seciliKisiler.length > 0 ? ["SECILI" as KitleTur, ...KITLE_SIRASI] : KITLE_SIRASI).map((k) => <option key={k} value={k}>{k === "SECILI" ? `${KITLE_ADI[k]} (${seciliKisiler.length})` : KITLE_ADI[k]}</option>)}
              </Select>
            </label>
            {kitleTur === "SECILI" && <p className="rounded-lg bg-primary-soft px-3 py-2 text-sm" data-testid="secili-kisiler-not">Üye listesinden seçtiğiniz {seciliKisiler.length} kişiye gidecek. Yalnız şu an malik ya da kiracı olanlar alıcı olur; telefonu olmayanlar atlanır. SMS metninde tutar ve borç yazılmaz.</p>}
            {kitleTur === "BLOK" && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Bloklar">
                {BLOKLAR.map((b) => <label key={b} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm"><input type="checkbox" className="size-4" checked={bloklar.includes(b)} onChange={() => setBloklar(gec(bloklar, b))} />{b} Blok</label>)}
              </div>
            )}
            {kitleTur === "YAS_DILIMI" && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Gecikme dilimleri">
                {DILIMLER.map((d) => <label key={d.k} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm"><input type="checkbox" className="size-4" checked={dilimler.includes(d.k)} onChange={() => setDilimler(gec(dilimler, d.k))} />{d.ad}</label>)}
              </div>
            )}
            {kitleTur === "BORCLULAR" && <label className="grid gap-1.5 text-sm font-medium">En az borç (isteğe bağlı, ₺)<Input inputMode="decimal" value={minBorc} onChange={(e) => setMinBorc(e.target.value)} placeholder="ör. 500" className="max-w-40" /></label>}
            <label className="flex min-h-11 items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-4" checked={birlestir} onChange={(e) => setBirlestir(e.target.checked)} data-testid="birlestir" />
              <span><strong className="font-medium">Aynı kişiye giden mesajları birleştir</strong><br /><span className="text-muted-foreground">Birden fazla {b.kucukTekil} olan kişiye tek mesaj gider; tutarlar toplanır.</span></span></label>
            {kanal === "SMS" && <label className="flex min-h-11 items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-4" checked={sadelestir} onChange={(e) => setSadelestir(e.target.checked)} data-testid="sadelestir" />
              <span><strong className="font-medium">Türkçe karakterleri sadeleştir (tek SMS)</strong><br /><span className="text-muted-foreground">ş, ğ, ı gibi harfler SMS&apos;i kısaltır (70 karakter); sadeleştirince 160 karakter tek SMS sayılır.</span></span></label>}
          </CardContent>
        </Card>
      </div>

      <div className="grid content-start gap-4">
        <Card data-testid="onizleme">
          <CardHeader><CardTitle>3. Önizleme</CardTitle><CardDescription>İlk üç alıcının gerçek metni. Henüz hiçbir şey gönderilmedi.</CardDescription></CardHeader>
          <CardContent className="grid gap-3" aria-live="polite">
            {!hazir && <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Mesaj metnini yazın; önizleme burada görünecek.</p>}
            {hazir && yuk && !on && <div role="status" aria-label="Önizleme hazırlanıyor" className="h-40 animate-pulse rounded-lg bg-muted" />}
            {onHata && <p role="alert" className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">{onHata}</p>}
            {on && (
              <div className={yuk ? "grid gap-3 opacity-60" : "grid gap-3"}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-primary-soft px-3 py-2 text-sm">
                  <span><strong data-testid="onizleme-alici" className="tabular-nums">{on.toplamAlici}</strong> alıcı</span>
                  {kanal === "SMS" && <span>Düşecek kredi: <strong data-testid="onizleme-kredi" className="tabular-nums">{on.smsAdedi}</strong> SMS</span>}
                  {kanal === "SMS" && <span className="text-muted-foreground">Kredi: {on.krediMevcut} → {on.krediSonra}</span>}
                  {on.birlestirilen > 0 && <Badge tone="primary">{on.birlestirilen} kişide mesajlar birleşti</Badge>}
                </div>
                <p className="flex items-start gap-2 text-xs text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /><span><strong>Neden bu kişiler?</strong> {on.neden}</span></p>
                {on.ornekler.length === 0 && <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm">Bu kitleye uyan kimse yok. Kitleyi değiştirin.</p>}
                <ul className="grid gap-2">
                  {on.ornekler.map((o, i) => (
                    <li key={i} className="rounded-lg border border-border p-3 text-sm" data-testid="onizleme-ornek">
                      <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span><strong className="text-foreground">{o.ad}</strong> · {o.daire} · {o.hedef}</span>
                        {kanal === "SMS" && <span className="tabular-nums">{o.karakter} karakter · {o.parca} SMS{o.kodlama === "UCS2" ? " · Türkçe karakterli" : ""}</span>}</p>
                      {o.konu && <p className="mt-1 font-medium">{o.konu}</p>}
                      <p className="mt-1 whitespace-pre-wrap">{o.metin}</p>
                    </li>
                  ))}
                </ul>
                {on.atlananlar.length > 0 && (
                  <details className="rounded-lg border border-border p-3 text-sm" data-testid="atlananlar"><summary className="cursor-pointer font-medium">{on.atlananlar.length} kişi atlanacak</summary>
                    <ul className="mt-2 list-disc pl-5 text-muted-foreground">{on.atlananlar.map((a, i) => <li key={i}>{a.ad} ({a.daireler.join(", ")}): {a.neden}</li>)}</ul></details>
                )}
                {on.uyarilar.map((u, i) => <p key={i} className="flex items-start gap-2 text-xs text-warning-text"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{u}</p>)}
                {riskli && (
                  <div role="alert" className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm" data-testid="yasakli-uyari">
                    <p className="flex items-center gap-2 font-medium text-warning-text"><ShieldAlert className="size-4" aria-hidden />Metinde riskli ifade var</p>
                    <ul className="mt-1 list-disc pl-5 text-xs">{on.yasakliIfadeler.map((u, i) => <li key={i}>&quot;{u.ifade}&quot;: {u.neden}</li>)}</ul>
                    <label className="mt-2 grid gap-1 text-xs font-medium">Yine de göndermek için gerekçe yazın<Input value={gerekce} onChange={(e) => setGerekce(e.target.value)} placeholder="Gerekçe (kayda geçer)" /></label>
                  </div>
                )}
                {!on.krediYeterli && <p role="alert" className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text" data-testid="kredi-yetersiz">SMS kredisi yetersiz: {on.eksikKredi} SMS eksik. Kredi yüklemek pilot dönemde ücretlidir.</p>}
                <p className="text-xs text-muted-foreground">Yalnız muhataba gider; ortak alanda ya da grupta paylaşmayın. Tutarlar bilgilendirme amaçlıdır.</p>
              </div>
            )}
            <div className="mt-1 grid gap-3 border-t border-border pt-3">
              {hata && <p role="alert" className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text" data-testid="gonderim-hata">{hata}</p>}
              <label className="grid gap-1.5 text-sm font-medium">İleri tarihli simülasyon (isteğe bağlı)<TarihAlani value={tarih} onChange={(e) => setTarih(e.target.value)} className="max-w-48" data-testid="zamanla-tarih" /></label>
              <div className="flex flex-wrap gap-2">
                <Button disabled={engel || gonderiyor} onClick={() => gonder(false)} data-testid="simule-et"><Send aria-hidden />Simüle et</Button>
                <Button variant="outline" disabled={engel || gonderiyor || !tarih} onClick={() => gonder(true)} data-testid="zamanla"><CalendarClock aria-hidden />Zamanla</Button>
              </div>
              <p className="text-xs text-muted-foreground">SMS kredisi: {krediKalan}. Siz düğmeye basmadan hiçbir mesaj işleme alınmaz.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
