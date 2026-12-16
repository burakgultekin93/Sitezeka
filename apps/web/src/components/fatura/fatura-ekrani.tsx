"use client";
import { useBirim } from "@/components/birim-baglam";
import * as React from "react";
import { ListeAltBilgi, ListeAraclari, topla, useListe } from "@/components/liste/liste-arac";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertCircle, CheckCircle2, FileText, Info, RotateCcw, ScanLine, Sparkles, X } from "lucide-react";
import type { FaturaAlani, FaturaTaslagi } from "@sitezeka/fatura";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { BosDurum } from "@/components/bos-durum";
import { YuklemeAlani } from "./yukleme-alani";
import { OkunanForm } from "./okunan-form";
import { DagitimTablosu } from "./dagitim-tablosu";
import { paraBicim, tarihBicim, tutarMetni, tutarMetniniCevir } from "@/lib/format";
import { ANAHTAR_ADI, TUR_ADI, type Anahtar, type FaturaForm, type FaturaSayfaVeri, type OkumaSonucu, type OnizlemeSeti } from "@/lib/veri/fatura-tipler";
import { GrupYonetimi, useGruplar } from "@/components/gider/grup-secici";
import type { GiderGrubuOzet } from "@/lib/veri/gider-yonetim";
import { faturaDemoSifirla, faturaOkuAction, faturaOnayla, yenidenHesapla } from "@/app/(yonetici)/faturalar/actions";

const ELLE_AD = "Elle girildi";
type Bildirim = { tur: "ok" | "hata"; mesaj: string; ozet?: boolean } | null;

function formdan(t: FaturaTaslagi): FaturaForm {
  return {
    tedarikci: t.tedarikci ?? "", faturaTuru: t.faturaTuru ?? "", donemBaslangic: t.donemBaslangic ?? "", donemBitis: t.donemBitis ?? "",
    sonOdemeTarihi: t.sonOdemeTarihi ?? "", tutar: t.tutarKurus === null ? "" : tutarMetni(t.tutarKurus), aboneNo: t.aboneNo ?? "",
  };
}

function Okunuyor() {
  return (
    <Card data-testid="okunuyor" role="status" aria-live="polite" className="overflow-hidden">
      <div className="grid gap-6 p-6 md:grid-cols-2">
        <div className="relative h-72 overflow-hidden rounded-lg bg-muted">
          <div className="absolute inset-x-6 top-6 grid gap-3">
            {Array.from({ length: 7 }, (_, i) => <div key={i} className="h-3 animate-pulse rounded bg-border" style={{ width: `${95 - i * 9}%` }} />)}
          </div>
          <div className="absolute inset-x-0 h-1 animate-[tara_1.4s_ease-in-out_infinite] bg-accent/70 shadow-[0_0_16px_var(--color-accent)]" />
        </div>
        <div className="flex flex-col justify-center gap-2">
          <p className="flex items-center gap-2 text-lg font-semibold"><ScanLine className="size-5 text-accent" aria-hidden /> Fatura okunuyor…</p>
          <p className="text-sm text-muted-foreground">Tedarikçi, tür, dönem, son ödeme ve tutar alanları çıkarılıyor. Her alan için ne kadar emin olduğumuzu da göstereceğiz.</p>
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-11 animate-pulse rounded-lg bg-muted" />)}
        </div>
      </div>
    </Card>
  );
}

