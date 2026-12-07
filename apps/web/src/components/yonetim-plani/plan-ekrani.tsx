"use client";
// Ayarlar > Yönetim planı: 1) dosya yükle  2) temel bilgiler  3) öneriler. AI yok (Aşama 1); her ayar değişikliği yöneticinin onayıyla.
import * as React from "react";
import { AlertCircle, CheckCircle2, ClipboardCheck, FileText, History, Lock, UploadCloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { tarihBicim } from "@/lib/format";
import { alanlariKaydet, kontrolEt, planSurumu, planYukle } from "@/lib/veri/yonetim-plani-actions";
import type { BelgeBilgisi, OneriKart, PlanDurumu, PlanOzet } from "@/lib/veri/yonetim-plani";
import type { PlanAlanlari } from "@sitezeka/yonetim-plani";
import { AlanFormu } from "./alan-formu";
import { ALANLAR, alanMetni, alanlardanForma, formdanAlanlara, type FormTam } from "./alan-tanimlari";
import { OneriKartlari } from "./oneri-kartlari";

const MAKS = 8 * 1024 * 1024;
const UZANTI = ["pdf", "docx", "jpg", "jpeg"];

function dosyaHatasi(f: File): string | null {
  const uz = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (!UZANTI.includes(uz)) return "Bu dosya türü desteklenmiyor. PDF, Word (DOCX) ya da JPG yükleyin.";
  if (f.size === 0) return "Dosya boş görünüyor. Başka bir dosya seçin.";
  if (f.size > MAKS) return `Dosya çok büyük (${(f.size / 1024 / 1024).toFixed(1).replace(".", ",")} MB). En çok 8 MB yükleyebilirsiniz.`;
  return null;
}
const tarihKisa = (iso: string) => tarihBicim(iso.slice(0, 10));

function Adim({ no, baslik, children, id }: { no: number; baslik: string; children: React.ReactNode; id?: string }) {
  return (
    <section aria-labelledby={`adim-${no}`} id={id} className="scroll-mt-20">
      <h2 id={`adim-${no}`} className="mb-3 flex items-center gap-3 text-lg font-semibold">
        <span className="grid size-8 place-items-center rounded-full bg-primary text-sm text-primary-foreground" aria-hidden>{no}</span>{baslik}
      </h2>
      {children}
    </section>
  );
}

export function PlanEkrani({ ilk, yazmaNedeni }: { ilk: PlanDurumu; yazmaNedeni: string | null }) {
  const [belge, setBelge] = React.useState<BelgeBilgisi | null>(ilk.belge);
  const [form, setForm] = React.useState<FormTam>(() => alanlardanForma(ilk.alanlar));
  const [oneriler, setOneriler] = React.useState<OneriKart[]>(ilk.oneriler);
  const [surumler, setSurumler] = React.useState<PlanOzet[]>(ilk.surumler);
  const [kaydedildi, setKaydedildi] = React.useState<boolean>(!!ilk.guncel);
  const [kontrolEdildi, setKontrolEdildi] = React.useState<boolean>(ilk.guncel?.durum === "KONTROL_EDILDI");
  const [kontrolde, setKontrolde] = React.useState(false);
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [yuklemeHatasi, setYuklemeHatasi] = React.useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = React.useState(false);
  const [kaydediyor, setKaydediyor] = React.useState(false);
  const [surukle, setSurukle] = React.useState(false);
  const [eskiSurum, setEskiSurum] = React.useState<{ plan: PlanOzet; alanlar: PlanAlanlari; oneriler: OneriKart[] } | null>(null);
  const dosyaRef = React.useRef<HTMLInputElement>(null);
  const sonucRef = React.useRef<HTMLDivElement>(null);
  const pasif = !!yazmaNedeni;
  const guncel = surumler[0] ?? null;

  async function yukle(f: File | undefined) {
    if (!f || pasif) return;
    setYuklemeHatasi(null);
    const h = dosyaHatasi(f);
    if (h) return setYuklemeHatasi(h);
    setYukleniyor(true);
    const fd = new FormData(); fd.set("dosya", f);
    const r = await planYukle(fd);
    setYukleniyor(false);
    if (dosyaRef.current) dosyaRef.current.value = "";
    if (!r.ok) return setYuklemeHatasi(r.hata);
    setBelge(r.belge); setMesaj(null);
  }

  async function kaydet() {
    setHata(null); setMesaj(null);
    const d = formdanAlanlara(form);
    if ("hata" in d) return setHata(d.hata);
    if (Object.keys(d.alanlar).length === 0) return setHata("Henüz hiçbir alan doldurulmadı. Bildiğiniz bir alanı doldurun ya da \"Planda yok / Emin değilim\" işaretleyin.");
    setKaydediyor(true);
    const r = await alanlariKaydet({ alanlar: d.alanlar, belgeId: belge?.id ?? null });
    setKaydediyor(false);
    if (!r.ok) return setHata(r.hata);
    setOneriler(r.oneriler); setKaydedildi(true); setKontrolEdildi(true); setEskiSurum(null);
    setSurumler((l) => [r.plan, ...l.filter((x) => x.id !== r.plan.id).map((x) => (x.durum === "ARSIV" ? x : { ...x, durum: "ARSIV" as const }))]);
    setMesaj(`Sürüm ${r.plan.surum} kaydedildi. Önceki sürümler silinmedi; aşağıdaki listeden görebilirsiniz.`);
    requestAnimationFrame(() => sonucRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function kontrolCalistir() {
    setHata(null); setMesaj(null); setKontrolde(true);
    const r = await kontrolEt();
    setKontrolde(false);
    if (!r.ok) return setHata(r.hata);
    setOneriler(r.oneriler); setKontrolEdildi(true);
    setSurumler((l) => l.map((x) => (x.id === r.plan.id ? r.plan : x)));
  }

  async function surumAc(n: number) {
    setHata(null);
    const r = await planSurumu(n);
    if (!r.ok || !r.surum) return setHata(r.ok ? "Sürüm bulunamadı." : r.hata);
    setEskiSurum(r.surum);
  }

  return (
    <div className="space-y-8">
      {pasif && (
        <p role="note" className="flex items-start gap-2 rounded-lg border border-border bg-muted px-4 py-3 text-sm" data-testid="plan-salt-okunur"><Lock className="mt-0.5 size-4 shrink-0" aria-hidden /><span><b className="font-semibold">Bu sayfa şu an yalnız okunur.</b> {yazmaNedeni}</span></p>
      )}

      <Adim no={1} baslik="Planı yükleyin">
        <Card className="p-4 sm:p-5">
          {belge && (
            <div className="mb-4 flex items-center gap-3 rounded-lg bg-primary-soft px-3 py-3" data-testid="plan-belge">
              <FileText className="size-5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{belge.baslik}</p>
                <p className="text-xs text-muted-foreground">{belge.uzanti.toUpperCase()} · {tarihKisa(belge.tarih)} yüklendi</p>
              </div>
              <CheckCircle2 className="size-5 shrink-0 text-success" aria-label="Yüklendi" />
            </div>
          )}
          <div
            onDragOver={(e) => { e.preventDefault(); if (!pasif) setSurukle(true); }} onDragLeave={() => setSurukle(false)}
            onDrop={(e) => { e.preventDefault(); setSurukle(false); void yukle(e.dataTransfer.files[0]); }}
            className={cn("flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors", surukle ? "border-primary bg-primary-soft" : "border-border", pasif && "opacity-60")} data-testid="yukleme-alani">
            <UploadCloud className="size-8 text-primary" aria-hidden />
            <p className="text-sm font-medium">{belge ? "Başka bir dosya yüklemek için sürükleyin" : "Yönetim planı dosyasını buraya sürükleyin"}</p>
            <p className="text-xs text-muted-foreground">PDF, Word (DOCX) veya JPG · en çok 8 MB</p>
            <input ref={dosyaRef} id="plan-dosya" type="file" accept=".pdf,.docx,.jpg,.jpeg" className="sr-only" disabled={pasif || yukleniyor} onChange={(e) => void yukle(e.target.files?.[0])} data-testid="plan-dosya" aria-label="Plan dosyası seç" />
            <Button variant="outline" disabled={pasif || yukleniyor} onClick={() => dosyaRef.current?.click()} data-testid="dosya-sec">{yukleniyor ? "Yükleniyor…" : belge ? "Dosyayı değiştir" : "Dosya seç"}</Button>
          </div>
          {yuklemeHatasi && <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text" data-testid="yukleme-hata"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{yuklemeHatasi}</p>}
          <p className="mt-3 text-xs text-muted-foreground">Plan kişisel veri içerebilir; yalnız sunucunuzda saklanır, sakinlere gösterilmez. Bu aşamada dosya otomatik okunmaz: aşağıdaki bilgileri planı görerek siz girersiniz.</p>
        </Card>
      </Adim>

      <Adim no={2} baslik="Planda yazanları işaretleyin">
        <AlanFormu form={form} setForm={setForm} pasif={pasif} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={kaydet} disabled={pasif || kaydediyor} data-testid="plan-kaydet" aria-describedby={pasif ? "plan-salt-okunur-not" : undefined}>
            <ClipboardCheck aria-hidden />{kaydediyor ? "Kaydediliyor…" : kaydedildi ? "Yeni sürüm olarak kaydet ve kontrol et" : "Kaydet ve kontrol et"}
          </Button>
          {pasif && <span id="plan-salt-okunur-not" className="text-sm text-muted-foreground">{yazmaNedeni}</span>}
        </div>
        {hata && <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text" data-testid="plan-hata"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}
      </Adim>

      <div ref={sonucRef} className="scroll-mt-20">
        <Adim no={3} baslik="Size önerilerimiz" id="oneriler">
          {mesaj && <p role="status" className="mb-3 flex items-start gap-2 rounded-lg border border-success/40 bg-success-soft px-3 py-2 text-sm text-success-text" data-testid="plan-mesaj"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />{mesaj}</p>}
          {kontrolEdildi ? (
            <>
              <p className="mb-3 text-sm text-muted-foreground">Girdiğiniz bilgilere göre hazırlanmış taslak önerilerdir. Hiçbiri sizin onayınız olmadan uygulanmaz.</p>
              <OneriKartlari oneriler={oneriler} yazmaNedeni={yazmaNedeni} onGuncelle={(k) => setOneriler((l) => l.map((x) => (x.id === k.id ? k : x)))} onMesaj={setMesaj} />
            </>
          ) : kaydedildi ? (
            <Card className="flex flex-col items-start gap-3 p-5" data-testid="oneri-kontrol-bekliyor">
              <p className="font-medium">Kayıtlı bilgileriniz henüz kontrol edilmedi.</p>
              <p className="text-sm text-muted-foreground">Kontrol, planınızdaki bilgileri site ayarlarınızla karşılaştırır. Ayarlarınıza dokunmaz.</p>
              <Button onClick={kontrolCalistir} disabled={pasif || kontrolde} data-testid="kontrol-et"><ClipboardCheck aria-hidden />{kontrolde ? "Kontrol ediliyor…" : "Şimdi kontrol et"}</Button>
              {pasif && <p className="text-sm text-muted-foreground">{yazmaNedeni}</p>}
            </Card>
          ) : (
            <Card className="flex flex-col items-center gap-2 border-dashed px-6 py-10 text-center" data-testid="oneri-henuz">
              <ClipboardCheck className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-medium">Öneriler burada görünecek</p>
              <p className="max-w-md text-sm text-muted-foreground">Yukarıdaki bilgileri kaydettiğinizde, planınız ile site ayarlarınız karşılaştırılır ve varsa uyuşmayanlar burada listelenir.</p>
            </Card>
          )}
        </Adim>
      </div>

      {surumler.length > 0 && (
        <section aria-labelledby="surumler-baslik">
          <Card>
            <CardHeader>
              <CardTitle id="surumler-baslik" className="flex items-center gap-2"><History className="size-4" aria-hidden />Sürüm geçmişi</CardTitle>
              <CardDescription>Her kayıt yeni sürüm olur; eski sürümler silinmez ve yalnız okunur.</CardDescription>
            </CardHeader>
            <ul className="divide-y divide-border px-5 pb-3" data-testid="surum-listesi">
              {surumler.map((s, i) => (
                <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm" data-testid="surum-satir">
                  <span className="font-semibold">Sürüm {s.surum}</span>
                  {i === 0 && <Badge tone="success">Güncel</Badge>}
                  <span className="text-muted-foreground">{tarihKisa(s.olusturma)}{s.olusturan ? ` · ${s.olusturan}` : ""}</span>
                  {i > 0 && <Button variant="ghost" size="sm" className="ml-auto" onClick={() => surumAc(s.surum)} data-testid="surum-ac">Görüntüle</Button>}
                </li>
              ))}
            </ul>
          </Card>
          {eskiSurum && guncel && eskiSurum.plan.id !== guncel.id && (
            <Card className="mt-4 p-4 sm:p-5" data-testid="eski-surum">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">Sürüm {eskiSurum.plan.surum} <span className="font-normal text-muted-foreground">· salt okunur · {tarihKisa(eskiSurum.plan.olusturma)}</span></h3>
                <Button variant="ghost" size="sm" onClick={() => setEskiSurum(null)}>Kapat</Button>
              </div>
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {ALANLAR.filter((t) => (eskiSurum.alanlar as Record<string, unknown>)[t.kod]).map((t) => (
                  <div key={t.kod} className="min-w-0"><dt className="text-xs text-muted-foreground">{t.ad}</dt><dd className="font-medium">{alanMetni(t, (eskiSurum.alanlar as Record<string, never>)[t.kod])}</dd></div>
                ))}
              </dl>
              {eskiSurum.oneriler.length > 0 && (
                <div className="mt-4"><p className="mb-2 text-sm font-medium">O sürümün önerileri ({eskiSurum.oneriler.length})</p>
                  <OneriKartlari oneriler={eskiSurum.oneriler} yazmaNedeni={null} salt />
                </div>
              )}
            </Card>
          )}
        </section>
      )}
    </div>
  );
}
