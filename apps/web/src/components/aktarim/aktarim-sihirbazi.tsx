"use client";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, ShieldAlert, Undo2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Pencere } from "@/components/ui/pencere";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { paraBicim } from "@/lib/format";
import { aktarimOnizle, aktarimUygula } from "@/lib/veri/aktarim-actions";
import type { Bicim, Esleme, HedefTur, OnizleSecenek, OnizleSonuc, UygulaSonuc } from "@/lib/veri/aktarim";
import { GeriAlPenceresi } from "./gecmis";
import { SONUC_ETIKET, TUR_ACIKLAMA, TUR_BASLIK, satirAyir, type AlanListesi } from "./ortak";

const ADIMLAR = ["Ne aktaracaksınız?", "Dosya", "Sütunlar", "Kontrol", "Sonuç"];
const TURLER: HedefTur[] = ["DAIRE_MALIK", "DEVIR", "BANKA"];
const MAX_BAYT = 5 * 1024 * 1024;

export function AktarimSihirbazi({ alanlar, hedefAd, hedefDemo }: { alanlar: AlanListesi; hedefAd: string; hedefDemo: boolean }) {
  const router = useRouter();
  const [adim, setAdim] = React.useState(1);
  const [tur, setTur] = React.useState<HedefTur>(hedefDemo ? "BANKA" : "DAIRE_MALIK");
  const [yonetimcell, setYonetimcell] = React.useState(false);
  const [dosya, setDosya] = React.useState<File | null>(null);
  const [yanit, setYanit] = React.useState<OnizleSonuc | null>(null);
  const [esleme, setEsleme] = React.useState<Esleme>({});
  const [secenek, setSecenek] = React.useState<OnizleSecenek>({ hataliAtla: false, mod: "GUNCELLE" });
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const [onayAcik, setOnayAcik] = React.useState(false);
  const [dayanak, setDayanak] = React.useState(false);
  const [sonuc, setSonuc] = React.useState<UygulaSonuc | null>(null);
  const [geriAlAcik, setGeriAlAcik] = React.useState(false);
  const [geriAlindi, setGeriAlindi] = React.useState<string | null>(null);
  const [surukle, setSurukle] = React.useState(false);

  const bicim: Bicim = yonetimcell && tur !== "BANKA" ? "YONETIMCELL_TAHMINI" : "SITEZEKA_SABLONU";
  const turKapali = (t: HedefTur) => hedefDemo && t !== "BANKA";

  function form(f: File, e?: Esleme, s?: OnizleSecenek) {
    const fd = new FormData();
    fd.set("dosya", f); fd.set("tur", tur); fd.set("bicim", bicim);
    if (e) fd.set("esleme", JSON.stringify(e));
    fd.set("secenek", JSON.stringify(s ?? secenek));
    return fd;
  }

  function onizle(f: File, e?: Esleme, s?: OnizleSecenek, sonra?: () => void) {
    setHata(null);
    basla(async () => {
      const r = await aktarimOnizle(form(f, e, s));
      if (!r.ok) { setHata(r.hata); return; }
      setYanit(r.sonuc); setEsleme(r.sonuc.esleme); sonra?.();
    });
  }

  function dosyaSec(f: File | undefined | null) {
    if (!f) return;
    const uz = f.name.toLowerCase().split(".").pop();
    if (uz === "xls") { setHata("Eski .xls biçimi okunamaz. Excel'de 'Farklı kaydet → Excel Çalışma Kitabı (.xlsx)' ile kaydedip yeniden yükleyin."); return; }
    if (uz !== "xlsx" && uz !== "csv") { setHata("Yalnız .xlsx veya .csv dosyası yükleyebilirsiniz."); return; }
    if (f.size > MAX_BAYT) { setHata("Dosya 5 MB'tan büyük. Dosyayı bölerek yükleyin."); return; }
    setDosya(f); setYanit(null);
    onizle(f, undefined, secenek, () => setAdim(3));
  }

  function eslemeDegis(alan: string, deger: string) {
    if (!dosya) return;
    const yeni = { ...esleme };
    if (deger === "") delete yeni[alan]; else yeni[alan] = Number(deger);
    setEsleme(yeni);
    onizle(dosya, yeni);
  }
  function secenekDegis(k: Partial<OnizleSecenek>) {
    const s = { ...secenek, ...k };
    setSecenek(s);
    if (dosya) onizle(dosya, esleme, s);
  }

  function uygula() {
    if (!dosya) return;
    setHata(null);
    basla(async () => {
      const r = await aktarimUygula(form(dosya, esleme));
      if (!r.ok) { setOnayAcik(false); setHata(r.hata); return; }
      setOnayAcik(false); setSonuc(r.sonuc); setAdim(5); sonraYenile(router);
    });
  }

  function bastan() {
    setAdim(1); setDosya(null); setYanit(null); setEsleme({}); setSonuc(null); setHata(null); setDayanak(false); setGeriAlindi(null);
    setSecenek({ hataliAtla: false, mod: "GUNCELLE" });
  }

  const o = yanit?.onizleme;
  const kesirOneri = !!o?.hatalar.some((h) => h.kod === "ARSA_SAYI" && h.oneri);
  const zorunluEksik = yanit?.tahmin.eksikZorunlu.filter((ad) => !Object.keys(esleme).some((a) => alanlar[tur].find((x) => x.alan === a)?.ad === ad)) ?? [];

  return (
    <div>
      <ol className="mb-6 flex flex-wrap gap-2" aria-label="Adımlar">
        {ADIMLAR.map((a, i) => (
          <li key={a} aria-current={adim === i + 1 ? "step" : undefined}
            className={cn("flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm", adim === i + 1 ? "border-primary bg-primary-soft font-semibold text-primary" : adim > i + 1 ? "border-border bg-card text-foreground" : "border-border bg-card text-muted-foreground")}>
            <span className="grid size-5 place-items-center rounded-full bg-muted text-xs tabular-nums">{adim > i + 1 ? "✓" : i + 1}</span>{a}
          </li>
        ))}
      </ol>

      {hedefDemo && (
        <div role="note" data-testid="demo-uyari" className="mb-5 flex gap-3 rounded-[var(--radius-card)] border border-warning/40 bg-warning-soft p-4 text-sm">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning-text" aria-hidden />
          <p><strong>Demo sitesine aktarım kapalı.</strong> Demo verisi bozulmasın diye {hedefAd} sitesine yalnız banka hareketi aktarılabilir. Daire ve devir aktarımı için önce <Link href="/kurulum" className="font-semibold underline">yeni bir site kurun</Link>; ardından üstteki site seçiciden o siteyi seçin.</p>
        </div>
      )}

      {hata && <p role="alert" data-testid="aktarim-hata" className="mb-4 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{hata}</p>}

      {adim === 1 && (
        <section aria-labelledby="a1" className="space-y-5">
          <h2 id="a1" className="text-lg font-semibold">Ne aktaracaksınız?</h2>
          <div role="radiogroup" aria-labelledby="a1" className="grid gap-3 md:grid-cols-3">
            {TURLER.map((t) => (
              <label key={t} className={cn("flex min-h-24 cursor-pointer flex-col gap-1 rounded-[var(--radius-card)] border bg-card p-4 shadow-card focus-within:ring-2 focus-within:ring-primary", tur === t ? "border-primary ring-1 ring-primary" : "border-border", turKapali(t) && "cursor-not-allowed opacity-50")}>
                <input type="radio" name="tur" value={t} checked={tur === t} disabled={turKapali(t)} onChange={() => setTur(t)} className="sr-only" data-testid={`tur-${t}`} />
                <span className="font-semibold">{TUR_BASLIK[t]}</span>
                <span className="text-sm text-muted-foreground">{TUR_ACIKLAMA[t]}</span>
                {turKapali(t) && <Badge tone="warning" className="mt-1 w-fit">Demo sitesine aktarım kapalı</Badge>}
              </label>
            ))}
          </div>
          <Card><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium">Hazır şablonla başlayın</p>
              <p className="text-sm text-muted-foreground">Başlıklar, örnek satırlar ve açıklama sayfası hazır gelir; doldurup yükleyin.</p>
            </div>
            <a href={`/api/aktarim/sablon?tur=${tur}`} download data-testid="sablon-indir" className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted"><Download className="size-4" aria-hidden />Şablonu indir (.xlsx)</a>
          </CardContent></Card>
          {tur !== "BANKA" && (
            <fieldset className="rounded-[var(--radius-card)] border border-border bg-card p-4">
              <legend className="px-1 font-medium">Başka bir programdan mı geçiyorsunuz?</legend>
              <p className="mb-2 text-sm text-muted-foreground">Önceki programınızdan aldığınız Excel dosyasını olduğu gibi yükleyin; sütunları otomatik tanımaya çalışırız, önizlemede kontrol edin.</p>
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="radio" name="gecis" checked={!yonetimcell} onChange={() => setYonetimcell(false)} className="size-5" data-testid="gecis-hayir" />
                <span>Hayır, Doku şablonunu kullanıyorum</span>
              </label>
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="radio" name="gecis" checked={yonetimcell} onChange={() => setYonetimcell(true)} className="size-5" data-testid="gecis-evet" />
                <span>Evet, önceki programımın Excel&apos;ini yükleyeceğim</span>
              </label>
              {yonetimcell && <Badge tone="warning" className="mt-2">Önceki programın sütun adları tahminidir, sütunlar doğrulanmadı — eşleştirme adımında kontrol edin.</Badge>}
            </fieldset>
          )}
          <div className="flex justify-end"><Button onClick={() => { setHata(null); setAdim(2); }} data-testid="adim1-devam">Devam</Button></div>
        </section>
      )}

      {adim === 2 && (
        <section aria-labelledby="a2" className="space-y-4">
          <h2 id="a2" className="text-lg font-semibold">Dosyanızı yükleyin</h2>
          <label onDragOver={(e) => { e.preventDefault(); setSurukle(true); }} onDragLeave={() => setSurukle(false)}
            onDrop={(e) => { e.preventDefault(); setSurukle(false); dosyaSec(e.dataTransfer.files[0]); }}
            className={cn("flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border-2 border-dashed bg-card p-8 text-center focus-within:ring-2 focus-within:ring-primary", surukle ? "border-primary bg-primary-soft" : "border-border")}>
            <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><Upload className="size-7" aria-hidden /></span>
            <span className="text-base font-semibold">{bekliyor ? "Dosya okunuyor…" : "Dosyayı buraya sürükleyin ya da seçmek için tıklayın"}</span>
            <span className="text-sm text-muted-foreground">.xlsx veya .csv · en çok 5 MB · en çok 5.000 satır</span>
            <input type="file" accept=".xlsx,.csv" className="sr-only" data-testid="dosya-girdi" disabled={bekliyor} onChange={(e) => dosyaSec(e.target.files?.[0])} />
          </label>
          <p className="text-sm text-muted-foreground">Dosyanız yalnız aktarım sırasında işlenir, saklanmaz. TC kimlik numarası sütunu varsa otomatik olarak alınmaz.</p>
          <div className="flex justify-between"><Button variant="outline" onClick={() => setAdim(1)}>Geri</Button></div>
        </section>
      )}

      {adim === 3 && yanit && (
        <section aria-labelledby="a3" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="a3" className="text-lg font-semibold">Sütunları eşleştirin</h2>
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><FileSpreadsheet className="size-4" aria-hidden />{dosya?.name} · başlık satırı {yanit.baslikSatiri}</p>
          </div>
          <p className="text-sm text-muted-foreground">Sütunları sizin için tahmin ettik. Yanlış olanı listeden değiştirin; <span className="text-danger">*</span> işaretliler zorunludur.</p>
          {yanit.tahmin.bicimEtiketi && <Badge tone="warning">Önceki programın sütun adları tahminidir ({yanit.tahmin.bicimEtiketi})</Badge>}
          <Card className="divide-y divide-border">
            {alanlar[tur].map((a) => {
              const sec = esleme[a.alan];
              const t = yanit.tahmin.eslemeler.find((x) => x.alan === a.alan);
              const otomatik = t && t.sutun === sec;
              const eksik = a.zorunlu && sec === undefined;
              return (
                <div key={a.alan} data-testid={`esleme-${a.alan}`} className="grid items-center gap-2 p-4 md:grid-cols-[14rem_1fr_16rem]">
                  <label htmlFor={`es-${a.alan}`} className="text-sm font-medium">{a.ad}{a.zorunlu && <span className="text-danger" aria-label="zorunlu"> *</span>}</label>
                  <Select id={`es-${a.alan}`} value={sec === undefined ? "" : String(sec)} onChange={(e) => eslemeDegis(a.alan, e.target.value)} disabled={bekliyor} aria-invalid={eksik}>
                    <option value="">— Aktarılmayacak —</option>
                    {yanit.basliklar.map((b, i) => b ? <option key={i} value={i}>{b}</option> : null)}
                  </Select>
                  <div className="text-sm">
                    {otomatik ? <Badge tone={t.guven >= 0.85 ? "success" : "warning"} title={t.gerekce}>Otomatik · %{Math.round(t.guven * 100)} · {t.gerekce}</Badge>
                      : sec !== undefined ? <Badge tone="primary">Elle seçildi</Badge>
                      : eksik ? <span role="alert" className="font-medium text-danger">Bu alan eşleşmedi</span> : <span className="text-muted-foreground">İsteğe bağlı</span>}
                  </div>
                </div>
              );
            })}
          </Card>
          {yanit.tahmin.yoksayilan.map((y) => (
            <p key={y.sutun} data-testid="kvkk-rozet" className="flex flex-wrap items-center gap-2 rounded-lg bg-muted px-4 py-3 text-sm">
              <ShieldAlert className="size-5 text-primary" aria-hidden /><strong>{y.baslik}</strong><Badge tone="primary">Bu sütun alınmayacak (KVKK)</Badge><span className="text-muted-foreground">Kimlik numarası gibi gereksiz kişisel veriler okunmaz ve saklanmaz.</span>
            </p>
          ))}
          {zorunluEksik.length > 0 && <p role="alert" className="text-sm font-medium text-danger">Zorunlu alan eşleşmedi: {zorunluEksik.join(", ")}.</p>}
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => { setAdim(2); setYanit(null); }}>Başka dosya seç</Button>
            <Button onClick={() => setAdim(4)} disabled={bekliyor} data-testid="adim3-devam">Kontrol et</Button>
          </div>
        </section>
      )}

      {adim === 4 && yanit && o && (
        <section aria-labelledby="a4" className="space-y-5">
          <h2 id="a4" className="text-lg font-semibold">Önizleme ve kontrol</h2>
          <p className="text-sm text-muted-foreground">Henüz hiçbir şey kaydedilmedi. Aşağıdakini onaylarsanız bunlar yapılacak.</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="ozet">
            <Ozet etiket="Eklenecek" deger={o.eklenecek} ton="success" id="eklenecek" />
            <Ozet etiket="Güncellenecek" deger={o.guncellenecek} ton="primary" id="guncellenecek" />
            <Ozet etiket="Atlanan" deger={o.atlanan} ton="neutral" id="atlanan" />
            <Ozet etiket="Hatalı satır" deger={o.hatali} ton={o.hatali ? "warning" : "neutral"} id="hatali" />
          </div>
          <p className="text-sm" data-testid="ozet-metin">{o.ozet}{o.kisiEklenecek > 0 && ` · ${o.kisiEklenecek} kişi eklenecek`}</p>
          {o.devirFisi && (
            <p className="text-sm">Devir toplamı: <strong className="tabular-nums text-warning-text">{paraBicim(o.devirFisi.borcToplamKurus)}</strong> borç · <strong className="tabular-nums text-success-text">{paraBicim(o.devirFisi.alacakToplamKurus)}</strong> alacak</p>
          )}
          {tur === "DEVIR" && (
            <div className="max-w-xs">
              <label htmlFor="acilis" className="text-sm font-medium">Açılış tarihi (dosyada tarih yoksa)</label>
              <TarihAlani id="acilis" value={secenek.acilisTarihi ?? ""} onChange={(e) => secenekDegis({ acilisTarihi: e.target.value || undefined })} className="mt-1" />
            </div>
          )}
          {[...yanit.uyarilar, ...o.genelUyarilar].map((u, i) => (
            <p key={i} className="flex gap-2 rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-text"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{u}</p>
          ))}

          {o.hatalar.length > 0 ? (
            <div data-testid="hata-bolumu" className="space-y-3">
              <h3 className="font-semibold">Düzeltilmesi gereken satırlar</h3>
              <Card className="max-h-96 overflow-auto">
                <Table>
                  <THead><TR><TH align="right">Satır</TH><TH>Sorun</TH><TH>Öneri</TH></TR></THead>
                  <TBody>
                    {o.hatalar.slice(0, 100).map((h, i) => {
                      const s = satirAyir(h.mesaj);
                      return <TR key={i} data-testid="hata-satiri"><TD align="right" className="tabular-nums font-semibold">{s.no ?? "—"}</TD><TD>{s.metin}</TD><TD className="text-muted-foreground">{h.oneri ? `Şöyle olabilir: ${h.oneri}` : ""}</TD></TR>;
                    })}
                  </TBody>
                </Table>
              </Card>
              {o.hatalar.length > 100 && <p className="text-sm text-muted-foreground">… ve {o.hatalar.length - 100} hata daha. Önce yukarıdakileri düzeltin.</p>}
              {kesirOneri && (
                <Button variant="outline" onClick={() => secenekDegis({ kesirOku: true })} disabled={bekliyor} data-testid="kesir-oku">«1/48» gibi arsa paylarını pay/payda olarak oku</Button>
              )}
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4">
                <input type="checkbox" checked={!!secenek.hataliAtla} onChange={(e) => secenekDegis({ hataliAtla: e.target.checked })} className="mt-1 size-5" data-testid="hatali-atla" />
                <span><span className="font-medium">Hatalı satırları atla, kalanını aktar</span><span className="block text-sm text-muted-foreground">Varsayılan: hiçbir hata kalmadan aktarılmaz. Bunu seçerseniz hatalı satırlar aktarılmaz; sonra elle ekleyebilirsiniz.</span></span>
              </label>
            </div>
          ) : (
            <p className="flex items-center gap-2 text-sm font-medium text-success-text" data-testid="hata-yok"><CheckCircle2 className="size-5" aria-hidden />Hatalı satır yok.</p>
          )}

          {tur === "DAIRE_MALIK" && (
            <div className="max-w-sm">
              <label htmlFor="mod" className="text-sm font-medium">Dosyadaki daire zaten kayıtlıysa</label>
              <Select id="mod" value={secenek.mod ?? "GUNCELLE"} onChange={(e) => secenekDegis({ mod: e.target.value as "GUNCELLE" | "ATLA" })} className="mt-1">
                <option value="GUNCELLE">Yalnız boş bilgilerini doldur</option>
                <option value="ATLA">Hiç dokunma (atla)</option>
              </Select>
            </div>
          )}
          {yanit.ilkSatirlar.length > 0 && (
            <details className="rounded-lg border border-border bg-card p-3">
              <summary className="min-h-9 cursor-pointer text-sm font-medium">Dosyanın ilk satırları</summary>
              <div className="mt-2 overflow-x-auto"><Table>
                <THead><TR>{yanit.basliklar.map((b, i) => <TH key={i}>{b || "—"}</TH>)}</TR></THead>
                <TBody>{yanit.ilkSatirlar.map((s, i) => <TR key={i}>{yanit.basliklar.map((_, j) => <TD key={j}>{s[j] == null ? "" : s[j] instanceof Date ? (s[j] as Date).toLocaleDateString("tr-TR") : String(s[j])}</TD>)}</TR>)}</TBody>
              </Table></div>
            </details>
          )}
          {!o.uygulanabilir && o.engel && <p role="alert" data-testid="engel" className="text-sm font-medium text-danger">{o.engel}</p>}
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setAdim(3)}>Eşleştirmeye dön</Button>
            <Button onClick={() => { setDayanak(false); setOnayAcik(true); }} disabled={!o.uygulanabilir || bekliyor} data-testid="adim4-devam">Aktarımı onayla…</Button>
          </div>
        </section>
      )}

      {adim === 5 && sonuc && (
        <section aria-labelledby="a5" className="space-y-4" data-testid="sonuc">
          <div className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-success/30 bg-success-soft px-6 py-10 text-center">
            <CheckCircle2 className="size-10 text-success-text" aria-hidden />
            <h2 id="a5" className="text-xl font-semibold" data-testid="sonuc-baslik">{geriAlindi ? "Aktarım geri alındı" : `${sonuc.sayilar.eklenen + sonuc.sayilar.guncellenen} ${SONUC_ETIKET[tur]} ${tur === "DEVIR" ? "işlendi" : sonuc.sayilar.guncellenen && !sonuc.sayilar.eklenen ? "güncellendi" : "eklendi"}`}</h2>
            <p className="text-sm text-muted-foreground">{geriAlindi ?? `${sonuc.ozet}${sonuc.sayilar.atlanan ? ` · ${sonuc.sayilar.atlanan} satır atlandı` : ""}${sonuc.fisNo ? ` · açılış fişi no ${sonuc.fisNo}` : ""}`}</p>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="outline" onClick={() => setGeriAlAcik(true)} disabled={!!geriAlindi} data-testid="sonuc-geri-al"><Undo2 aria-hidden />Geri al</Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={bastan}>Yeni aktarım</Button>
              <LinkButton href={tur === "BANKA" ? "/banka" : "/daireler"}>Sonucu gör</LinkButton>
            </div>
          </div>
        </section>
      )}

      <Pencere acik={onayAcik} kapat={() => setOnayAcik(false)} baslik="Aktarımı onaylıyor musunuz?" testid="aktarim-onay-pencere">
        <p className="mt-3 text-sm">{o?.ozet}{o && o.hatali > 0 && secenek.hataliAtla && ` (${o.hatali} hatalı satır atlanacak)`}</p>
        <p className="mt-2 text-sm text-muted-foreground">Hedef site: <strong>{hedefAd}</strong>. Aktarım tek işlemle yapılır; sorun çıkarsa hiçbir kayıt eklenmez. Sonradan geri alabilirsiniz.</p>
        <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={dayanak} onChange={(e) => setDayanak(e.target.checked)} className="mt-0.5 size-5" data-testid="dayanak" />
          <span>Bu kişisel verileri sisteme aktarmak için hukuki dayanağım olduğunu onaylıyorum (KVKK).</span>
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOnayAcik(false)} disabled={bekliyor}>Vazgeç</Button>
          <Button onClick={uygula} disabled={!dayanak || bekliyor} data-testid="aktar-onayla">{bekliyor ? "Aktarılıyor…" : "Aktar"}</Button>
        </div>
      </Pencere>
      <GeriAlPenceresi hedef={geriAlAcik && sonuc && dosya ? { islemId: sonuc.islemId, dosyaAdi: dosya.name } : null} kapat={() => setGeriAlAcik(false)} bitti={(m) => { setGeriAlAcik(false); setGeriAlindi(m); sonraYenile(router); }} />
    </div>
  );
}

function Ozet({ etiket, deger, ton, id }: { etiket: string; deger: number; ton: "success" | "primary" | "neutral" | "warning"; id: string }) {
  const renk = { success: "text-success-text", primary: "text-primary", neutral: "text-foreground", warning: "text-warning-text" }[ton];
  return (
    <div className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card" data-testid={`ozet-${id}`}>
      <p className="text-sm text-muted-foreground">{etiket}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", renk)}>{deger}</p>
    </div>
  );
}
