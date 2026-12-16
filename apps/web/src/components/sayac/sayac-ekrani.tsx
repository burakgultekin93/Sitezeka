"use client";
import { useBirim } from "@/components/birim-baglam";
import { ilkBuyuk } from "@/lib/birim";
import * as React from "react";
import { ListeAltBilgi, ListeAraclari, useListe } from "@/components/liste/liste-arac";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertTriangle, CheckCircle2, Eye, Info, Undo2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Pencere } from "@/components/ui/pencere";
import { BosDurum } from "@/components/bos-durum";
import { Tutar } from "@/components/tutar";
import { cn } from "@/lib/utils";
import { paraBicim, tutarMetniniCevir } from "@/lib/format";
import { sayacDagitimGeriAl, sayacDagitimOnizle, sayacDagitimUygula, sayacOkumaKaydet } from "@/lib/veri/sayac-actions";
import type { DagitimGirdisi, DagitimKaydi, DagitimOnizleme, OkumaListesi } from "@/lib/veri/sayac";

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const donemAdi = (d: string) => `${AYLAR[Number(d.slice(5)) - 1]} ${d.slice(0, 4)}`;
const anahtarAdlari = (birim: string): Record<string, string> => ({ ARSA_PAYI: "Arsa payına göre", M2: `${birim} büyüklüğüne (m²) göre`, ESIT: "Eşit" });

/** "1234,500" -> binde birim tamsayı (yalnız örnek veri doldurmak için; hesap motoru değildir). */
const milli = (m: string) => { const [t = "0", o = ""] = m.replace(",", ".").split("."); return Number(t) * 1000 + Number(o.padEnd(3, "0").slice(0, 3)); };
/** Sayaç okuması gösterimi: "1234.500" -> "1234,500" (binlik ayracı yok; sayaç üzerindeki gibi). */
const okumaGoster = (m: string) => m.replace(".", ",");
const metin = (n: number) => `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, "0")}`;

