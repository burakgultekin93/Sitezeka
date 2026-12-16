"use client";
import { useBirim } from "@/components/birim-baglam";
import { ilkBuyuk } from "@/lib/birim";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertCircle, CheckCircle2, FileSpreadsheet, FileUp, Info, PencilLine, RotateCcw, Search, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { BosDurum } from "@/components/bos-durum";
import { Input } from "@/components/ui/input";
import { ExcelYazdir } from "@/components/liste/excel-dugmesi";
import { ToplamCubugu } from "@/components/liste/toplam-cubugu";
import { kurusToplam } from "@sitezeka/hesap";
import { ADET_SECENEKLERI, aramaAnahtari } from "@/lib/liste";
import { SilinenlerPaneli } from "@/components/silme/silinenler-paneli";
import { BankaSatiri } from "./banka-satiri";
import { paraBicim } from "@/lib/format";
import { daireOdemesiMi, sekmedeMi, topluOnayaUygun, type BankaVeri, type Sekme } from "@/lib/veri/banka-tipler";
import { askiyaAl, demoSifirla, ekstreYukle, hareketElleEkle, giderOnayla, ornekEkstreYukle, tekOnayla, topluOnayla, type IslemSonucu } from "@/app/(yonetici)/banka/actions";

function ElleHareketFormu({ mesgul, onEkle }: { mesgul: boolean; onEkle: (g: { tarih: string; aciklama: string; tutar: string; yon: "GELEN" | "GIDEN" }) => void }) {
  const [g, setG] = React.useState<{ tarih: string; aciklama: string; tutar: string; yon: "GELEN" | "GIDEN" }>({ tarih: "2026-11-28", aciklama: "", tutar: "", yon: "GELEN" });
  return (
    <form className="mt-4 grid gap-3 rounded-lg border border-border bg-muted/40 p-4 sm:grid-cols-[9rem_1fr_9rem_9rem_auto] sm:items-end" data-testid="elle-hareket-formu"
      onSubmit={(e) => { e.preventDefault(); onEkle(g); }}>
      <label className="text-sm font-medium">Tarih<TarihAlani value={g.tarih} onChange={(e) => setG({ ...g, tarih: e.target.value })} required /></label>
      <label className="text-sm font-medium">Açıklama<Input value={g.aciklama} onChange={(e) => setG({ ...g, aciklama: e.target.value })} placeholder="ör. Ayşe Demir B-7 kasım aidat" required /></label>
      <label className="text-sm font-medium">Tutar (₺)<Input inputMode="decimal" className="text-right tabular-nums" value={g.tutar} onChange={(e) => setG({ ...g, tutar: e.target.value })} placeholder="1.250,00" required /></label>
      <label className="text-sm font-medium">Yön
        <select className="h-11 w-full rounded-lg border border-border bg-card px-3 text-sm" value={g.yon} onChange={(e) => setG({ ...g, yon: e.target.value as "GELEN" | "GIDEN" })}>
          <option value="GELEN">Gelen (tahsilat)</option><option value="GIDEN">Giden (ödeme)</option>
        </select>
      </label>
      <Button type="submit" disabled={mesgul} data-testid="elle-hareket-ekle">Ekle</Button>
    </form>
  );
}

const SEKME_ADI: Record<Sekme, string> = { yuksek: "Yüksek güven", kontrol: "Kontrol gerekli", eslesmedi: "Eşleşmedi", gider: "Giderler" };

