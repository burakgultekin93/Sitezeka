"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { siteKur } from "@/lib/veri/kurulum-actions";
import {
  blokAdi, dogrula, etkinBloklar, onizleme, toplamDaire, tlKurus, varsayilanGirdi, VARSAYILAN_BLOK,
  type AdimHatalari, type BlokGirdi, type KurulumGirdi,
} from "@/lib/veri/kurulum-tipler";
import { paraBicim } from "@/lib/format";

const ADIMLAR = ["Site", "Bloklar", "Arsa payı ve aidat", "Özet"];

function Alan({ etiket, hata, yardim, children, htmlFor }: { etiket: string; hata?: string; yardim?: string; children: React.ReactNode; htmlFor: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">{etiket}</label>
      {children}
      {yardim && !hata && <p className="text-xs text-muted-foreground">{yardim}</p>}
      {hata && <p role="alert" className="text-sm font-medium text-danger">{hata}</p>}
    </div>
  );
}

function Secenek<T extends string>({ deger, secili, onSec, baslik, aciklama, devreDisi, rozet, ad }: { deger: T; secili: boolean; onSec: (d: T) => void; baslik: string; aciklama?: string; devreDisi?: boolean; rozet?: string; ad: string }) {
  return (
    <label className={cn("flex min-h-14 cursor-pointer items-start gap-3 rounded-lg border bg-card p-3 text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring", secili ? "border-primary bg-primary-soft" : "border-border hover:bg-muted", devreDisi && "cursor-not-allowed opacity-60 hover:bg-card")}>
      <input type="radio" name={ad} value={deger} checked={secili} disabled={devreDisi} onChange={() => onSec(deger)} className="mt-1 size-4 accent-[var(--color-primary)]" />
      <span>
        <span className="block font-medium">{baslik} {rozet && <Badge tone="accent" className="ml-1">{rozet}</Badge>}</span>
        {aciklama && <span className="block text-muted-foreground">{aciklama}</span>}
      </span>
    </label>
  );
}

const sayiOku = (v: string) => (v.trim() === "" ? NaN : Number(v));

