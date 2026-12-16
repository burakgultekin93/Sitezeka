"use client";
// SY-1 Sayaçlar sekmesi: liste, toplu tanımla, ortak sayaç, tek tek ekle/düzenle/pasifleştir, Excel içe aktarma (docs/spec/sayac-yakit.md §11).
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Download, Pencil, Plus, Power, Upload } from "lucide-react";
import { useBirim } from "@/components/birim-baglam";
import { BosDurum } from "@/components/bos-durum";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { Select } from "@/components/ui/select";
import { ListeAltBilgi, ListeAraclari, useListe } from "@/components/liste/liste-arac";
import { sonraYenile } from "@/lib/istemci-yenile";
import { cn } from "@/lib/utils";
import {
  sayacAktiflikDegistir, sayacExcelOnizle, sayacExcelUygula, sayacKullanimDegistir, sayacTekDuzenle, sayacTekEkle, sayacTopluTanimla,
} from "@/lib/veri/sayac-actions";
import type { ExcelOnizleme, SayacKaydi, SayacListesi } from "@/lib/veri/sayac-tanim";

const TUR_ADI: Record<string, string> = { ISI: "Isı", SU: "Su", DOGALGAZ: "Doğalgaz" };
const gosterOkuma = (m: string) => m.replace(".", ",");
const BIRIMLER = ["kWh", "m³", "birim"];
const ONERILEN_BIRIM: Record<string, string> = { ISI: "kWh", SU: "m³", DOGALGAZ: "m³" };

