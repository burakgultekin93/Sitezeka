"use client";
import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Eye, Printer, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { Badge } from "@/components/ui/badge";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { Alan } from "@/components/borclandir/ortak";
import { bildir } from "@/components/ortak/bildirim";
import { useKatmanKirli } from "@/components/ortak/katman";
import { useYetki } from "@/components/duzeltme/yetki-baglami";
import { paraBicim, tarihBicim, tutarMetniniCevir } from "@/lib/format";
import { tahsilatIptal, tahsilatKaydet, tahsilatOnizle } from "@/lib/veri/tahsilat-actions";
import type { OdemeYontemi, OdeyenSifat, TahsilatGirdi, TahsilatOnizleme, TahsilatSonuc } from "@/lib/veri/tahsilat";
import type { KasaSecenek } from "./tahsilat-ekrani";
import { MalikAvansiKutusu } from "./malik-avansi-kutusu";

const YONTEM_ADI: Record<OdemeYontemi, string> = { NAKIT: "Nakit", HAVALE_EFT: "Havale / EFT", KART: "Kart", CEK: "Çek" };
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const donemYazi = (d: string) => (/^\d{4}-\d{2}$/.test(d) ? `${AYLAR[Number(d.slice(5)) - 1]} ${d.slice(0, 4)}` : d);
const tutarMetni = (k: number) => paraBicim(k).replace(/\s?₺$/, "");

/**
 * Dairesi sabit, kısa tahsilat formu (satır penceresi + daire kartı "Tahsilat" sekmesi). Önce önizleme, sonra kaydet:
 * hiçbir şey sessizce işlenmez. Mahsup kuralı veri katmanındadır (tahsilat-actions); burada hesap yok.
 */