export function KurulumSihirbazi({ demo = true, sitesiz = false }: { demo?: boolean; sitesiz?: boolean }) {
  const router = useRouter();
  const [adim, setAdim] = React.useState(1);
  const [g, setG] = React.useState<KurulumGirdi>(() => ({ ...varsayilanGirdi(), ...(demo ? {} : { arsaPayi: "sonra" as const }) }));
  const [hatalar, setHatalar] = React.useState<AdimHatalari>({});
  const [sunucuHata, setSunucuHata] = React.useState("");
  const [bekliyor, basla] = React.useTransition();
  const baslikRef = React.useRef<HTMLHeadingElement>(null);

  const guncelle = (p: Partial<KurulumGirdi>) => setG((e) => ({ ...e, ...p }));
  const blokGuncelle = (i: number, p: Partial<BlokGirdi>) =>
    setG((e) => {
      const b = [...e.bloklar];
      while (b.length <= i) b.push({ ...VARSAYILAN_BLOK });
      b[i] = { ...b[i]!, ...p };
      return { ...e, bloklar: b };
    });
  const blokSayisiDegis = (n: number) =>
    setG((e) => {
      const b = [...e.bloklar];
      while (b.length < (Number.isFinite(n) ? n : 0)) b.push({ ...(b[0] ?? VARSAYILAN_BLOK) });
      return { ...e, blokSayisi: n, bloklar: b };
    });

  const onizlemeListe = React.useMemo(() => onizleme(g), [g]);
  const gecerli2 = Object.keys(dogrula(g, 2)).length === 0;
  const toplam = gecerli2 ? toplamDaire(g) : 0;
  const aidatKurus = g.aidatTL.trim() === "" ? null : tlKurus(g.aidatTL);

  React.useEffect(() => { baslikRef.current?.focus(); }, [adim]);

  function ileri() {
    if (adim <= 3) {
      const h = dogrula(g, adim as 1 | 2 | 3);
      setHatalar(h);
      if (Object.keys(h).length) return;
    }
    setAdim((a) => a + 1);
  }
  function olustur() {
    setSunucuHata("");
    basla(async () => {
      const s = await siteKur(g);
      if (!s.tamam) return setSunucuHata(s.mesaj);
      router.push(demo ? "/baslarken" : "/panel"); // demo davranışı korunur; ticari/pilot: panel (abonelik bandı + ek site mesajı orada)
    });
  }

  const bloklar = etkinBloklar(g);
  return (
    <div className="mx-auto max-w-3xl space-y-5" data-testid="kurulum">
      <ol className="flex items-center gap-2" aria-label="Adımlar">
        {ADIMLAR.map((ad, i) => {
          const no = i + 1;
          return (
            <li key={ad} className="flex flex-1 items-center gap-2" aria-current={no === adim ? "step" : undefined}>
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold", no < adim ? "bg-success text-white" : no === adim ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                {no < adim ? <Check className="size-4" aria-label="Tamamlandı" /> : no}
              </span>
              <span className={cn("hidden truncate text-sm sm:block", no === adim ? "font-semibold" : "text-muted-foreground")}>{ad}</span>
              {no < ADIMLAR.length && <span className="h-px flex-1 bg-border" aria-hidden />}
            </li>
          );
        })}
      </ol>

      <Card>
        <CardContent className="space-y-5 p-5 pt-5 sm:p-6">
          <h2 ref={baslikRef} tabIndex={-1} className="text-lg font-semibold tracking-tight outline-none">
            {adim}. adım: {["Sitenizi tanıtın", "Bloklar ve daireler", "Arsa payı ve aidat", "Her şey doğru mu?"][adim - 1]}
          </h2>

          {adim === 1 && (
            <div className="space-y-4">
              <Alan etiket="Site adı" htmlFor="siteAdi" hata={hatalar.siteAdi}>
                <Input id="siteAdi" value={g.siteAdi} onChange={(e) => guncelle({ siteAdi: e.target.value })} placeholder="Örnek: Güneşli Evleri Sitesi" autoComplete="off" aria-invalid={!!hatalar.siteAdi} />
              </Alan>
              <div className="grid gap-4 sm:grid-cols-2">
                <Alan etiket="İl" htmlFor="il" hata={hatalar.il}>
                  <Input id="il" value={g.il} onChange={(e) => guncelle({ il: e.target.value })} placeholder="Örnek: Ankara" aria-invalid={!!hatalar.il} />
                </Alan>
                <Alan etiket="İlçe" htmlFor="ilce" yardim="İsterseniz boş bırakın.">
                  <Input id="ilce" value={g.ilce} onChange={(e) => guncelle({ ilce: e.target.value })} placeholder="Örnek: Çankaya" />
                </Alan>
              </div>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Yönetim tipi</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Secenek ad="tip" deger="apartman" secili={g.tip === "apartman"} onSec={(tip) => guncelle({ tip })} baslik="Apartman" aciklama="Tek bina ya da birkaç bina." />
                  <Secenek ad="tip" deger="site" secili={g.tip === "site"} onSec={(tip) => guncelle({ tip })} baslik="Site" aciklama="Birden çok blok, ortak alanlar." />
                </div>
              </fieldset>
            </div>
          )}

          {adim === 2 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Alan etiket="Kaç blok var?" htmlFor="blokSayisi" hata={hatalar.blokSayisi} yardim="Tek bina ise 1 yazın.">
                  <Input id="blokSayisi" type="number" inputMode="numeric" min={1} max={26} value={Number.isNaN(g.blokSayisi) ? "" : g.blokSayisi} onChange={(e) => blokSayisiDegis(sayiOku(e.target.value))} aria-invalid={!!hatalar.blokSayisi} />
                </Alan>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Blok adları</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Secenek ad="adlandirma" deger="harf" secili={g.adlandirma === "harf"} onSec={(adlandirma) => guncelle({ adlandirma })} baslik="A, B, C…" aciklama="A Blok, B Blok" />
                    <Secenek ad="adlandirma" deger="sayi" secili={g.adlandirma === "sayi"} onSec={(adlandirma) => guncelle({ adlandirma })} baslik="1, 2, 3…" aciklama="1. Blok, 2. Blok" />
                  </div>
                </fieldset>
              </div>

              {Number.isInteger(g.blokSayisi) && g.blokSayisi > 1 && (
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <input type="checkbox" checked={g.ayni} onChange={(e) => guncelle({ ayni: e.target.checked })} className="size-5 accent-[var(--color-primary)]" />
                  Tüm bloklar birbirinin aynısı (kat ve daire sayısı eşit)
                </label>
              )}

              {Number.isInteger(g.blokSayisi) && g.blokSayisi >= 1 && g.blokSayisi <= 26 && (
                <div className="space-y-3">
                  {Array.from({ length: g.ayni ? 1 : g.blokSayisi }, (_, i) => {
                    const b = g.bloklar[i] ?? VARSAYILAN_BLOK;
                    const baslik = g.ayni && g.blokSayisi > 1 ? "Her blok için" : blokAdi(i, g.adlandirma);
                    return (
                      <fieldset key={i} className="space-y-3 rounded-lg border border-border p-3" data-testid={`blok-ayar-${i}`}>
                        <legend className="px-1 text-sm font-semibold">{baslik}</legend>
                        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`${baslik} daire sayısı yöntemi`}>
                          {(["kat", "toplam"] as const).map((m) => (
                            <button key={m} type="button" role="radio" aria-checked={b.mod === m} onClick={() => blokGuncelle(i, { mod: m })} className={cn("h-11 rounded-lg border px-3 text-sm font-medium", b.mod === m ? "border-primary bg-primary-soft text-primary" : "border-border hover:bg-muted")}>
                              {m === "kat" ? "Kat × kat başına daire" : "Toplam daire sayısı"}
                            </button>
                          ))}
                        </div>
                        {b.mod === "kat" ? (
                          <div className="grid gap-3 sm:grid-cols-2">
                            <Alan etiket="Kat sayısı" htmlFor={`kat${i}`} hata={hatalar[`blok${i}_kat`]}>
                              <Input id={`kat${i}`} type="number" inputMode="numeric" min={1} value={Number.isNaN(b.kat) ? "" : b.kat} onChange={(e) => blokGuncelle(i, { kat: sayiOku(e.target.value) })} />
                            </Alan>
                            <Alan etiket="Kat başına daire" htmlFor={`katDaire${i}`} hata={hatalar[`blok${i}_katDaire`]}>
                              <Input id={`katDaire${i}`} type="number" inputMode="numeric" min={1} value={Number.isNaN(b.katDaire) ? "" : b.katDaire} onChange={(e) => blokGuncelle(i, { katDaire: sayiOku(e.target.value) })} />
                            </Alan>
                          </div>
                        ) : (
                          <Alan etiket="Toplam daire sayısı" htmlFor={`toplam${i}`} hata={hatalar[`blok${i}_toplam`]}>
                            <Input id={`toplam${i}`} type="number" inputMode="numeric" min={1} value={Number.isNaN(b.toplam) ? "" : b.toplam} onChange={(e) => blokGuncelle(i, { toplam: sayiOku(e.target.value) })} />
                          </Alan>
                        )}
                      </fieldset>
                    );
                  })}
                </div>
              )}

              <div className="rounded-lg bg-primary-soft p-4" aria-live="polite" data-testid="onizleme">
                <p className="text-sm font-semibold text-primary">Önizleme {gecerli2 && <span className="font-normal">· toplam {toplam} daire</span>}</p>
                {gecerli2 ? (
                  <ul className="mt-2 space-y-1 text-sm">
                    {onizlemeListe.map((b) => (
                      <li key={b.ad} className="flex flex-wrap justify-between gap-x-3"><span className="font-medium">{b.ad}</span><span className="tabular-nums text-muted-foreground">{b.aralik} ({b.daireSayisi} daire)</span></li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">Sayıları girince daireler burada görünür.</p>
                )}
              </div>
            </div>
          )}

          {adim === 3 && (
            <div className="space-y-6">
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Arsa payları</legend>
                <div className="grid gap-2">
                  <Secenek ad="arsa" deger="esit" secili={g.arsaPayi === "esit"} onSec={(arsaPayi) => guncelle({ arsaPayi })} baslik="Eşit dağıt" aciklama={`Her daireye eşit pay (${toplam || "…"} daire). Sonra tek tek değiştirebilirsiniz.`} />
                  <Secenek ad="arsa" deger="sonra" secili={g.arsaPayi === "sonra"} onSec={(arsaPayi) => guncelle({ arsaPayi })} baslik="Sonra gireceğim" aciklama="Tapudaki payları elinize alınca girersiniz." />
                  <Link href="/aktarim" className="flex min-h-14 flex-col justify-center rounded-lg border border-border bg-card px-4 py-3 text-sm hover:bg-muted" data-testid="arsa-excel">
                    <span className="font-medium">Excel&apos;den yükle</span>
                    <span className="text-muted-foreground">Site kurulduktan sonra Veri aktarımı ekranında tablonuzu yükleyin.</span>
                  </Link>
                </div>
                {g.arsaPayi === "esit" && (
                  <p role="status" data-testid="arsa-esit-uyari" className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-text">
                    Arsa payları eşit (1/N) atanacak; gerçek payları girecekseniz &apos;sonra&apos; seçin. Eşit atanan dairelere sonradan Excel veya elle girilen gerçek paylar yazılmaz (atlanır).
                  </p>
                )}
              </fieldset>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Aidat nasıl hesaplansın?</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Secenek ad="yontem" deger="sabit" secili={g.aidatYontem === "sabit"} onSec={(aidatYontem) => guncelle({ aidatYontem })} baslik="Sabit tutar" aciklama="Her daire aynı aidatı öder." />
                  <Secenek ad="yontem" deger="arsa_payi" secili={g.aidatYontem === "arsa_payi"} onSec={(aidatYontem) => guncelle({ aidatYontem })} baslik="Arsa payına göre" aciklama="Aylık toplam tutar, paylara göre bölünür." />
                </div>
                {hatalar.aidatYontem && <p role="alert" className="text-sm font-medium text-danger">{hatalar.aidatYontem}</p>}
              </fieldset>
              <Alan etiket={g.aidatYontem === "sabit" ? "Aylık aidat (daire başına, ₺)" : "Aylık toplam aidat (tüm site, ₺)"} htmlFor="aidatTL" hata={hatalar.aidatTL} yardim="Henüz bilmiyorsanız boş bırakın; sonra girersiniz.">
                <Input id="aidatTL" inputMode="decimal" value={g.aidatTL} onChange={(e) => guncelle({ aidatTL: e.target.value })} placeholder="Örnek: 1.250,00" aria-invalid={!!hatalar.aidatTL} className="max-w-60 text-right tabular-nums" />
              </Alan>
            </div>
          )}

          {adim === 4 && (
            <div className="space-y-4">
              <dl className="divide-y divide-border rounded-lg border border-border text-sm" data-testid="ozet">
                {([
                  ["Site", `${g.siteAdi.trim()} · ${[g.ilce.trim(), g.il.trim()].filter(Boolean).join(", ")} · ${g.tip === "apartman" ? "Apartman" : "Site"}`],
                  ["Bloklar", `${bloklar.length} blok: ${onizlemeListe.map((b) => b.ad).join(", ")}`],
                  ["Daireler", `Toplam ${toplam} daire`],
                  ["Arsa payı", g.arsaPayi === "esit" ? "Eşit dağıtılacak" : "Sonra girilecek"],
                  ["Aidat", aidatKurus ? `${paraBicim(aidatKurus)} · ${g.aidatYontem === "sabit" ? "sabit, daire başına" : "arsa payına göre, aylık toplam"}` : "Sonra girilecek"],
                  ["Kasa", "Nakit Kasa otomatik açılır"],
                ] as const).map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-0.5 p-3 sm:flex-row sm:gap-4"><dt className="w-28 shrink-0 text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
                ))}
              </dl>
              <p className="text-sm text-muted-foreground">Malik ve kiracı adlarını sonra girersiniz; o zamana kadar her daire “Malik bilgisi girilmedi” görünür.{demo ? " Demo siteye hiçbir şey olmaz." : ""}</p>
              {sunucuHata && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm font-medium text-danger">{sunucuHata}</p>}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
            <Button variant="outline" onClick={() => { setHatalar({}); setSunucuHata(""); adim === 1 ? router.push("/panel") : setAdim(adim - 1); }} disabled={bekliyor || (sitesiz && adim === 1)}>
              <ArrowLeft /> {adim === 1 ? "Vazgeç" : "Geri"}
            </Button>
            {adim < 4 ? (
              <Button onClick={ileri}>Devam <ArrowRight /></Button>
            ) : (
              <Button onClick={olustur} disabled={bekliyor} data-testid="olustur">
                {bekliyor ? <><Loader2 className="animate-spin" /> Oluşturuluyor…</> : <>Siteyi oluştur</>}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