export function SayacEkrani({ donem, donemler, canliDonem, liste, dagitimlar, demo = true }: { demo?: boolean; donem: string; donemler: string[]; canliDonem: string; liste: OkumaListesi; dagitimlar: DagitimKaydi[] }) {
  const b = useBirim();
  const ANAHTAR = anahtarAdlari(b.tekil);
  const router = useRouter();
  const ol = useListe(liste.satirlar, (x) => `${x.daireKod} ${x.seriNo ?? ""}`, 50);
  const salt = donem !== canliDonem; // Kasım ve öncesi: salt görüntü
  const uygulanan = dagitimlar.find((d) => d.durum === "UYGULANDI") ?? null;
  const kilitli = liste.kilitli || !!uygulanan;
  const duzenlenebilir = !salt && !kilitli;

  const [girdi, setGirdi] = React.useState<Record<string, string>>({});
  const [bekliyor, basla] = React.useTransition();
  const [bildirim, setBildirim] = React.useState<{ tur: "ok" | "hata"; metin: string } | null>(null);

  const [fatura, setFatura] = React.useState("96.000,00");
  const [yuzde, setYuzde] = React.useState("");
  const [anahtar, setAnahtar] = React.useState("ARSA_PAYI");
  const [onizleme, setOnizleme] = React.useState<DagitimOnizleme | null>(null);
  const [onayAcik, setOnayAcik] = React.useState(false);
  const [geriAlId, setGeriAlId] = React.useState<string | null>(null);
  const [gerekce, setGerekce] = React.useState("");

  const doldurulan = Object.values(girdi).filter((v) => v.trim()).length;
  const bildir = (tur: "ok" | "hata", m: string) => setBildirim({ tur, metin: m });

  const ornekDoldur = () => {
    const o: Record<string, string> = {};
    liste.satirlar.forEach((s, i) => { if (s.yeni === null) o[s.sayacId] = metin(milli(s.onceki) + (150 + (i % 9) * 11 + (i === 11 ? 600 : 0)) * 1000); });
    setGirdi(o);
    bildir("ok", demo ? "Örnek okumalar dolduruldu (sahte veri). Kaydetmeden önce gözden geçirin." : "Örnek okumalar dolduruldu. Kaydetmeden önce gözden geçirin.");
  };

  const kaydet = () => basla(async () => {
    setBildirim(null);
    const okumalar = liste.satirlar.filter((s) => girdi[s.sayacId]?.trim()).map((s) => ({ sayacId: s.sayacId, yeni: girdi[s.sayacId]!.trim() }));
    const s = await sayacOkumaKaydet(donem, okumalar);
    if (!s.ok) return bildir("hata", s.hata);
    setGirdi({});
    bildir("ok", `${s.sonuc.kaydedilen} okuma kaydedildi${s.sonuc.guncellenen ? `, ${s.sonuc.guncellenen} güncellendi` : ""}${s.sonuc.uyarilar.length ? `. ${s.sonuc.uyarilar.length} ${b.bulunma} olağandışı tüketim var, kontrol edin.` : "."}`);
    sonraYenile(router);
  });

  const girdiYap = (): DagitimGirdisi | null => {
    const kurus = tutarMetniniCevir(fatura);
    if (kurus === null || kurus <= 0) { bildir("hata", "Fatura tutarını yazın (örn. 96.000,00)."); return null; }
    return { donem, toplamKurus: kurus, ...(yuzde.trim() ? { ortakYuzde: yuzde.trim().replace(",", ".") } : {}), ortakAnahtar: anahtar as DagitimGirdisi["ortakAnahtar"] };
  };
  const onizle = () => basla(async () => {
    setBildirim(null);
    const g = girdiYap();
    if (!g) return;
    const s = await sayacDagitimOnizle(g);
    if (!s.ok) { setOnizleme(null); return bildir("hata", s.hata); }
    setOnizleme(s.onizleme);
  });
  const uygula = () => basla(async () => {
    const g = girdiYap();
    if (!g) return;
    const s = await sayacDagitimUygula(g);
    setOnayAcik(false);
    if (!s.ok) return bildir("hata", s.hata);
    setOnizleme(null);
    bildir("ok", `Yakıt payı ${s.sonuc.borclandirma.tahakkukSayisi} ${b.yonelme} borç olarak yazıldı. İsterseniz aşağıdan geri alabilirsiniz.`);
    sonraYenile(router);
  });
  const geriAl = () => basla(async () => {
    if (!geriAlId) return;
    const s = await sayacDagitimGeriAl(geriAlId, gerekce.trim());
    if (!s.ok) return bildir("hata", s.hata);
    setGeriAlId(null); setGerekce("");
    bildir("ok", "Dağıtım geri alındı; borçlar silindi, okumalar yeniden düzenlenebilir.");
    sonraYenile(router);
  });

  return (
    <div className="space-y-6" data-testid="sayac-ekrani">
      <nav aria-label="Dönem" className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1" data-testid="sayac-donem">
        {donemler.map((d) => (
          <Link key={d} href={`/sayac?donem=${d}`} aria-current={d === donem ? "page" : undefined} className={cn("flex h-10 items-center rounded-md px-4 text-sm font-medium", d === donem ? "bg-card shadow-card" : "text-muted-foreground hover:text-foreground")}>{donemAdi(d)}</Link>
        ))}
      </nav>

      {salt && (
        <div role="note" data-testid="salt-gorunum" className="flex items-start gap-3 rounded-lg border border-border bg-muted px-4 py-3 text-sm">
          <Eye className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span><strong>{donemAdi(donem)}</strong> yalnızca görüntülenir; değişiklik yapılamaz. Canlı deneme için <Link className="font-semibold underline" href={`/sayac?donem=${canliDonem}`}>{donemAdi(canliDonem)}</Link> dönemine geçin.</span>
        </div>
      )}
      {bildirim && (
        <p role={bildirim.tur === "hata" ? "alert" : "status"} data-testid="sayac-bildirim" className={cn("flex items-start gap-2 rounded-lg border px-4 py-3 text-sm", bildirim.tur === "hata" ? "border-warning/40 bg-warning-soft text-warning-text" : "border-success/30 bg-success-soft text-success-text")}>
          {bildirim.tur === "hata" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />}
          {bildirim.metin}
        </p>
      )}

      {/* 1. Okumalar */}
      <section aria-labelledby="okuma-baslik" className="rounded-[var(--radius-card)] border border-border bg-card shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div>
            <h2 id="okuma-baslik" className="text-base font-semibold">1. Sayaç okumaları</h2>
            <p className="text-sm text-muted-foreground" data-testid="okuma-ozet">
              {liste.ozet.okunan} / {liste.ozet.toplam} {b.kucukTekil} okundu{liste.ozet.eksik > 0 && <> · {liste.ozet.eksik} eksik</>}{liste.ozet.uyari + liste.ozet.hata > 0 && <> · <span className="text-warning-text">{liste.ozet.uyari + liste.ozet.hata} {b.bulunma} kontrol gerekli</span></>}
            </p>
          </div>
          {duzenlenebilir && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={ornekDoldur} disabled={bekliyor} data-testid="ornek-doldur"><Wand2 aria-hidden /> Örnek okumaları doldur</Button>
              <Button onClick={kaydet} disabled={bekliyor || doldurulan === 0} data-testid="okuma-kaydet">{doldurulan > 0 ? `${doldurulan} okumayı kaydet` : "Okumayı kaydet"}</Button>
            </div>
          )}
        </div>
        {kilitli && !salt && <p className="border-b border-border bg-muted px-4 py-2 text-sm text-muted-foreground">Bu dönem borçlandırıldı; okumalar kilitli. Düzeltmek için önce aşağıdan dağıtımı geri alın.</p>}
        {liste.satirlar.length === 0 ? (
          <div className="p-4"><BosDurum ikon={Info} baslik="Henüz sayaç tanımlı değil" aciklama={`${b.cogul} için ısı sayacı eklendiğinde okumalar burada listelenir.`} eylem={{ href: "/sayac?sekme=sayaclar", etiket: "Sayaç tanımla" }} /></div>
        ) : (<>
          <div className="px-4 pt-3"><ListeAraclari liste={ol} aramaYer={`${b.tekil} no ara…`} excel={{ baslik: `Sayaç okumaları ${donemAdi(donem)}`, dosya: `sayac-okumalari-${donem}`, sutunlar: [{ ad: b.tekil, tur: "METIN" }, { ad: "Önceki okuma", tur: "METIN" }, { ad: "Yeni okuma", tur: "METIN" }, { ad: "Tüketim", tur: "METIN" }], satirlar: ol.suzulen.map((x) => [x.daireKod, okumaGoster(x.onceki), x.yeni !== null ? okumaGoster(x.yeni) : "", x.tuketim !== null ? okumaGoster(x.tuketim) : ""]) }} /></div>
          <div className="max-h-[32rem] overflow-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <caption className="sr-only">{donemAdi(donem)} sayaç okumaları</caption>
              <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                <tr><th scope="col" className="px-4 py-2 font-medium">{b.tekil}</th><th scope="col" className="px-4 py-2 text-right font-medium">Önceki okuma</th><th scope="col" className="px-4 py-2 text-right font-medium">Yeni okuma</th><th scope="col" className="px-4 py-2 text-right font-medium">Tüketim</th><th scope="col" className="px-4 py-2 font-medium">Durum</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ol.gorunen.map((s) => {
                  const giren = girdi[s.sayacId] ?? "";
                  return (
                    <tr key={s.sayacId} data-testid="okuma-satir" data-daire={s.daireKod} data-uyari={s.uyari ? s.uyari.seviye : undefined}>
                      <th scope="row" className="px-4 py-2 text-left font-medium">{s.daireKod}</th>
                      <td className="px-4 py-2 text-right tabular-nums">{okumaGoster(s.onceki)}</td>
                      <td className="px-4 py-1.5 text-right tabular-nums">
                        {s.yeni !== null || !duzenlenebilir ? (s.yeni !== null ? okumaGoster(s.yeni) : <span className="text-muted-foreground">—</span>) : (
                          <Input aria-label={`${s.daireKod} yeni okuma`} inputMode="decimal" className="ml-auto h-10 w-32 text-right tabular-nums" placeholder={okumaGoster(s.onceki)} value={giren} onChange={(e) => setGirdi((g) => ({ ...g, [s.sayacId]: e.target.value }))} />
                        )}
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums">{s.tuketim !== null ? okumaGoster(s.tuketim) : <span className="text-muted-foreground">—</span>}{s.tahmini && <span className="ml-1 text-xs text-muted-foreground">(tahmini)</span>}</td>
                      <td className="px-4 py-2">
                        {s.uyari ? <Badge tone="warning" title={s.uyari.mesaj}><AlertTriangle className="size-3" aria-hidden /> {s.uyari.mesaj}</Badge> : s.yeni !== null ? <Badge tone="success">Normal</Badge> : <Badge>Bekliyor</Badge>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>)}
        <div className="px-4"><ListeAltBilgi liste={ol} /></div>
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">Uyarı işareti: tüketim son aylık ortalamanın 3 katı ve üstüyse ya da çok düşükse çıkar. Okumayı kontrol edin; kayıt yine de yapılabilir.</p>
      </section>

      {/* 2. Dağıtım */}
      {!salt && (
        <section aria-labelledby="dagitim-baslik" className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card">
          <h2 id="dagitim-baslik" className="text-base font-semibold">2. Yakıt faturasını paylaştır</h2>
          <p className="mt-1 text-sm text-muted-foreground">Fatura tutarının bir kısmı ortak alanlara ayrılır, kalanı {b.kucukTekil} tüketimine göre bölünür.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1 text-sm font-medium">Fatura tutarı (₺)
              <Input inputMode="decimal" value={fatura} onChange={(e) => setFatura(e.target.value)} className="text-right tabular-nums" data-testid="fatura-tutar" disabled={kilitli} />
            </label>
            <label className="grid gap-1 text-sm font-medium">Ortak alan payı (%)
              <Input inputMode="decimal" placeholder="örn. 20" value={yuzde} onChange={(e) => setYuzde(e.target.value)} className="text-right tabular-nums" data-testid="ortak-yuzde" disabled={kilitli} />
            </label>
            <label className="grid gap-1 text-sm font-medium">Ortak payı nasıl bölünsün
              <Select value={anahtar} onChange={(e) => setAnahtar(e.target.value)} disabled={kilitli}>{Object.entries(ANAHTAR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
            </label>
          </div>
          <div className="mt-4"><Button onClick={onizle} disabled={bekliyor || kilitli} data-testid="dagitim-onizle">Dağıtımı önizle</Button></div>

          {onizleme && (
            <div className="mt-5 space-y-4" data-testid="dagitim-onizleme">
              {!yuzde.trim() && (
                <p role="note" data-testid="mevzuat-uyari" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>Ortak alan yüzdesi boş. Bu oranı yönetim planınız veya genel kurul kararınız belirler; <strong>mevzuat kaynağını kontrol edin</strong>, bir oran yazmadan borçlandırma yapılamaz.</span>
                </p>
              )}
              {onizleme.engeller.map((e) => <p key={e} role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-warning-text"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{e}</p>)}
              {onizleme.uyarilar.map((u) => <p key={u} className="flex items-start gap-2 rounded-lg bg-muted px-4 py-3 text-sm"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />{u}</p>)}
              {onizleme.satirlar.length > 0 && (
                <>
                  <dl className="grid gap-3 sm:grid-cols-3">
                    {[["Fatura", onizleme.toplamKurus], ["Ortak alan payı", onizleme.ortakToplamKurus], [`${b.tekil} tüketimi`, onizleme.tuketimToplamKurus]].map(([a, k]) => (
                      <div key={a as string} className="rounded-lg bg-muted px-4 py-3"><dt className="text-xs text-muted-foreground">{a}</dt><dd className="text-lg font-semibold tabular-nums">{paraBicim(k as number)}</dd></div>
                    ))}
                  </dl>
                  <p className="text-sm" data-testid="toplam-kontrol">{onizleme.toplamEsit ? <span className="inline-flex items-center gap-1 text-success-text"><CheckCircle2 className="size-4" aria-hidden /> {b.tekil} paylarının toplamı faturaya tam eşit.</span> : <span className="text-warning-text">{b.tekil} paylarının toplamı faturaya eşit değil; uygulanamaz.</span>}</p>
                  <div className="max-h-96 overflow-auto rounded-lg border border-border">
                    <table className="w-full min-w-[36rem] text-sm">
                      <caption className="sr-only">{b.tekil} bazında yakıt payı önizlemesi</caption>
                      <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground"><tr><th scope="col" className="px-3 py-2 font-medium">{b.tekil}</th><th scope="col" className="px-3 py-2 text-right font-medium">Tüketim</th><th scope="col" className="px-3 py-2 text-right font-medium">Ortak pay</th><th scope="col" className="px-3 py-2 text-right font-medium">Tüketim payı</th><th scope="col" className="px-3 py-2 text-right font-medium">Toplam</th></tr></thead>
                      <tbody className="divide-y divide-border">
                        {onizleme.satirlar.map((s) => (
                          <tr key={s.daireKod} data-testid="dagitim-satir" title={s.gerekce}>
                            <th scope="row" className="px-3 py-2 text-left font-medium">{s.daireKod}{s.tahmini && <span className="ml-1 text-xs font-normal text-muted-foreground">(tahmini)</span>}</th>
                            <td className="px-3 py-2 text-right tabular-nums">{okumaGoster(s.tuketim)}</td>
                            <td className="px-3 py-2 text-right"><Tutar kurus={s.ortakKurus} tur="notr" /></td>
                            <td className="px-3 py-2 text-right"><Tutar kurus={s.tuketimKurus} tur="notr" /></td>
                            <td className="px-3 py-2 text-right"><Tutar kurus={s.toplamKurus} tur="borc" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={() => setOnayAcik(true)} disabled={bekliyor || !onizleme.uygulanabilir} data-testid="dagitim-uygula">Borçlandır</Button>
                {!onizleme.uygulanabilir && <span className="text-sm text-muted-foreground">Yukarıdaki uyarılar giderilmeden uygulanamaz.</span>}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. Kayıtlar */}
      <section aria-labelledby="kayit-baslik" className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card">
        <h2 id="kayit-baslik" className="text-base font-semibold">{salt ? "Dağıtım taslağı" : "Dağıtım kayıtları"}</h2>
        {dagitimlar.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{donemAdi(donem)} için henüz bir dağıtım yok.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border" data-testid="dagitim-kayitlari">
            {dagitimlar.map((d) => (
              <li key={d.id} className="py-3" data-testid="dagitim-kayit" data-durum={d.durum}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{d.ad}</p>
                    <p className="text-sm text-muted-foreground">Fatura {paraBicim(d.toplamKurus)} · ortak alan %{d.ortakYuzde.replace(".", ",")} · {d.satirlar.length} {b.kucukTekil}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={d.durum === "UYGULANDI" ? "success" : d.durum === "TASLAK" ? "warning" : "neutral"}>{d.durum === "UYGULANDI" ? "Borçlandırıldı" : d.durum === "TASLAK" ? "Taslak" : "Geri alındı"}</Badge>
                    {d.durum === "UYGULANDI" && !salt && <Button variant="outline" size="sm" onClick={() => setGeriAlId(d.id)} data-testid="dagitim-geri-al"><Undo2 aria-hidden /> Geri al</Button>}
                  </div>
                </div>
                {salt && d.durum === "TASLAK" && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm font-medium text-primary">{b.tekil} paylarını göster</summary>
                    <div className="mt-2 max-h-80 overflow-auto rounded-lg border border-border">
                      <table className="w-full text-sm"><thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground"><tr><th scope="col" className="px-3 py-2 font-medium">{b.tekil}</th><th scope="col" className="px-3 py-2 text-right font-medium">Toplam pay</th></tr></thead>
                        <tbody className="divide-y divide-border">{d.satirlar.map((s) => <tr key={s.daireKod}><th scope="row" className="px-3 py-1.5 text-left font-medium">{s.daireKod}</th><td className="px-3 py-1.5 text-right"><Tutar kurus={s.toplamKurus} tur="notr" /></td></tr>)}</tbody></table>
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Pencere acik={onayAcik} kapat={() => setOnayAcik(false)} baslik="Yakıt payı borç olarak yazılsın mı?" testid="uygula-pencere">
        <p className="mt-2 text-sm text-muted-foreground">{onizleme?.satirlar.length ?? 0} {b.yonelme} toplam {paraBicim(onizleme?.toplamKurus ?? 0)} borç yazılacak. Sonradan geri alabilirsiniz.</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setOnayAcik(false)}>Vazgeç</Button><Button onClick={uygula} disabled={bekliyor} data-testid="uygula-onayla">Evet, borçlandır</Button></div>
      </Pencere>
      <Pencere acik={geriAlId !== null} kapat={() => setGeriAlId(null)} baslik="Dağıtım geri alınsın mı?" testid="geri-al-pencere">
        <p className="mt-2 text-sm text-muted-foreground">{ilkBuyuk(b.cogulYonelme)} yazılan yakıt borçları silinir. Neden geri aldığınızı kısaca yazın.</p>
        <label className="mt-3 grid gap-1 text-sm font-medium">Gerekçe<Input value={gerekce} onChange={(e) => setGerekce(e.target.value)} data-testid="geri-al-gerekce" placeholder="örn. Fatura tutarı yanlış girildi" /></label>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setGeriAlId(null)}>Vazgeç</Button><Button onClick={geriAl} disabled={bekliyor || gerekce.trim().length < 3} data-testid="geri-al-onayla">Geri al</Button></div>
      </Pencere>
    </div>
  );
}