const bayt64 = async (f: File): Promise<string> => {
  const buf = new Uint8Array(await f.arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
};

export function SayacTanimEkrani({ veri, yazabilir = true }: { veri: SayacListesi; yazabilir?: boolean }) {
  const b = useBirim();
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const [bildirim, setBildirim] = React.useState<{ tur: "ok" | "hata"; metin: string } | null>(null);
  const bildir = (tur: "ok" | "hata", metin: string) => setBildirim({ tur, metin });
  const ol = useListe(veri.sayaclar, (x) => `${x.bolum} ${x.seriNo ?? ""} ${TUR_ADI[x.tur] ?? ""}`, 50);

  // toplu
  const [tTur, setTTur] = React.useState("ISI");
  const [tBirim, setTBirim] = React.useState("kWh");
  const [tBas, setTBas] = React.useState("0");
  const [tBlok, setTBlok] = React.useState("");
  const toplu = () => basla(async () => {
    setBildirim(null);
    const s = await sayacTopluTanimla({ tur: tTur as "ISI", birim: tBirim, basOkuma: tBas, ...(tBlok ? { blok: tBlok } : {}) });
    if (!s.ok) return bildir("hata", s.hata);
    bildir("ok", `${s.sonuc.eklenen} ${b.kucukTekil} için ${TUR_ADI[tTur]!.toLowerCase()} sayacı eklendi${s.sonuc.atlanan ? `, ${s.sonuc.atlanan} ${b.kucukTekil} zaten sayaçlı olduğu için atlandı` : ""}.`);
    sonraYenile(router);
  });

  // ekle / ortak
  const [ekle, setEkle] = React.useState<null | { ortak: boolean }>(null);
  const [eBolum, setEBolum] = React.useState("");
  const [eTur, setETur] = React.useState("ISI");
  const [eBirim, setEBirim] = React.useState("kWh");
  const [eSeri, setESeri] = React.useState("");
  const [eBas, setEBas] = React.useState("0");
  const ekleAc = (ortak: boolean) => { setEkle({ ortak }); setEBolum(veri.bolumler[0]?.id ?? ""); setETur("ISI"); setEBirim("kWh"); setESeri(""); setEBas("0"); };
  const ekleKaydet = () => basla(async () => {
    const s = await sayacTekEkle({ ortak: ekle!.ortak, ...(ekle!.ortak ? {} : { daireId: eBolum }), tur: eTur as "ISI", birim: eBirim, seriNo: eSeri, basOkuma: eBas });
    if (!s.ok) return bildir("hata", s.hata);
    setEkle(null); bildir("ok", ekle!.ortak ? "Ortak sayaç eklendi." : "Sayaç eklendi."); sonraYenile(router);
  });

  // düzenle
  const [duz, setDuz] = React.useState<SayacKaydi | null>(null);
  const [dBirim, setDBirim] = React.useState("");
  const [dSeri, setDSeri] = React.useState("");
  const [dBas, setDBas] = React.useState("");
  const duzAc = (s: SayacKaydi) => { setDuz(s); setDBirim(s.birim); setDSeri(s.seriNo ?? ""); setDBas(gosterOkuma(s.basOkuma)); };
  const duzKaydet = () => basla(async () => {
    const s = await sayacTekDuzenle(duz!.id, { birim: dBirim, seriNo: dSeri, ...(duz!.okumaSayisi === 0 ? { basOkuma: dBas } : {}) });
    if (!s.ok) return bildir("hata", s.hata);
    setDuz(null); bildir("ok", "Sayaç güncellendi."); sonraYenile(router);
  });
  const aktiflik = (s: SayacKaydi) => basla(async () => {
    const r = await sayacAktiflikDegistir(s.id, !s.aktif);
    if (!r.ok) return bildir("hata", r.hata);
    bildir("ok", s.aktif ? "Sayaç pasifleştirildi; geçmiş okumalar korunur." : "Sayaç yeniden aktif."); sonraYenile(router);
  });

  // excel
  const dosyaRef = React.useRef<HTMLInputElement>(null);
  // Hidrasyon işareti: dosya girdisi bağlanmadan seçilen dosya sessizce kaybolmasın (testler bunu bekler).
  const [hazir, setHazir] = React.useState(false);
  React.useEffect(() => setHazir(true), []);
  const [dosya64, setDosya64] = React.useState<string | null>(null);
  const [excelOn, setExcelOn] = React.useState<ExcelOnizleme | null>(null);
  const dosyaSec = (f?: File) => { if (!f) return; basla(async () => {
    setBildirim(null); setExcelOn(null);
    const d64 = await bayt64(f);
    const s = await sayacExcelOnizle(d64);
    if (!s.ok) { setDosya64(null); return bildir("hata", s.hata); }
    setDosya64(d64); setExcelOn(s.onizleme);
  }); };
  const excelUygula = () => basla(async () => {
    const s = await sayacExcelUygula(dosya64!);
    if (!s.ok) return bildir("hata", s.hata);
    setExcelOn(null); setDosya64(null); if (dosyaRef.current) dosyaRef.current.value = "";
    bildir("ok", `${s.eklenen} sayaç eklendi${s.atlanan ? `, ${s.atlanan} satır atlandı` : ""}.`); sonraYenile(router);
  });

  const kullanmiyoruz = () => basla(async () => {
    const s = await sayacKullanimDegistir(false);
    if (!s.ok) return bildir("hata", s.hata);
    sonraYenile(router);
  });

  return (
    <div className="space-y-6" data-testid="sayac-tanim-ekrani" data-hazir={hazir ? "1" : "0"}>
      {bildirim && (
        <p role={bildirim.tur === "hata" ? "alert" : "status"} data-testid="tanim-bildirim" className={cn("flex items-start gap-2 rounded-lg border px-4 py-3 text-sm", bildirim.tur === "hata" ? "border-warning/40 bg-warning-soft text-warning-text" : "border-success/30 bg-success-soft text-success-text")}>
          {bildirim.tur === "hata" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />}
          {bildirim.metin}
        </p>
      )}

      {yazabilir && (<>
        <section aria-labelledby="toplu-baslik" className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card">
          <h2 id="toplu-baslik" className="text-base font-semibold">Toplu tanımla: her {b.kucukTekil} için 1 sayaç</h2>
          <p className="mt-1 text-sm text-muted-foreground">Aynı türde sayacı olan {b.kucukCogul} atlanır. Başlangıç okumasını bilmiyorsanız 0 bırakın; ilk okumadan önce her sayaçta düzeltebilirsiniz.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <label className="grid gap-1 text-sm font-medium">Tür
              <Select value={tTur} onChange={(e) => { setTTur(e.target.value); setTBirim(ONERILEN_BIRIM[e.target.value]!); }} data-testid="toplu-tur">{Object.entries(TUR_ADI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
            </label>
            <label className="grid gap-1 text-sm font-medium">Birim
              <Select value={tBirim} onChange={(e) => setTBirim(e.target.value)} data-testid="toplu-birim">{BIRIMLER.map((x) => <option key={x}>{x}</option>)}</Select>
            </label>
            <label className="grid gap-1 text-sm font-medium">Başlangıç okuması
              <Input inputMode="decimal" value={tBas} onChange={(e) => setTBas(e.target.value)} className="text-right tabular-nums" data-testid="toplu-bas" />
            </label>
            <label className="grid gap-1 text-sm font-medium">Blok (isteğe bağlı)
              <Select value={tBlok} onChange={(e) => setTBlok(e.target.value)} data-testid="toplu-blok"><option value="">Tüm bloklar</option>{veri.bloklar.map((x) => <option key={x} value={x}>{x}</option>)}</Select>
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={toplu} disabled={bekliyor} data-testid="toplu-uygula">Her {b.yonelme} sayaç ekle</Button>
            <Button variant="outline" onClick={() => ekleAc(true)} data-testid="ortak-ekle-ac"><Plus aria-hidden /> Ortak sayaç ekle</Button>
            <Button variant="outline" onClick={() => ekleAc(false)} data-testid="tek-ekle-ac"><Plus aria-hidden /> Tek sayaç ekle</Button>
          </div>
        </section>

        <section aria-labelledby="excel-baslik" className="rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card">
          <h2 id="excel-baslik" className="text-base font-semibold">Excel ile yükle</h2>
          <p className="mt-1 text-sm text-muted-foreground">Şablonu indirin, sayaçları doldurun, yükleyin. Önce önizlersiniz; hatalı satır varsa hiçbir sayaç eklenmez.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a href="/api/sayac/sablon" download data-testid="sablon-indir" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted"><Download className="size-4" aria-hidden /> Excel şablonu indir</a>
            <Button variant="outline" onClick={() => dosyaRef.current?.click()} disabled={bekliyor}><Upload aria-hidden /> Dosya seç</Button>
            <input ref={dosyaRef} type="file" accept=".xlsx" className="sr-only" aria-label="Sayaç dosyası seç" data-testid="sayac-dosya" onChange={(e) => dosyaSec(e.target.files?.[0])} />
          </div>
          {excelOn && (
            <div className="mt-4 space-y-3" data-testid="excel-onizleme">
              <p className="text-sm" data-testid="excel-ozet">{excelOn.eklenecek} eklenecek · {excelOn.atlanacak} atlanacak · <span className={excelOn.hata ? "font-semibold text-warning-text" : ""}>{excelOn.hata} hatalı</span></p>
              <div className="max-h-72 overflow-auto rounded-lg border border-border">
                <table className="w-full min-w-[36rem] text-sm">
                  <caption className="sr-only">Excel önizlemesi</caption>
                  <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground"><tr><th className="px-3 py-2 font-medium">Satır</th><th className="px-3 py-2 font-medium">Bölüm</th><th className="px-3 py-2 font-medium">Tür</th><th className="px-3 py-2 font-medium">Durum</th><th className="px-3 py-2 font-medium">Açıklama</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {excelOn.satirlar.map((s) => (
                      <tr key={s.satirNo} data-testid="excel-satir" data-durum={s.durum}>
                        <td className="px-3 py-1.5 tabular-nums">{s.satirNo}</td><td className="px-3 py-1.5">{s.bolum}</td><td className="px-3 py-1.5">{s.tur}</td>
                        <td className="px-3 py-1.5"><Badge tone={s.durum === "EKLENECEK" ? "success" : s.durum === "HATA" ? "warning" : "neutral"}>{s.durum === "EKLENECEK" ? "Eklenecek" : s.durum === "HATA" ? "Hata" : "Atlanacak"}</Badge></td>
                        <td className="px-3 py-1.5 text-muted-foreground">{s.mesaj}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button onClick={excelUygula} disabled={bekliyor || excelOn.hata > 0 || excelOn.eklenecek === 0} data-testid="excel-uygula">{excelOn.eklenecek} sayacı ekle</Button>
            </div>
          )}
        </section>
      </>)}

      <section aria-labelledby="liste-baslik" className="rounded-[var(--radius-card)] border border-border bg-card shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <h2 id="liste-baslik" className="text-base font-semibold">Tanımlı sayaçlar ({veri.sayaclar.filter((x) => x.aktif).length} aktif)</h2>
          {yazabilir && <Button variant="ghost" size="sm" onClick={kullanmiyoruz} disabled={bekliyor} data-testid="sayac-kullanmiyoruz">Sayaç kullanmıyoruz</Button>}
        </div>
        {veri.sayaclar.length === 0 ? (
          <div className="p-4"><BosDurum ikon={Plus} baslik="Henüz sayaç tanımlı değil" aciklama={`Yukarıdan her ${b.kucukTekil} için sayaç ekleyin ya da Excel yükleyin.`} /></div>
        ) : (<>
          <div className="px-4 pt-3"><ListeAraclari liste={ol} aramaYer={`${b.tekil} ya da seri no ara…`} /></div>
          <div className="max-h-[32rem] overflow-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <caption className="sr-only">Tanımlı sayaçlar</caption>
              <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                <tr><th scope="col" className="px-4 py-2 font-medium">{b.tekil}</th><th scope="col" className="px-4 py-2 font-medium">Tür</th><th scope="col" className="px-4 py-2 font-medium">Birim</th><th scope="col" className="px-4 py-2 font-medium">Seri no</th><th scope="col" className="px-4 py-2 text-right font-medium">Başlangıç</th><th scope="col" className="px-4 py-2 font-medium">Durum</th><th scope="col" className="px-4 py-2 font-medium"><span className="sr-only">İşlem</span></th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ol.gorunen.map((s) => (
                  <tr key={s.id} data-testid="sayac-satir" data-bolum={s.bolum} data-aktif={s.aktif ? "1" : "0"} className={s.aktif ? "" : "text-muted-foreground"}>
                    <th scope="row" className="px-4 py-2 text-left font-medium">{s.bolum}</th>
                    <td className="px-4 py-2">{TUR_ADI[s.tur]}</td><td className="px-4 py-2">{s.birim}</td><td className="px-4 py-2">{s.seriNo ?? "—"}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{gosterOkuma(s.basOkuma)}</td>
                    <td className="px-4 py-2"><Badge tone={s.aktif ? "success" : "neutral"}>{s.aktif ? "Aktif" : "Pasif"}</Badge>{s.okumaSayisi > 0 && <span className="ml-2 text-xs">{s.okumaSayisi} okuma</span>}</td>
                    <td className="px-4 py-1.5 text-right">
                      {yazabilir && (<span className="inline-flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => duzAc(s)} aria-label={`${s.bolum} sayacını düzenle`} data-testid="sayac-duzenle"><Pencil aria-hidden /></Button>
                        <Button variant="ghost" size="sm" onClick={() => aktiflik(s)} disabled={bekliyor} aria-label={`${s.bolum} sayacını ${s.aktif ? "pasifleştir" : "aktifleştir"}`} data-testid="sayac-aktiflik"><Power aria-hidden /></Button>
                      </span>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>)}
        <div className="px-4"><ListeAltBilgi liste={ol} /></div>
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">Sayaç silinmez; pasifleştirilen sayaç okuma listesinden düşer, geçmiş okumaları korunur.</p>
      </section>

      <Pencere acik={ekle !== null} kapat={() => setEkle(null)} baslik={ekle?.ortak ? "Ortak sayaç ekle" : "Sayaç ekle"} testid="sayac-ekle-pencere">
        <div className="mt-3 grid gap-3">
          {!ekle?.ortak && <label className="grid gap-1 text-sm font-medium">{b.tekil}<Select value={eBolum} onChange={(e) => setEBolum(e.target.value)} data-testid="ekle-bolum">{veri.bolumler.map((x) => <option key={x.id} value={x.id}>{x.kod}</option>)}</Select></label>}
          <label className="grid gap-1 text-sm font-medium">Tür<Select value={eTur} onChange={(e) => { setETur(e.target.value); setEBirim(ONERILEN_BIRIM[e.target.value]!); }} data-testid="ekle-tur">{Object.entries(TUR_ADI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></label>
          <label className="grid gap-1 text-sm font-medium">Birim<Select value={eBirim} onChange={(e) => setEBirim(e.target.value)} data-testid="ekle-birim">{BIRIMLER.map((x) => <option key={x}>{x}</option>)}</Select></label>
          <label className="grid gap-1 text-sm font-medium">Seri no (isteğe bağlı)<Input value={eSeri} onChange={(e) => setESeri(e.target.value)} data-testid="ekle-seri" /></label>
          <label className="grid gap-1 text-sm font-medium">Başlangıç okuması<Input inputMode="decimal" value={eBas} onChange={(e) => setEBas(e.target.value)} className="text-right tabular-nums" data-testid="ekle-bas" /></label>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setEkle(null)}>Vazgeç</Button><Button onClick={ekleKaydet} disabled={bekliyor} data-testid="ekle-kaydet">Ekle</Button></div>
      </Pencere>
      <Pencere acik={duz !== null} kapat={() => setDuz(null)} baslik={`Sayaç düzenle${duz ? ` · ${duz.bolum}` : ""}`} testid="sayac-duzenle-pencere">
        <div className="mt-3 grid gap-3">
          <label className="grid gap-1 text-sm font-medium">Birim<Select value={dBirim} onChange={(e) => setDBirim(e.target.value)}>{BIRIMLER.map((x) => <option key={x}>{x}</option>)}</Select></label>
          <label className="grid gap-1 text-sm font-medium">Seri no<Input value={dSeri} onChange={(e) => setDSeri(e.target.value)} data-testid="duzenle-seri" /></label>
          <label className="grid gap-1 text-sm font-medium">Başlangıç okuması<Input inputMode="decimal" value={dBas} onChange={(e) => setDBas(e.target.value)} disabled={(duz?.okumaSayisi ?? 0) > 0} className="text-right tabular-nums" data-testid="duzenle-bas" /></label>
          {(duz?.okumaSayisi ?? 0) > 0 && <p className="text-xs text-muted-foreground">Bu sayacın okuması olduğu için başlangıç okuması değiştirilemez.</p>}
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setDuz(null)}>Vazgeç</Button><Button onClick={duzKaydet} disabled={bekliyor} data-testid="duzenle-kaydet">Kaydet</Button></div>
      </Pencere>
    </div>
  );
}
