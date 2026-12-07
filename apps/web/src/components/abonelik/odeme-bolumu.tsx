"use client";
import * as React from "react";
import { Check, CheckCircle2, Copy, Landmark, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { cn } from "@/lib/utils";
import { paraBicim } from "@/lib/format";
import { odemeBildir } from "@/lib/veri/abonelik-odeme-actions";
import type { AbonelikEkrani, Donem } from "@/lib/veri/abonelik-odeme";

const DESTEK = "support@dokuyonetim.com";
const ETIKET: Record<Donem, string> = { AYLIK: "Aylık", YILLIK: "Yıllık" };

function Kopyala({ deger, etiket }: { deger: string; etiket: string }) {
  const [ok, setOk] = React.useState(false);
  return (
    <button type="button" aria-label={`${etiket} kopyala`} onClick={async () => { try { await navigator.clipboard.writeText(deger); setOk(true); setTimeout(() => setOk(false), 1800); } catch { /* panoya erişim yok: kullanıcı elle seçer */ } }}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
      {ok ? <Check className="size-4 text-success-text" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span className="sr-only" aria-live="polite">{ok ? "Kopyalandı" : ""}</span>
    </button>
  );
}

function BilgiSatiri({ ad, deger, kopya, testid }: { ad: string; deger: string; kopya?: boolean; testid?: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border py-1 last:border-0">
      <div className="min-w-0"><dt className="text-xs text-muted-foreground">{ad}</dt><dd className="break-all font-medium tabular-nums" data-testid={testid}>{deger}</dd></div>
      {kopya && <Kopyala deger={deger.replace(/\s+/g, "")} etiket={ad} />}
    </div>
  );
}

export function OdemeBolumu({ e }: { e: AbonelikEkrani }) {
  const [donem, setDonem] = React.useState<Donem>(e.secilenDonem);
  const [tarih, setTarih] = React.useState("");
  const [dekont, setDekont] = React.useState("");
  const [bekliyor, basla] = React.useTransition();
  const [sonuc, setSonuc] = React.useState<{ ok: boolean; mesaj: string } | null>(null);
  const [gonderildi, setGonderildi] = React.useState<{ tutarKurus: number } | null>(null);
  const t = e.tutarlar?.[donem] ?? null;
  const bekleyen = e.bekleyen ?? (gonderildi ? { tutarKurus: gonderildi.tutarKurus, havaleTarihi: tarih || null, bildirimTarihi: "" } : null);

  const gonder = (ev: React.FormEvent) => {
    ev.preventDefault();
    setSonuc(null);
    if (!tarih) { setSonuc({ ok: false, mesaj: "Havale tarihini girin (gg.aa.yyyy)." }); return; }
    basla(async () => {
      const r = await odemeBildir({ donem, havaleTarihi: tarih, dekontNo: dekont });
      if (r.ok) setGonderildi({ tutarKurus: r.tutarKurus });
      else setSonuc({ ok: false, mesaj: r.hata });
    });
  };

  if (!e.tutarlar || !t) {
    return (
      <Card><CardHeader><CardTitle>Plan ve ödeme</CardTitle></CardHeader>
        <CardContent><p className="text-sm">Fiyat bilgisi şu an gösterilemiyor. Teklif ve ödeme bilgisi için <a className="font-medium text-primary underline" href={`mailto:${DESTEK}`}>{DESTEK}</a> adresine yazın.</p></CardContent></Card>
    );
  }

  return (
    <>
      <Card data-testid="plan-secimi">
        <CardHeader>
          <CardTitle>Plan seçin</CardTitle>
          <CardDescription>Sitenizde <strong data-testid="daire-sayisi">{e.daireSayisi}</strong> daire var; fiyat daire sayısına göre hesaplanır.{e.faturaDaire !== e.daireSayisi && <> <span data-testid="fatura-daire">Faturalanan daire: {e.faturaDaire}</span>.</>} Tutarlar KDV hariç gösterilir, KDV ayrı satırdadır.</CardDescription>
        </CardHeader>
        <CardContent>
          <div role="radiogroup" aria-label="Ödeme planı" className="grid gap-3 sm:grid-cols-2">
            {(["AYLIK", "YILLIK"] as const).map((d) => {
              const x = e.tutarlar![d];
              const secili = donem === d;
              return (
                <label key={d} className={cn("flex min-h-11 cursor-pointer flex-col gap-1 rounded-xl border p-4 transition-colors focus-within:ring-2 focus-within:ring-primary", secili ? "border-primary bg-primary-soft" : "border-border bg-card hover:bg-muted")}>
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <input type="radio" name="donem" value={d} checked={secili} onChange={() => setDonem(d)} className="size-5 accent-[var(--color-primary)]" data-testid={`plan-${d.toLowerCase()}`} />
                    {ETIKET[d]} plan
                  </span>
                  {x.indirimKurus > 0 && <span className="text-sm text-muted-foreground tabular-nums line-through" data-testid={`liste-${d.toLowerCase()}`}>{paraBicim(x.listeKurus)}</span>}
                  <span className="text-2xl font-semibold tabular-nums tracking-tight" data-testid={`tutar-${d.toLowerCase()}-haric`}>{paraBicim(x.kdvHaricKurus)}</span>
                  <span className="text-xs text-muted-foreground">{d === "AYLIK" ? "her ay · KDV hariç" : `yıl başına · KDV hariç · aylık karşılığı ${paraBicim(x.aylikEsdegerKurus)}`}</span>
                  {x.tabanUygulandi && <span className="text-xs text-muted-foreground">Asgari aylık tutar uygulandı.</span>}
                </label>
              );
            })}
          </div>
          <dl className="mt-4 rounded-xl border border-border p-4 text-sm" aria-label="Ödenecek tutar">
            {t.kilitli && <div className="py-1 text-xs text-muted-foreground" data-testid="ozet-fiyat-kilitli">Size özel sabitlenmiş fiyat</div>}
            {t.indirimKurus > 0 && <div className="flex justify-between gap-3 py-1"><dt>{ETIKET[donem]} plan liste fiyatı</dt><dd className="tabular-nums line-through" data-testid="ozet-liste">{paraBicim(t.listeKurus)}</dd></div>}
            {t.indirimKurus > 0 && <div className="flex justify-between gap-3 py-1 text-success-text"><dt>İndirim{t.indirimAciklama ? ` (${t.indirimAciklama})` : ""}</dt><dd className="tabular-nums" data-testid="ozet-indirim">-{paraBicim(t.indirimKurus)}</dd></div>}
            <div className="flex justify-between gap-3 py-1"><dt>{ETIKET[donem]} plan (KDV hariç)</dt><dd className="tabular-nums" data-testid="ozet-haric">{paraBicim(t.kdvHaricKurus)}</dd></div>
            <div className="flex justify-between gap-3 py-1"><dt>KDV (%{e.kdvOrani})</dt><dd className="tabular-nums" data-testid="ozet-kdv">{paraBicim(t.kdvKurus)}</dd></div>
            <div className="mt-1 flex justify-between gap-3 border-t border-border pt-2 text-base font-semibold"><dt>Ödenecek toplam</dt><dd className="tabular-nums" data-testid="ozet-toplam">{paraBicim(t.kdvDahilKurus)}</dd></div>
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">İstediğiniz zaman iptal edebilirsiniz; yıllık planda kullanılan süre aylık fiyattan hesaplanır, yalnız indirim tutarı düşülür.</p>
        </CardContent>
      </Card>

      <Card data-testid="havale-bilgisi">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Landmark className="size-5 text-primary" aria-hidden />Havale / EFT ile ödeme</CardTitle>
          <CardDescription>Tutarı aşağıdaki hesaba gönderin, açıklamaya kodu yazın. Sonra &quot;Ödemeyi yaptım&quot; ile bize bildirin.</CardDescription>
        </CardHeader>
        <CardContent>
          {e.odeme.hazir ? (
            <dl>
              <BilgiSatiri ad="Alıcı" deger={e.odeme.alici} />
              <BilgiSatiri ad="IBAN" deger={e.odeme.iban.replace(/(.{4})/g, "$1 ").trim()} kopya testid="iban" />
              <BilgiSatiri ad="Açıklama kodu (havale açıklamasına yazın)" deger={e.aciklamaKodu} kopya testid="aciklama-kodu" />
              <BilgiSatiri ad="Tutar (KDV dahil)" deger={paraBicim(t.kdvDahilKurus)} />
            </dl>
          ) : (
            <div className="space-y-2 text-sm">
              <p data-testid="odeme-bilgisi-yok">Ödeme bilgisi için <a className="font-medium text-primary underline" href={`mailto:${DESTEK}`}>{DESTEK}</a> adresine yazın.</p>
              <p className="text-muted-foreground">Yazarken açıklama kodunuzu belirtin: <strong className="tabular-nums" data-testid="aciklama-kodu">{e.aciklamaKodu}</strong></p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card data-testid="odeme-bildirimi">
        <CardHeader><CardTitle>Ödemeyi yaptım</CardTitle></CardHeader>
        <CardContent>
          {bekleyen ? (
            <div role="status" data-testid="odeme-bekliyor" className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary-soft p-4 text-sm text-foreground">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div><p className="font-semibold">Bildiriminiz alındı, kontrol ediliyor</p>
                <p className="mt-1 text-muted-foreground">{paraBicim(bekleyen.tutarKurus)} tutarındaki ödemeniz hesabımıza ulaştığında aboneliğiniz etkinleşir; ayrıca bir işlem yapmanız gerekmez. Sorunuz olursa {DESTEK}.</p></div>
            </div>
          ) : (
            <form onSubmit={gonder} className="grid gap-4 sm:max-w-md" noValidate>
              <p className="text-sm text-muted-foreground">Bildirilecek tutar: <strong className="tabular-nums text-foreground">{paraBicim(t.kdvDahilKurus)}</strong> ({ETIKET[donem].toLowerCase()} plan, KDV dahil).</p>
              <div className="grid gap-1.5">
                <label htmlFor="havale-tarihi" className="text-sm font-medium">Havale tarihi</label>
                <TarihAlani id="havale-tarihi" name="havaleTarihi" value={tarih} onChange={(ev) => setTarih(ev.target.value)} max={e.bugun} required className="h-11 rounded-lg border border-border bg-card px-3 text-sm" data-testid="havale-tarihi" />
              </div>
              <div className="grid gap-1.5">
                <label htmlFor="dekont-no" className="text-sm font-medium">Dekont / referans no <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></label>
                <input id="dekont-no" name="dekontNo" value={dekont} onChange={(ev) => setDekont(ev.target.value)} maxLength={40} autoComplete="off" className="h-11 rounded-lg border border-border bg-card px-3 text-sm" data-testid="dekont-no" />
              </div>
              {sonuc && !sonuc.ok && <p role="alert" data-testid="odeme-hata" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{sonuc.mesaj}</p>}
              <Button type="submit" className="h-12 text-base" disabled={bekliyor} data-testid="odeme-gonder">
                {bekliyor ? <><Loader2 className="animate-spin" aria-hidden /> Gönderiliyor</> : "Ödemeyi yaptım"}
              </Button>
              <p className="text-xs text-muted-foreground">Bildirim yalnız bizi haberdar eder; ödemeniz kontrol edildikten sonra aboneliğiniz etkinleşir. Otomatik tahsilat yapılmaz.</p>
            </form>
          )}
          {e.sonRed && !bekleyen && <p className="mt-3 text-sm text-warning-text">Önceki bildiriminiz onaylanamadı{e.sonRed.redNedeni ? `: ${e.sonRed.redNedeni}` : "."} Bilgileri kontrol edip yeniden bildirebilirsiniz.</p>}
          {gonderildi && <p className="sr-only" aria-live="polite">Bildiriminiz alındı.</p>}
        </CardContent>
      </Card>
    </>
  );
}