export function FaturaEkrani({ veri, gruplar: gruplarIlk }: { veri: FaturaSayfaVeri; gruplar: GiderGrubuOzet[] }) {
  const { gruplar, yenile: gruplariYenile } = useGruplar(gruplarIlk);
  const [grupPenceresi, setGrupPenceresi] = React.useState(false);
  const b = useBirim();
  const router = useRouter();
  const fl = useListe(veri.giderler, (g) => `${g.tedarikci} ${TUR_ADI[g.tur] ?? g.tur} ${g.donem}`);
  const [okunuyor, setOkunuyor] = React.useState(false);
  const [bekliyor, basla] = React.useTransition();
  const [oku, setOku] = React.useState<OkumaSonucu | null>(null);
  const [form, setForm] = React.useState<FaturaForm | null>(null);
  const [duzenlenen, setDuzenlenen] = React.useState<Set<FaturaAlani>>(new Set());
  const [uyarilar, setUyarilar] = React.useState<FaturaTaslagi["uyarilar"]>([]);
  const [onizleme, setOnizleme] = React.useState<OnizlemeSeti>(null);
  const [anahtar, setAnahtar] = React.useState<Anahtar>("ARSA_PAYI");
  const [bildirim, setBildirim] = React.useState<Bildirim>(null);
  const [pencere, setPencere] = React.useState(false);
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const sayac = React.useRef(0);
  const ilkAnahtar = React.useRef("");

  React.useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (pencere && !d.open) d.showModal();
    if (!pencere && d.open) d.close();
  }, [pencere]);

  // Düzenleme sonrası uyarılar ve iki anahtarın dağıtımı sunucudan yeniden hesaplanır (kısa gecikmeyle).
  React.useEffect(() => {
    if (!form || !oku) return;
    const anahtarMetni = JSON.stringify([form.tedarikci, form.faturaTuru, form.donemBaslangic, form.donemBitis, form.sonOdemeTarihi, form.tutar, form.aboneNo]);
    if (anahtarMetni === ilkAnahtar.current) return;
    const no = ++sayac.current;
    const t = setTimeout(async () => {
      try {
        const s = await yenidenHesapla(form, oku.taslak.alanGuven);
        if (no !== sayac.current) return;
        setUyarilar(s.uyarilar);
        setOnizleme(s.onizleme);
        if (s.onizleme && !s.onizleme.ARSA_PAYI) setAnahtar("ESIT");
      } catch { /* önceki önizleme kalır */ }
    }, 350);
    return () => clearTimeout(t);
  }, [form, oku]);

  function sonucuAc(s: OkumaSonucu) {
    const f = formdan(s.taslak);
    ilkAnahtar.current = JSON.stringify([f.tedarikci, f.faturaTuru, f.donemBaslangic, f.donemBitis, f.sonOdemeTarihi, f.tutar, f.aboneNo]);
    setOku(s); setForm(f); setDuzenlenen(new Set()); setUyarilar(s.taslak.uyarilar); setOnizleme(s.onizleme); setAnahtar(s.onizleme && !s.onizleme.ARSA_PAYI ? "ESIT" : "ARSA_PAYI");
  }

  async function oku_(fd: FormData) {
    setBildirim(null);
    setOkunuyor(true);
    try {
      sonucuAc(await faturaOkuAction(fd));
    } catch {
      setBildirim({ tur: "hata", mesaj: "Fatura okunamadı; kaydedilmiş bir şey kaybolmadı. Tekrar deneyin ya da örnek fatura seçin." });
    }
    setOkunuyor(false);
  }
  const dosyaSecildi = (f: File) => { const fd = new FormData(); fd.set("dosya", f); void oku_(fd); };
  const ornekSecildi = (ad: string) => { const fd = new FormData(); fd.set("ornek", ad); void oku_(fd); };

  /** Elle giriş: boş form, aynı doğrulama ve aynı onay yolu (faturaOnayla). */
  function elleGir() {
    setBildirim(null);
    const bos: FaturaTaslagi = { tedarikci: null, faturaTuru: null, donemBaslangic: null, donemBitis: null, sonOdemeTarihi: null, tutarKurus: null, aboneNo: null, alanGuven: {}, uyarilar: [] };
    sonucuAc({ tamam: true, ad: ELLE_AD, gorsel: null, taslak: bos, onizleme: null });
  }

  function iptal() { setOku(null); setForm(null); setOnizleme(null); setUyarilar([]); }

  function degis(alan: FaturaAlani, kismi: Partial<FaturaForm>) {
    setForm((f) => (f ? { ...f, ...kismi } : f));
    setDuzenlenen((d) => new Set(d).add(alan));
  }

  const tutarKurus = form ? tutarMetniniCevir(form.tutar) : null;
  const hatalar = uyarilar.filter((u) => u.seviye === "HATA");
  const gosterilecek = uyarilar.filter((u) => u.kod !== "DUSUK_GUVEN" && u.kod !== "OKUNAMADI");
  const okunamadi = oku?.taslak.uyarilar.some((u) => u.kod === "OKUNAMADI") ?? false;
  const onaylanabilir = !!form && tutarKurus !== null && hatalar.length === 0 && form.tedarikci.trim() !== "" && form.faturaTuru !== "" && onizleme !== null;

  function onayla() {
    if (!form || !oku) return;
    basla(async () => {
      try {
        const s = await faturaOnayla(form, anahtar, oku.ad, oku.taslak.alanGuven);
        if (s.tamam) {
          setBildirim({ tur: "ok", mesaj: `${s.mesaj} Toplam ${paraBicim(s.toplamKurus ?? 0)}. ${b.tekil} bakiyeleri güncellendi.`, ozet: true });
          iptal();
        } else {
          setBildirim({ tur: "hata", mesaj: s.hatalar?.length ? `${s.mesaj} ${s.hatalar.join(" ")}` : s.mesaj });
        }
        sonraYenile(router);
      } catch {
        setBildirim({ tur: "hata", mesaj: "Kayıt tamamlanamadı. Hiçbir şey kaydedilmedi; tekrar deneyin." });
      }
      setPencere(false);
    });
  }

  function sifirla() {
    basla(async () => {
      try {
        const s = await faturaDemoSifirla();
        setBildirim({ tur: s.tamam ? "ok" : "hata", mesaj: s.mesaj });
        sonraYenile(router);
      } catch {
        setBildirim({ tur: "hata", mesaj: "Sıfırlanamadı. Tekrar deneyin." });
      }
    });
  }

  const bildirimKutusu = bildirim && (
    <div role={bildirim.tur === "hata" ? "alert" : "status"}
      className={`mb-4 flex flex-wrap items-center gap-3 rounded-lg border p-4 text-sm ${bildirim.tur === "ok" ? "border-success/30 bg-success-soft text-success-text" : "border-warning/40 bg-warning-soft text-warning-text"}`}>
      {bildirim.tur === "ok" ? <CheckCircle2 className="size-5 shrink-0" aria-hidden /> : <AlertCircle className="size-5 shrink-0" aria-hidden />}
      <span className="font-medium">{bildirim.mesaj}</span>
      {bildirim.ozet && (
        <span className="ml-auto flex gap-3">
          <Link href="/bakiye" className="font-semibold underline">Bakiyeleri gör</Link>
          <Link href="/panel" className="font-semibold underline">Panoya dön</Link>
        </span>
      )}
    </div>
  );

  if (okunuyor) return <>{bildirimKutusu}<Okunuyor /></>;

  // 2 + 3. adım: okunan alanlar ve dağıtım önizlemesi
  if (oku && form) {
    return (
      <div>
        {bildirimKutusu}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">{oku.ad === ELLE_AD ? "Elle giriş" : "Dosya"}: <span className="font-medium text-foreground">{oku.ad === ELLE_AD ? "bilgileri siz yazıyorsunuz" : oku.ad}</span></p>
          <Button variant="ghost" size="sm" onClick={iptal}><X /> Vazgeç, başka fatura seç</Button>
        </div>

        {okunamadi && (
          <div role="alert" data-testid="okunamadi" className="mb-4 flex items-start gap-3 rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">
            <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div><p className="font-semibold">Okunamadı, alanları elle girin</p><p>Bu görselden alan çıkaramadık. Aşağıdaki formu doldurarak devam edebilir ya da örnek faturalardan birini deneyebilirsiniz.</p></div>
          </div>
        )}
        {gosterilecek.length > 0 && (
          <ul aria-label="Uyarılar" data-testid="uyarilar" className="mb-4 grid gap-2">
            {gosterilecek.map((u, i) => (
              <li key={`${u.kod}-${i}`} className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${u.kod === "AI_NOTU" ? "border-accent/25 bg-accent-soft text-foreground" : "border-warning/40 bg-warning-soft text-warning-text"}`}>
                {u.kod === "AI_NOTU" ? <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden /> : <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />}
                <span><span className="font-semibold">{u.seviye === "HATA" ? "Düzeltin: " : u.kod === "AI_NOTU" ? "AI notu: " : "Dikkat: "}</span>{u.mesaj}</span>
              </li>
            ))}
          </ul>
        )}

        <div className={oku.ad === ELLE_AD ? "grid gap-4" : "grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"}>
          {oku.ad !== ELLE_AD && <Card className="self-start">
            <CardHeader><CardTitle>Fatura görseli</CardTitle></CardHeader>
            <CardContent>
              {oku.gorsel ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={oku.gorsel} alt={`Yüklenen fatura: ${oku.ad}`} className="w-full rounded-lg border border-border bg-white" />
              ) : (
                <div className="grid h-48 place-items-center rounded-lg bg-muted text-sm text-muted-foreground"><span className="flex items-center gap-2"><FileText className="size-5" aria-hidden /> Önizleme yok ({oku.ad})</span></div>
              )}
            </CardContent>
          </Card>}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">{oku.ad === ELLE_AD ? "Fatura bilgileri" : "Okunan alanlar"} {oku.ad !== ELLE_AD && <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent"><Sparkles className="size-3" aria-hidden /> AI okudu</span>}</CardTitle>
              <CardDescription>{oku.ad === ELLE_AD ? "Faturanın üzerindeki bilgileri girin. Tutar, dönem ve dağıtım aynı kurallarla doğrulanır." : "Sarı çerçeveli alanlardan emin değiliz; lütfen kontrol edin. Her alan düzenlenebilir."}</CardDescription>
            </CardHeader>
            <CardContent>
              <OkunanForm form={form} guven={oku.taslak.alanGuven} duzenlenen={duzenlenen} onDegis={degis} gruplar={gruplar} yonet={() => setGrupPenceresi(true)} />
              <GrupYonetimi acik={grupPenceresi} kapat={() => setGrupPenceresi(false)} gruplar={gruplar} yenile={gruplariYenile} eklendi={(g) => degis("faturaTuru", { faturaTuru: g.id })} />
            </CardContent>
          </Card>
        </div>

        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Dağıtım önizlemesi</CardTitle>
            <CardDescription>Faturanın {b.cogulYonelme} nasıl bölüneceği. Onaylamadan hiçbir bakiye değişmez.</CardDescription>
          </CardHeader>
          <CardContent>
            <DagitimTablosu set={onizleme} anahtar={anahtar} onAnahtar={setAnahtar} fatura={tutarKurus} />
            <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
              {!onaylanabilir && <p className="mr-auto flex items-center gap-1.5 text-sm text-muted-foreground"><Info className="size-4" aria-hidden /> Onay için tedarikçi, tür ve geçerli tutar gerekir.</p>}
              <Button variant="outline" onClick={iptal}>Vazgeç</Button>
              <Button data-testid="onayla-dagit" disabled={!onaylanabilir || bekliyor} onClick={() => setPencere(true)}><CheckCircle2 /> Onayla ve dağıt</Button>
            </div>
          </CardContent>
        </Card>

        <dialog ref={dialogRef} onClose={() => setPencere(false)} aria-labelledby="fatura-onay-baslik"
          className="m-auto w-[min(92vw,30rem)] rounded-[var(--radius-card)] border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-black/40">
          <div className="p-6">
            <h2 id="fatura-onay-baslik" className="text-lg font-semibold">Faturayı {b.cogulYonelme} dağıtın</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-muted p-4 text-sm">
              <dt className="text-muted-foreground">Tedarikçi</dt><dd className="text-right font-medium">{form.tedarikci}</dd>
              <dt className="text-muted-foreground">Tür</dt><dd className="text-right">{(() => { const g = gruplar.find((x) => x.id === form.faturaTuru); return g ? `${g.anaGrupAd ? `${g.anaGrupAd} › ` : ""}${g.ad}` : "-"; })()}</dd>
              <dt className="text-muted-foreground">Son ödeme</dt><dd className="text-right tabular-nums">{form.sonOdemeTarihi ? tarihBicim(form.sonOdemeTarihi) : "-"}</dd>
              <dt className="text-muted-foreground">Dağıtım anahtarı</dt><dd className="text-right">{ANAHTAR_ADI[anahtar]}</dd>
              <dt className="text-muted-foreground">{b.tekil} sayısı</dt><dd className="text-right tabular-nums" data-testid="onay-daire">{(onizleme?.[anahtar] ?? onizleme?.ESIT)?.ozet.dahilSayisi ?? 0}</dd>
              <dt className="text-muted-foreground">Toplam</dt><dd className="text-right text-lg font-semibold tabular-nums" data-testid="onay-tutar">{paraBicim(tutarKurus ?? 0)}</dd>
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">Gider kaydı oluşturulur ve her {b.tamlayan} borcuna payı yazılır. Kayıtlar denetim izine işlenir; sonradan düzeltme kaydıyla geri alınabilir.</p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setPencere(false)}>Vazgeç</Button>
              <Button data-testid="onayi-bitir" disabled={bekliyor} onClick={onayla}>{bekliyor ? "Kaydediliyor…" : "Evet, dağıt"}</Button>
            </div>
          </div>
        </dialog>
      </div>
    );
  }

  // 1. adım: liste + yükleme
  return (
    <div>
      {bildirimKutusu}
      <YuklemeAlani onElle={elleGir} onDosya={dosyaSecildi} onOrnek={ornekSecildi} ornekler={veri.ornekler} mesgul={bekliyor} />

      <Card className="mt-6">
        <CardHeader><CardTitle>Girilen faturalar</CardTitle><CardDescription>Onaylanıp {b.cogulYonelme} dağıtılmış faturalar.</CardDescription></CardHeader>
        <CardContent>
          {veri.giderler.length === 0 ? (
            <BosDurum ikon={FileText} baslik="Henüz fatura girilmedi" aciklama="Yukarıdan fotoğraf yükleyin, elle girin ya da örnek faturayı deneyin." />
          ) : (
            <div>
              <ListeAraclari liste={fl} aramaYer="Tedarikçi veya tür ara…" excel={{ baslik: "Girilen faturalar", dosya: "faturalar", sutunlar: [{ ad: "Tedarikçi", tur: "METIN" }, { ad: "Tür", tur: "METIN" }, { ad: "Dönem", tur: "METIN" }, { ad: "Dağıtım", tur: "METIN" }, { ad: "Tutar", tur: "TUTAR", topla: true }], satirlar: fl.suzulen.map((g) => [g.tedarikci, TUR_ADI[g.tur] ?? g.tur, g.donem.split("-").reverse().join("."), ANAHTAR_ADI[g.anahtar] ?? "", g.tutarKurus]) }} />
              <KaydirmaliTablo etiket="Girilen faturalar" tabloTestId="gider-tablosu" tabloClassName="text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr><th className="py-2 pr-3 font-medium">Tedarikçi</th><th className="py-2 pr-3 font-medium">Tür</th><th className="py-2 pr-3 font-medium">Dönem</th><th className="py-2 pr-3 font-medium">Dağıtım</th><th className="py-2 text-right font-medium">Tutar</th></tr>
                </thead>
                <tbody>
                  {fl.gorunen.map((g) => (
                    <tr key={g.id} className="border-t border-border">
                      <td className="py-3 pr-3 font-medium">{g.tedarikci}</td>
                      <td className="py-3 pr-3">{TUR_ADI[g.tur] ?? g.tur}</td>
                      <td className="py-3 pr-3 tabular-nums">{g.donem.split("-").reverse().join(".")}</td>
                      <td className="py-3 pr-3 text-muted-foreground">{ANAHTAR_ADI[g.anahtar]}</td>
                      <td className="py-3 text-right font-medium tabular-nums">{paraBicim(g.tutarKurus)}</td>
                    </tr>
                  ))}
                </tbody>
              </KaydirmaliTablo>
              <ListeAltBilgi liste={fl} toplamlar={[{ etiket: "Tutar", kurus: topla(fl.suzulen, (g) => g.tutarKurus) }]} />
            </div>
          )}
        </CardContent>
      </Card>
      {veri.demoMode && (
        <div className="mt-4">
          <Button variant="ghost" size="sm" disabled={bekliyor} onClick={sifirla}><RotateCcw /> Demo verisini sıfırla</Button>
        </div>
      )}
    </div>
  );
}
