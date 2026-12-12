import { CalendarDays, Download, FileText, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { tarihBicim } from "@/lib/format";
import type { AdimProps } from "./sihirbaz";
import { TebligKarti } from "./teblig-karti";
import { IbraKarti } from "./ibra-karti";
import { DogrulanmadiRozeti, NISAP_ADI, NISAP_TON, sayi } from "./ortak";

export function AdimHazirlik(props: AdimProps) {
  const { veri } = props;
  const { toplanti: t, malikler, nisap, cagri } = veri;
  const malikSayisi = malikler.reduce((n, m) => n + m.malikler.length, 0);
  const payli = malikler.filter((m) => m.payli);
  const uygun = cagri.cagriSaglandi;

  return (
    <div className="grid gap-5">
      <section aria-label="Toplantı bilgisi" className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Toplantı bilgisi</CardTitle>
            <CardDescription>{t.siteAd}</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><FileText className="size-3.5" aria-hidden /> Toplantı türü</dt>
                <dd className="mt-1 text-base font-semibold">{t.tur === "OLAGAN" ? "Olağan genel kurul" : "Olağanüstü genel kurul"}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarDays className="size-3.5" aria-hidden /> Toplantı tarihi</dt>
                <dd className="mt-1 text-base font-semibold">{tarihBicim(t.birinciTarih)} · {t.saat}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarDays className="size-3.5" aria-hidden /> İkinci toplantı (yeter sayı olmazsa)</dt>
                <dd className="mt-1 text-base font-semibold">{t.ikinciTarih ? tarihBicim(t.ikinciTarih) : "Belirlenmedi"}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><MapPin className="size-3.5" aria-hidden /> Yer</dt>
                <dd className="mt-1 text-base font-semibold">{t.yer}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className={uygun ? "" : "border-warning/40 bg-warning-soft"} data-testid="cagri-kontrol">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Çağrı süresi kontrolü</CardTitle>
              <DogrulanmadiRozeti />
            </div>
            <CardDescription>Bugün ({tarihBicim(veri.bugun)}) çağrı yapılırsa toplantıya kaç gün kalır?</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-semibold tracking-tight">{cagri.cagriGun} <span className="text-lg font-medium text-muted-foreground">gün var</span></p>
            <p className={`mt-1 text-sm font-medium ${uygun ? "text-success-text" : "text-warning-text"}`}>
              {uygun ? `Süre yeterli: en az ${veri.cagriGunu} gün gerekir.` : `Süre yetersiz: en az ${veri.cagriGunu} gün gerekir.`}
            </p>
            {cagri.ikinciAralikGun !== null && (
              <p className="mt-2 text-sm text-muted-foreground">İkinci toplantı ilkinden {cagri.ikinciAralikGun} gün sonra (en az {veri.toplantiArasiGun} gün).</p>
            )}
            {cagri.uyarilar.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-sm text-warning-text">{cagri.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>
            )}
            <LinkButton href="/api/genel-kurul/belge/cagri" download className="mt-4" data-testid="cagri-indir"><Download /> Çağrı yazısını indir (.docx)</LinkButton>
          </CardContent>
        </Card>
      </section>

      <section aria-label="Çağrı tebliğ kanıtı"><TebligKarti {...props} /></section>

      {veri.gk5.iptalHatirlatmalari.length > 0 && (
        <p className="text-sm text-muted-foreground" data-testid="iptal-bilgi">Karar iptal süresi hatırlatması (yalnız bilgi): {veri.gk5.iptalHatirlatmalari[0]!.bilgiSatiri}</p>
      )}

      <section aria-label="Gündem" >
        <Card>
          <CardHeader>
            <CardTitle>Gündem ({t.gundem.length} madde)</CardTitle>
            <CardDescription>Her madde için gereken çoğunluk türü rozetle gösterilir.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="divide-y divide-border">
              {t.gundem.map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="flex min-w-0 items-start gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold">{g.sira}</span>
                    <span className="pt-0.5 text-sm font-medium">{g.baslik}</span>
                  </span>
                  <Badge tone={NISAP_TON[g.nisapTuru]}>{NISAP_ADI[g.nisapTuru]}</Badge>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </section>

      <IbraKarti {...props} />

      <section aria-label="Malik listesi özeti">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users className="size-5 text-primary" aria-hidden /> Malik listesi</CardTitle>
            <CardDescription>Çağrı ve hazirun bu listeden hazırlanır. Kiracılar listede yer almaz.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3" data-testid="malik-ozet">
              <div className="rounded-lg bg-muted p-3"><p className="text-2xl font-semibold sm:text-3xl">{sayi(malikler.length)}</p><p className="text-xs text-muted-foreground">bağımsız bölüm</p></div>
              <div className="rounded-lg bg-muted p-3"><p className="text-2xl font-semibold sm:text-3xl">{sayi(malikSayisi)}</p><p className="text-xs text-muted-foreground">malik</p></div>
              <div className="rounded-lg bg-muted p-3"><p className="text-2xl font-semibold sm:text-3xl">{sayi(nisap.toplamPay)}</p><p className="text-xs text-muted-foreground">toplam arsa payı</p></div>
            </div>
            {payli.length > 0 && (
              <p className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium">Paylı mülkiyet (birden çok malik, tek oy):</span>
                {payli.map((m) => <Badge key={m.kod} tone="accent">{m.kod}</Badge>)}
              </p>
            )}
            <details className="mt-4 rounded-lg border border-border">
              <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-medium">Tüm bölümleri göster</summary>
              <div className="max-h-96 overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
                    <tr><th className="px-4 py-2 font-medium">Daire</th><th className="px-4 py-2 font-medium">Malik</th><th className="px-4 py-2 text-right font-medium">Arsa payı</th></tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {malikler.map((m) => (
                      <tr key={m.kod}>
                        <td className="px-4 py-2 font-medium">{m.kod}{m.payli && <Badge tone="accent" className="ml-2">paylı</Badge>}</td>
                        <td className="px-4 py-2">{m.malikler.join("; ") || "—"}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{sayi(m.arsaPayi)}/{sayi(m.payda)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