export function DaireTahsilatFormu({ daireKod, borcKurus, kasalar, bugun, kaydedildi, avansDegisti }: { daireKod: string; borcKurus: number; kasalar: KasaSecenek[]; bugun: string; kaydedildi?: (s: TahsilatSonuc) => void; avansDegisti?: () => void }) {
  const [tutar, setTutar] = React.useState("");
  const [tarih, setTarih] = React.useState(bugun);
  const [kasaId, setKasaId] = React.useState(kasalar.find((k) => k.tur === "KASA")?.id ?? kasalar[0]?.id ?? "");
  const [yontem, setYontem] = React.useState<OdemeYontemi>("NAKIT");
  const [sifat, setSifat] = React.useState<OdeyenSifat>("MALIK");
  const [adina, setAdina] = React.useState<"MALIK" | "KIRACI">("MALIK");
  const [aciklama, setAciklama] = React.useState("");
  const [on, setOn] = React.useState<TahsilatOnizleme | null>(null);
  const [sonuc, setSonuc] = React.useState<TahsilatSonuc | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();
  const sonucRef = React.useRef<HTMLDivElement>(null);
  const { izinVar } = useYetki();
  useKatmanKirli(tutar.trim() !== "" || aciklama.trim() !== "");
  React.useEffect(() => { if (sonuc) sonucRef.current?.scrollIntoView({ block: "nearest" }); }, [sonuc]);
  React.useEffect(() => { setOn(null); setSonuc(null); setHata(null); setTutar(""); }, [daireKod]);

  const degisti = () => { setOn(null); setHata(null); };
  function kasaSec(id: string) { setKasaId(id); const k = kasalar.find((x) => x.id === id); if (k) setYontem(k.tur === "BANKA" ? "HAVALE_EFT" : "NAKIT"); degisti(); }
  function girdi(): TahsilatGirdi | null {
    const t = tutarMetniniCevir(tutar);
    if (t === null || t <= 0) { setHata("Tutarı 1.000,00 gibi yazın."); return null; }
    if (!kasaId) { setHata("Paranın gireceği kasa ya da bankayı seçin."); return null; }
    return { daireKod, tutarKurus: t, tarih, kasaId, odeyenSifat: sifat, adinaOdenen: adina, yontem, aciklama: aciklama.trim() || undefined };
  }
  function onizle() {
    setSonuc(null);
    const g = girdi(); if (!g) return;
    basla(async () => { const s = await tahsilatOnizle(g); if (!s.ok) { setHata(s.hata); setOn(null); return; } setHata(null); setOn(s.onizleme); });
  }
  function kaydet() {
    const g = girdi(); if (!g) return;
    basla(async () => {
      const s = await tahsilatKaydet(g);
      if (!s.ok) { setHata(s.hata); return; }
      const sn = s.sonuc;
      setSonuc(sn); setOn(null); setHata(null); setTutar(""); setAciklama("");
      kaydedildi?.(sn);
      bildir({
        baslik: "Tahsilat işlendi", nesne: `${daireKod} · Makbuz ${sn.makbuzNo}`, tutarKurus: g.tutarKurus,
        baglanti: { href: `/makbuz/${sn.makbuzNo}`, etiket: "Makbuzu aç", yeniSekme: true },
        // "Geri al" yalnız sistemin gerçek ters fiş/İPTAL verdiği yerde ve iptal izni varken.
        geriAl: izinVar("kayit.iptal") ? {
          calistir: async () => {
            const r = await tahsilatIptal(sn.odemeId, "Tahsilat, işlem bildiriminden geri alındı");
            if (!r.ok) return { ok: false, hata: r.hata };
            setSonuc(null); kaydedildi?.(sn);
            bildir({ baslik: "Tahsilat geri alındı", nesne: `${daireKod} · Makbuz ${sn.makbuzNo}`, aciklama: `Ters fiş no ${r.sonuc.tersFisNo}. Makbuz silinmez, İPTAL damgasıyla kalır.`, testid: "bildirim-geri-alindi" });
            return { ok: true };
          },
        } : undefined,
      });
    });
  }

  return (
    <div className="grid gap-4" data-testid="daire-tahsilat-formu" data-daire={daireKod}>
      <MalikAvansiKutusu daireKod={daireKod} yenilemeAnahtari={borcKurus} degisti={avansDegisti} />
      {sonuc && (
        <div ref={sonucRef} role="status" data-testid="tahsilat-sonuc" data-makbuz={sonuc.makbuzNo} className="rounded-[var(--radius-card)] border border-success/40 bg-success-soft p-4">
          <p className="flex items-center gap-2 font-semibold text-success-text"><CheckCircle2 className="size-5" aria-hidden /> Tahsilat kaydedildi · Makbuz no {sonuc.makbuzNo}</p>
          <p className="mt-1 text-sm">{paraBicim(sonuc.mahsupToplamKurus)} borca düştü{sonuc.avansKurus > 0 ? `, ${paraBicim(sonuc.avansKurus)} avans olarak hesapta kaldı` : ""}. Kalan borç: {paraBicim(sonuc.kalanBorcKurus)}.</p>
          <div className="mt-3"><Link href={`/makbuz/${sonuc.makbuzNo}`} target="_blank" rel="noopener" data-testid="makbuz-yazdir" className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"><Printer className="size-4" aria-hidden /> Makbuzu yazdır</Link></div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Alan etiket="Tutar (₺)" htmlFor={`td-tutar-${daireKod}`}>
          <Input id={`td-tutar-${daireKod}`} data-testid="td-tutar" inputMode="decimal" placeholder="Örn. 1.000,00" value={tutar} onChange={(e) => { setTutar(e.target.value); degisti(); }} />
          {borcKurus > 0 && <button type="button" onClick={() => { setTutar(tutarMetni(borcKurus)); degisti(); }} className="mt-1 min-h-8 text-left text-xs text-primary underline underline-offset-2" data-testid="td-borcun-tamami">Borcun tamamını yaz ({paraBicim(borcKurus)})</button>}
        </Alan>
        <Alan etiket="Tahsilat tarihi" htmlFor={`td-tarih-${daireKod}`}><TarihAlani id={`td-tarih-${daireKod}`} max={bugun} value={tarih} onChange={(e) => { setTarih(e.target.value); degisti(); }} /></Alan>
        <Alan etiket="Para nereye girdi?" htmlFor={`td-kasa-${daireKod}`}><Select id={`td-kasa-${daireKod}`} value={kasaId} onChange={(e) => kasaSec(e.target.value)}>{kasalar.map((k) => <option key={k.id} value={k.id}>{k.ad}</option>)}</Select></Alan>
        <Alan etiket="Ödeme şekli" htmlFor={`td-yontem-${daireKod}`}><Select id={`td-yontem-${daireKod}`} value={yontem} onChange={(e) => { setYontem(e.target.value as OdemeYontemi); degisti(); }}>{(Object.keys(YONTEM_ADI) as OdemeYontemi[]).map((y) => <option key={y} value={y}>{YONTEM_ADI[y]}</option>)}</Select></Alan>
      </div>
      <details className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
        <summary className="flex min-h-9 cursor-pointer items-center font-medium">Daha fazla seçenek (kim ödedi, açıklama)</summary>
        <div className="mt-3 grid gap-4 pb-2 sm:grid-cols-2">
          <Alan etiket="Parayı kim ödedi?" htmlFor={`td-sifat-${daireKod}`}><Select id={`td-sifat-${daireKod}`} value={sifat} onChange={(e) => { setSifat(e.target.value as OdeyenSifat); degisti(); }}><option value="MALIK">Daire sahibi (malik)</option><option value="KIRACI">Kiracı</option><option value="DIGER">Başka biri</option></Select></Alan>
          <Alan etiket="Kimin borcuna sayılsın?" htmlFor={`td-adina-${daireKod}`} ipucu="Kiracı hesabı yoksa malik hesabına yazılır."><Select id={`td-adina-${daireKod}`} value={adina} onChange={(e) => { setAdina(e.target.value as "MALIK" | "KIRACI"); degisti(); }}><option value="MALIK">Malik hesabı</option><option value="KIRACI">Kiracı hesabı</option></Select></Alan>
          <div className="sm:col-span-2"><Alan etiket="Açıklama (isteğe bağlı)" htmlFor={`td-acik-${daireKod}`}><Input id={`td-acik-${daireKod}`} maxLength={200} placeholder="Örn. Elden teslim alındı" value={aciklama} onChange={(e) => setAciklama(e.target.value)} /></Alan></div>
        </div>
      </details>
      {hata && <p role="alert" data-testid="tahsilat-hata" className="text-sm font-medium text-danger">{hata}</p>}
      {!on && <div><Button onClick={onizle} disabled={bekliyor} data-testid="tahsilat-onizle"><Eye aria-hidden /> {bekliyor ? "Hazırlanıyor…" : "Önizle"}</Button><span className="ml-3 text-xs text-muted-foreground">Önizlemede hiçbir şey kaydedilmez.</span></div>}
      {on && (
        <section aria-label="Önizleme" data-testid="tahsilat-onizleme" className="grid gap-3 rounded-[var(--radius-card)] border border-primary/30 bg-primary-soft/40 p-4">
          <div><h3 className="font-semibold">Önizleme</h3><p className="text-sm text-muted-foreground">{on.neden}</p></div>
          {on.kirilim.length > 0 && (
            <KaydirmaliTablo etiket="Ödemenin dağılımı">
              <THead><TR className="hover:bg-transparent"><TH>Dönem</TH><TH>Kalem</TH><TH>Ne için</TH><TH>Vade</TH><TH align="right">Düşen</TH></TR></THead>
              <TBody>{on.kirilim.map((k, i) => (
                <TR key={`${k.tahakkukId}-${k.tur}-${i}`} data-testid="onizleme-kirilim"><TD className="whitespace-nowrap">{donemYazi(k.donem)}</TD><TD>{k.kalemAd}</TD><TD>{k.tur === "TAZMINAT" ? <Badge tone="warning">Gecikme bedeli</Badge> : <Badge tone="neutral">Ana borç</Badge>}</TD><TD className="whitespace-nowrap">{tarihBicim(k.vade)}</TD><TD align="right"><Tutar kurus={k.tutarKurus} tur="alacak" /></TD></TR>
              ))}</TBody>
            </KaydirmaliTablo>
          )}
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div><dt className="text-muted-foreground">Ödenen</dt><dd className="font-semibold"><Tutar kurus={on.tutarKurus} tur="notr" /></dd></div>
            <div><dt className="text-muted-foreground">Borca düşen</dt><dd className="font-semibold"><Tutar kurus={on.mahsupToplamKurus} tur="alacak" /></dd></div>
            <div><dt className="text-muted-foreground">Avans (fazla)</dt><dd className="font-semibold"><Tutar kurus={on.avansKurus} tur="alacak" /></dd></div>
            <div><dt className="text-muted-foreground">Kalan borç</dt><dd className="font-semibold" data-testid="onizleme-kalan" data-kurus={on.kalanBorcKurus}><Tutar kurus={on.kalanBorcKurus} tur="borc" /></dd></div>
          </dl>
          {on.uyarilar.length > 0 && <ul className="list-disc rounded-lg bg-warning-soft p-3 pl-7 text-sm text-warning-text">{on.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>}
          <div className="flex flex-wrap gap-2">
            <Button variant="accent" onClick={kaydet} disabled={bekliyor} data-testid="tahsilat-kaydet"><Receipt aria-hidden /> {bekliyor ? "Kaydediliyor…" : "Kaydet ve makbuz kes"}</Button>
            <Button variant="outline" onClick={() => setOn(null)} disabled={bekliyor}>Düzelt</Button>
          </div>
        </section>
      )}
    </div>
  );
}
