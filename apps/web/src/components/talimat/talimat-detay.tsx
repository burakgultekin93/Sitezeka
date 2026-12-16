"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { AlertTriangle, CheckCircle2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Pencere } from "@/components/ui/pencere";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tutar } from "@/components/tutar";
import { ExcelGetirDugmesi } from "@/components/liste/excel-getir-dugmesi";
import { paraBicim, tarihBicim } from "@/lib/format";
import { talimatExcelVerisi, talimatIptal, talimatOdemeOnizleme, talimatOdendi, talimatYazdirVerisi } from "@/lib/veri/talimat-actions";
import type { OdemeOnizleme, TalimatDetay, TalimatYazdirVeri } from "@/lib/veri/talimat";
import { TalimatDurumRozeti } from "./ortak";

export function TalimatDetayEkrani({ talimat: t }: { talimat: TalimatDetay }) {
  const router = useRouter();
  const [baski, setBaski] = React.useState<TalimatYazdirVeri | null>(null);
  const [onizleme, setOnizleme] = React.useState<OdemeOnizleme | null>(null);
  const [iptalAcik, setIptalAcik] = React.useState(false);
  const [gerekce, setGerekce] = React.useState("");
  const [mesaj, setMesaj] = React.useState<string | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [mesgul, setMesgul] = React.useState(false);
  const taslak = t.durum === "TASLAK";

  async function yazdir() {
    setHata(null);
    const r = await talimatYazdirVerisi(t.id);
    if (!r.ok) { setHata(r.hata); return; }
    setBaski(r.veri);
    // çıktı DOM'a yerleştikten sonra yazdır
    setTimeout(() => window.print(), 100);
  }
  const excel = async () => { const r = await talimatExcelVerisi(t.id); return r.ok ? r.excel : r.hata; };

  async function odendiAc() {
    setHata(null); setMesgul(true);
    const r = await talimatOdemeOnizleme(t.id);
    setMesgul(false);
    if (!r.ok) { setHata(r.hata); return; }
    setOnizleme(r.onizleme);
  }
  async function odendiOnayla() {
    if (mesgul) return;
    setMesgul(true); setHata(null);
    const r = await talimatOdendi(t.id, { onayladi: true });
    setMesgul(false);
    setOnizleme(null);
    if (!r.ok) { setHata(r.hata); sonraYenile(router); return; }
    setMesaj(`${r.sonuc.kod} ödendi olarak işlendi: ${r.sonuc.fisler.length} muhasebe kaydı, toplam ${paraBicim(r.sonuc.toplamKurus)}.`);
    sonraYenile(router);
  }
  async function iptalEt() {
    if (mesgul) return;
    setMesgul(true); setHata(null);
    const r = await talimatIptal(t.id, gerekce);
    setMesgul(false);
    if (!r.ok) { setHata(r.hata); return; }
    setIptalAcik(false); setMesaj(`${t.kod} iptal edildi. Muhasebe kaydı oluşmadı.`); sonraYenile(router);
  }

  return (
    <div className="grid min-w-0 gap-5 [&>*]:min-w-0" data-testid="talimat-detay" data-durum={t.durum}>
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <TalimatDurumRozeti durum={t.durum} />
        <span className="text-sm text-muted-foreground">{t.turEtiket} · {tarihBicim(t.tarih)} · {t.kasaAd}</span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <ExcelGetirDugmesi getir={excel} testid="talimat-excel" />
          <Button type="button" variant="outline" size="sm" onClick={yazdir} data-testid="talimat-yazdir"><Printer aria-hidden />Yazdır</Button>
          {taslak && <Button type="button" variant="outline" size="sm" onClick={() => { setIptalAcik(true); setGerekce(""); setHata(null); }} data-testid="talimat-iptal">İptal et</Button>}
          {taslak && <Button type="button" size="sm" onClick={odendiAc} disabled={mesgul} data-testid="talimat-odendi"><CheckCircle2 aria-hidden />Ödendi</Button>}
        </div>
      </div>

      {mesaj && <p role="status" data-testid="talimat-mesaj" className="rounded-lg border border-success/40 bg-success-soft p-3 text-sm text-success-text print:hidden">{mesaj}</p>}
      {hata && <p role="alert" data-testid="talimat-hata" className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text print:hidden">{hata}</p>}
      {t.durum === "IPTAL" && <p className="rounded-lg border border-border bg-muted p-3 text-sm print:hidden" data-testid="iptal-neden">Bu talimat iptal edildi. Gerekçe: {t.iptalNeden ?? "—"}</p>}
      {t.durum === "ODENDI" && <p className="rounded-lg border border-success/40 bg-success-soft p-3 text-sm text-success-text print:hidden" data-testid="odendi-bilgi">Bu talimat ödendi{t.odemeTarihi ? ` (${tarihBicim(t.odemeTarihi)})` : ""}; tekrar ödenemez.</p>}
      {t.uyarilar.length > 0 && (
        <ul className="grid gap-2 print:hidden" aria-label="Uyarılar" data-testid="talimat-uyarilar">
          {t.uyarilar.map((u, i) => <li key={i} className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{u}</li>)}
        </ul>
      )}

      {/* Telefon (< md): IBAN kesilmesin diye her satır kart; tablo yalnız md ve üstünde */}
      <ul className="space-y-3 md:hidden print:hidden" data-testid="talimat-kartlar">
        {t.satirlar.map((s) => (
          <li key={s.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 font-medium"><span className="text-muted-foreground">{s.sira}. </span>{s.aliciAd}</p>
              <span className="shrink-0 whitespace-nowrap"><Tutar kurus={s.tutarKurus} tur="notr" /></span>
            </div>
            {s.uyari && <p className="mt-1 text-xs text-warning-text">{s.uyari}</p>}
            <p className="mt-2 break-all text-sm tabular-nums text-muted-foreground">{s.ibanMaske ?? "—"}</p>
            <p className="mt-1 text-sm">{s.aciklama ?? "—"}{s.belgeNo ? <span className="text-muted-foreground"> · {s.belgeNo}</span> : null}</p>
          </li>
        ))}
        <li className="flex items-center justify-between rounded-xl border-2 border-foreground/30 bg-muted/60 p-4 font-semibold">
          <span>Toplam ({t.satirSayisi} satır)</span><span className="whitespace-nowrap">{paraBicim(t.toplamKurus)}</span>
        </li>
      </ul>

      <Card className="hidden print:hidden md:block">
        <CardContent className="p-0">
          <Table>
            <THead><TR className="hover:bg-transparent"><TH>Sıra</TH><TH>Alıcı</TH><TH>IBAN</TH><TH>Açıklama</TH><TH>Belge</TH><TH align="right">Tutar</TH></TR></THead>
            <TBody>
              {t.satirlar.map((s) => (
                <TR key={s.id} data-testid="talimat-kalem">
                  <TD>{s.sira}</TD><TD className="min-w-40 font-medium">{s.aliciAd}{s.uyari && <span className="block text-xs font-normal text-warning-text">{s.uyari}</span>}</TD>
                  <TD className="whitespace-nowrap tabular-nums text-muted-foreground">{s.ibanMaske ?? "—"}</TD><TD>{s.aciklama ?? "—"}</TD><TD className="whitespace-nowrap">{s.belgeNo ?? "—"}</TD>
                  <TD align="right"><Tutar kurus={s.tutarKurus} tur="notr" /></TD>
                </TR>
              ))}
              <TR className="border-t-2 border-foreground/30 bg-muted/60 font-semibold hover:bg-muted/60"><TD colSpan={5}>Toplam ({t.satirSayisi} satır)</TD><TD align="right" className="whitespace-nowrap" data-testid="talimat-toplam" data-kurus={t.toplamKurus}>{paraBicim(t.toplamKurus)}</TD></TR>
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground print:hidden">Bu belge banka talimatı değildir; ödeme taslak listesidir. Yazdırılan ve Excel çıktısında IBAN alanı boş bırakılır; bankada siz girersiniz.</p>

      {/* Yazdırma çıktısı: yalnız yazdırmada görünür; IBAN daima "________" (hizmet verisi) */}
      {baski && (
        <div className="hidden print:block" data-testid="talimat-baski">
          <p className="text-sm">{baski.siteAd} · {tarihBicim(baski.tarih)} · {baski.kasaAd}</p>
          <h1 className="mb-2 text-xl font-bold">{baski.baslik}</h1>
          <table className="w-full border-collapse text-sm">
            <thead><tr className="border-b border-black text-left"><th className="py-1">Sıra</th><th>Alıcı</th><th>IBAN</th><th className="text-right">Tutar</th><th>Açıklama</th><th>Belge no</th></tr></thead>
            <tbody>{baski.satirlar.map((s) => <tr key={s.sira} className="border-b border-black/40"><td className="py-1.5">{s.sira}</td><td>{s.alici}</td><td className="tabular-nums">{s.iban}</td><td className="text-right tabular-nums">{paraBicim(s.tutarKurus)}</td><td>{s.aciklama}</td><td>{s.belgeNo}</td></tr>)}</tbody>
            <tfoot><tr className="font-bold"><td colSpan={3} className="pt-2">Toplam ({baski.satirSayisi} satır)</td><td className="pt-2 text-right tabular-nums">{paraBicim(baski.toplamKurus)}</td><td colSpan={2} /></tr></tfoot>
          </table>
          <p className="mt-3 text-xs">{baski.not}</p>
        </div>
      )}

      <Pencere acik={onizleme !== null} kapat={() => setOnizleme(null)} baslik={onizleme ? `${onizleme.kod} ödendi olarak işaretlensin mi?` : ""} testid="odendi-pencere">
        {onizleme && (
          <div className="mt-3 grid gap-3 text-sm">
            <p>Ödemeyi bankada yaptığınızı onaylıyorsunuz. Onaylayınca aşağıdaki muhasebe kaydı <strong>{tarihBicim(onizleme.tarih)}</strong> tarihiyle oluşur; <strong>{onizleme.kasaAd}</strong> hesabından <strong>{paraBicim(onizleme.toplamKurus)}</strong> çıkar.</p>
            <div className="max-h-64 overflow-auto rounded-lg border border-border" data-testid="yevmiye-onizleme">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="border-b border-border bg-muted text-left"><th className="p-2">Hesap</th><th className="p-2">Açıklama</th><th className="p-2 text-right">Borç</th><th className="p-2 text-right">Alacak</th></tr></thead>
                <tbody>{onizleme.yevmiye.map((y, i) => <tr key={i} className="border-b border-border last:border-0"><td className="p-2 whitespace-nowrap">{y.hesapKod} {y.hesapAd}</td><td className="p-2">{y.aciklama}</td><td className="p-2 text-right tabular-nums">{y.borcKurus ? paraBicim(y.borcKurus) : ""}</td><td className="p-2 text-right tabular-nums">{y.alacakKurus ? paraBicim(y.alacakKurus) : ""}</td></tr>)}</tbody>
              </table>
            </div>
            {onizleme.uyarilar.map((u, i) => <p key={i} className="flex items-start gap-2 text-warning-text"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{u}</p>)}
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => setOnizleme(null)} data-testid="odendi-vazgec">Vazgeç</Button>
              <Button type="button" onClick={odendiOnayla} disabled={mesgul} data-testid="odendi-onayla">{mesgul ? "İşleniyor…" : "Onayla, ödendi say"}</Button>
            </div>
          </div>
        )}
      </Pencere>

      <Pencere acik={iptalAcik} kapat={() => setIptalAcik(false)} baslik={`${t.kod} iptal edilsin mi?`} testid="iptal-pencere">
        <div className="mt-3 grid gap-3 text-sm">
          <p>İptal edilen talimat silinmez, "İPTAL" olarak kalır. Muhasebe kaydı oluşmaz.</p>
          <label className="grid gap-1 font-medium" htmlFor="iptal-gerekce">İptal gerekçesi (zorunlu)
            <textarea id="iptal-gerekce" value={gerekce} onChange={(e) => setGerekce(e.target.value)} rows={3} maxLength={300} className="rounded-lg border border-border bg-card p-3 text-sm font-normal" data-testid="iptal-gerekce" />
          </label>
          {hata && <p role="alert" className="text-danger">{hata}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIptalAcik(false)}>Vazgeç</Button>
            <Button type="button" onClick={iptalEt} disabled={mesgul || gerekce.trim().length < 3} data-testid="iptal-onayla">Talimatı iptal et</Button>
          </div>
        </div>
      </Pencere>
    </div>
  );
}