export function BankaEkrani({ veri }: { veri: BankaVeri }) {
  const b = useBirim();
  const router = useRouter();
  const [sekme, setSekme] = React.useState<Sekme>("yuksek");
  const [bekliyor, basla] = React.useTransition();
  const [bildirim, setBildirim] = React.useState<{ tur: "ok" | "hata"; mesaj: string; ozet?: { sayi: number; toplamKurus: number } } | null>(null);
  const [pencere, setPencere] = React.useState(false);
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const dosyaRef = React.useRef<HTMLInputElement>(null);
  const [elleAcik, setElleAcik] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [adet, setAdet] = React.useState<number>(50);
  const [sayfa, setSayfa] = React.useState(1);
  React.useEffect(() => setSayfa(1), [q, adet]);

  const { satirlar } = veri;
  const gruplar = React.useMemo(() => {
    const g: Record<Sekme, typeof satirlar> = { yuksek: [], kontrol: [], eslesmedi: [], gider: [] };
    for (const k of Object.keys(g) as Sekme[]) g[k] = satirlar.filter((s) => sekmedeMi(s, k));
    return g;
  }, [satirlar]);
  const toplu = React.useMemo(() => satirlar.filter(topluOnayaUygun), [satirlar]);
  const topluOdemeler = toplu.filter(daireOdemesiMi);
  const topluTutar = topluOdemeler.reduce((t, s) => t + s.tutarKurus, 0);
  const topluDiger = toplu.length - topluOdemeler.length;
  const aiSayisi = satirlar.filter((s) => s.kaynak === "AI").length;

  React.useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (pencere && !d.open) d.showModal();
    if (!pencere && d.open) d.close();
  }, [pencere]);

  function calistir(is: () => Promise<IslemSonucu>, okMesaj?: (s: IslemSonucu) => string) {
    basla(async () => {
      try {
        const s = await is();
        setBildirim(s.tamam
          ? { tur: "ok", mesaj: okMesaj ? okMesaj(s) : s.mesaj, ozet: s.toplamKurus !== undefined && s.sayi ? { sayi: s.sayi, toplamKurus: s.toplamKurus } : undefined }
          : { tur: "hata", mesaj: s.mesaj });
        sonraYenile(router);
      } catch {
        setBildirim({ tur: "hata", mesaj: "İşlem tamamlanamadı. Lütfen tekrar deneyin; kaydedilmiş bir şey kaybolmadı." });
      }
      setPencere(false);
    });
  }

  async function dosyaSecildi(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const metin = await f.text();
    calistir(() => ekstreYukle(metin));
  }

  const demoDugme = veri.demoMode && (
    <Button variant="ghost" size="sm" disabled={bekliyor} onClick={() => calistir(demoSifirla)}>
      <RotateCcw /> Demo verisini sıfırla
    </Button>
  );
  const bildirimKutusu = bildirim && (
    <div role={bildirim.tur === "hata" ? "alert" : "status"}
      className={`mb-4 flex flex-wrap items-center gap-3 rounded-lg border p-4 text-sm ${bildirim.tur === "ok" ? "border-success/30 bg-success-soft text-success-text" : "border-warning/40 bg-warning-soft text-warning-text"}`}>
      {bildirim.tur === "ok" ? <CheckCircle2 className="size-5 shrink-0" aria-hidden /> : <AlertCircle className="size-5 shrink-0" aria-hidden />}
      <span className="font-medium">
        {bildirim.mesaj}
        {bildirim.ozet && <> Toplam {paraBicim(bildirim.ozet.toplamKurus)}. {b.tekil} borçları güncellendi.</>}
      </span>
      {bildirim.ozet && (
        <span className="ml-auto flex gap-2">
          <Link href="/daireler" className="font-semibold underline">{ilkBuyuk(b.cogulBelirtme)} gör</Link>
          <Link href="/panel" className="font-semibold underline">Panoya dön</Link>
        </span>
      )}
    </div>
  );

  if (satirlar.length === 0) {
    return (
      <div>
        {bildirimKutusu}
        <Card>
          <CardHeader>
            <CardTitle>Banka ekstresini yükleyin</CardTitle>
            <CardDescription>
              Ekstredeki her satırı sistem {b.kucukCogul} ile eşleştirir, nedenini gösterir. Siz gözden geçirip onaylarsınız; onayınız olmadan hiçbir ödeme kaydedilmez.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <input ref={dosyaRef} type="file" accept=".csv,.txt,text/csv" className="sr-only" aria-label="Ekstre dosyası seç" onChange={dosyaSecildi} />
            <Button disabled={bekliyor} onClick={() => dosyaRef.current?.click()}><FileUp /> CSV dosyası seç</Button>
            {veri.demoMode && <Button variant="accent" disabled={bekliyor} onClick={() => calistir(ornekEkstreYukle)}><FileSpreadsheet /> Örnek ekstreyi kullan</Button>}
            <Button variant="outline" disabled={bekliyor} onClick={() => setElleAcik((a) => !a)} data-testid="banka-elle"><PencilLine /> Elle hareket ekle</Button>
            {bekliyor && <span className="text-sm text-muted-foreground" role="status">Satırlar okunuyor ve eşleştiriliyor…</span>}
          </CardContent>
          {elleAcik && <CardContent><ElleHareketFormu mesgul={bekliyor} onEkle={(g) => calistir(() => hareketElleEkle(g))} /></CardContent>}
        </Card>
        {veri.onayliSayisi > 0 ? (
          <div className="mt-4"><BosDurum ikon={CheckCircle2} baslik="Bekleyen banka hareketi yok" aciklama={`${veri.onayliSayisi} hareket işlendi. Yeni bir ekstre yükleyebilirsiniz.`} /></div>
        ) : null}
        {demoDugme && <div className="mt-4">{demoDugme}</div>}
      </div>
    );
  }

  const aranan = q.trim() ? gruplar[sekme].filter((s) => aramaAnahtari(`${s.aciklama} ${s.daire ?? ""} ${s.sakin ?? ""}`).includes(aramaAnahtari(q.trim()))) : gruplar[sekme];
  const sayfaSayisi = Math.max(1, Math.ceil(aranan.length / adet));
  const gSayfa = Math.min(sayfa, sayfaSayisi);
  const liste = aranan.slice((gSayfa - 1) * adet, gSayfa * adet);
  return (
    <div>
      {bildirimKutusu}
      <Card className="mb-4 p-4 sm:p-5">
        <p data-testid="ozet-serit" className="text-base font-semibold tracking-tight sm:text-lg">
          {satirlar.length} satır
          <span className="text-muted-foreground"> · </span><span className="text-success-text">{satirlar.filter((s) => s.durum === "ONERI_YUKSEK").length} yüksek güvenli</span>
          <span className="text-muted-foreground"> · </span><span className="text-warning-text">{satirlar.filter((s) => s.durum === "ONERI_DUSUK").length} kontrol gerekli</span>
          <span className="text-muted-foreground"> · </span>{satirlar.filter((s) => s.durum === "ESLESMEDI").length} eşleşmedi
          <span className="text-muted-foreground"> · </span>{gruplar.gider.length} gider
        </p>
        {aiSayisi > 0 && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-accent"><Sparkles className="size-4" aria-hidden /> {aiSayisi} satır için AI önerisi var; bunlar tek tek onaylanır.</p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button data-testid="toplu-onay" size="default" disabled={bekliyor || toplu.length === 0} onClick={() => setPencere(true)}>
            <CheckCircle2 /> Yüksek güvenlileri toplu onayla ({toplu.length})
          </Button>
          <input ref={dosyaRef} type="file" accept=".csv,.txt,text/csv" className="sr-only" aria-label="Başka ekstre dosyası seç" onChange={dosyaSecildi} />
          <Button variant="outline" disabled={bekliyor} onClick={() => dosyaRef.current?.click()}><FileUp /> Başka ekstre yükle</Button>
          <Button variant="outline" disabled={bekliyor} onClick={() => setElleAcik((a) => !a)} data-testid="banka-elle"><PencilLine /> Elle hareket ekle</Button>
          {demoDugme}
        </div>
        {elleAcik && <ElleHareketFormu mesgul={bekliyor} onEkle={(g) => calistir(() => hareketElleEkle(g))} />}
      </Card>

      <div className="mb-4 overflow-x-auto">
        <Tabs label="Eşleşme sonuçları" value={sekme} onChange={(v) => setSekme(v as Sekme)}
          items={(Object.keys(SEKME_ADI) as Sekme[]).map((k) => ({ value: k, label: `${SEKME_ADI[k]} (${gruplar[k].length})` }))} />
      </div>

      {sekme === "yuksek" && (
        <p className="mb-3 flex items-start gap-2 text-sm text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /> Bu satırlarda ad, {b.kucukTekil} no ve tutar birbirini doğruluyor. Yine de &quot;Neden?&quot; ile gerekçeye bakabilir, &quot;Düzelt&quot; ile {b.belirtme} değiştirebilirsiniz.</p>
      )}
      {sekme === "kontrol" && (
        <p className="mb-3 flex items-start gap-2 text-sm text-muted-foreground"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /> Bu satırlar için öneri var ama emin değiliz. {b.tekil} bilgisini kontrol edip onaylayın ya da değiştirin.</p>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2 print:hidden" data-testid="liste-cubugu">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Hareketlerde ara</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Açıklama, ${b.kucukTekil} veya sakin ara…`} className="pl-9" data-testid="liste-ara" />
        </label>
        <ExcelYazdir istek={{ baslik: `Banka hareketleri - ${SEKME_ADI[sekme]}`, dosya: `banka-${sekme}`, sutunlar: [{ ad: "Tarih", tur: "TARIH" }, { ad: "Açıklama", tur: "METIN" }, { ad: b.tekil, tur: "METIN" }, { ad: "Sakin", tur: "METIN" }, { ad: "Tutar", tur: "TUTAR", topla: true }], satirlar: aranan.map((s) => [s.tarih, s.aciklama, s.daire ?? "", s.sakin ?? "", s.tutarKurus]) }} />
      </div>
      {liste.length === 0 ? (
        <BosDurum ikon={CheckCircle2} baslik="Bu sekmede satır yok" aciklama="Diğer sekmelere bakabilirsiniz." />
      ) : (
        <ul className="grid gap-3" aria-label={SEKME_ADI[sekme]}>
          {liste.map((s) => (
            <BankaSatiri key={s.id} satir={s} daireler={veri.daireler} mesgul={bekliyor}
              onOnayla={(id, kod) => calistir(() => tekOnayla(id, kod))}
              onGiderOnayla={(id) => calistir(() => giderOnayla(id))}
              onAskiya={(id) => calistir(() => askiyaAl(id))} />
          ))}
        </ul>
      )}
      <SilinenlerPaneli tur="BANKA_HAREKETI" etiket="banka hareketi" testid="silinenler-banka" />
      {aranan.length > 0 && <ToplamCubugu adet={aranan.length} toplamlar={[{ etiket: "Tutar", kurus: kurusToplam(aranan.map((s) => s.tutarKurus)) }]} />}
      {aranan.length > 0 && (
        <nav aria-label="Sayfalama" className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm print:hidden" data-testid="sayfalama">
          <p className="text-muted-foreground" data-testid="sayfalama-ozet">{aranan.length} kayıttan {(gSayfa - 1) * adet + 1}–{(gSayfa - 1) * adet + liste.length} gösteriliyor</p>
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-muted-foreground">Sayfa başına</span>
            {ADET_SECENEKLERI.map((a) => <Button key={a} size="sm" variant={a === adet ? "default" : "outline"} onClick={() => setAdet(a)}>{a}</Button>)}
            {sayfaSayisi > 1 && (<>
              <Button size="sm" variant="outline" disabled={gSayfa <= 1} onClick={() => setSayfa(gSayfa - 1)}>‹ Önceki</Button>
              <span className="px-2">{gSayfa} / {sayfaSayisi}</span>
              <Button size="sm" variant="outline" disabled={gSayfa >= sayfaSayisi} onClick={() => setSayfa(gSayfa + 1)}>Sonraki ›</Button>
            </>)}
          </div>
        </nav>
      )}

      <dialog ref={dialogRef} onClose={() => setPencere(false)} aria-labelledby="onay-baslik"
        className="m-auto w-[min(92vw,30rem)] rounded-[var(--radius-card)] border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-black/40">
        <div className="p-6">
          <h2 id="onay-baslik" className="text-lg font-semibold">Toplu onayı doğrulayın</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-muted p-4 text-sm">
            <dt className="text-muted-foreground">Satır sayısı</dt><dd className="text-right text-lg font-semibold tabular-nums" data-testid="onay-adet">{toplu.length}</dd>
            <dt className="text-muted-foreground">{b.tekil} ödemesi</dt><dd className="text-right tabular-nums">{topluOdemeler.length} ödeme</dd>
            <dt className="text-muted-foreground">Toplam tahsilat</dt><dd className="text-right text-lg font-semibold tabular-nums text-success-text" data-testid="onay-tutar">{paraBicim(topluTutar)}</dd>
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            Tahsilat satırları önerilen {b.yonelme} ödeme olarak kaydedilir ve {b.kucukTekil} borçları buna göre azalır.{topluDiger > 0 && ` Diğer ${topluDiger} gider/faiz satırı yalnızca "onaylandı" olarak işaretlenir.`} AI önerileri ve kontrol gerektiren satırlar dahil değildir.
            Kayıtlar denetim izine yazılır.
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setPencere(false)}>Vazgeç</Button>
            <Button data-testid="onayi-bitir" disabled={bekliyor} onClick={() => calistir(topluOnayla, (s) => s.mesaj)}>
              {bekliyor ? "Kaydediliyor…" : `${toplu.length} satırı onayla`}
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
