"use client";
import * as React from "react";
import { FileSpreadsheet, FileText, Printer, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TarihAlani } from "@/components/ui/tarih-alani";
import { KaydirmaliTablo } from "@/components/ortak/kaydirmali-tablo";
import { TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { BosDurum } from "@/components/bos-durum";
import { Tutar } from "@/components/tutar";
import { BakiyeHucre } from "./bakiye-hucre";
import { tarihBicim } from "@/lib/format";
import { cariOzetiAction, hesapOzetiAction } from "@/lib/veri/liste-filtre-actions";
import { hesapOzetiYazdirAdresi, xlsxIndir, yazdirSayfasiAc } from "@/lib/istemci-indir";
import { ScrollText } from "lucide-react";

interface Satir { tarih: string; aciklama: string; borc: number; alacak: number; bakiye: number }
interface Ozet { devir: number; satirlar: Satir[]; kapanis: number; toplamBorc: number; toplamAlacak: number }

/**
 * Tek daire veya tek cari için hesap özeti (yürüyen bakiyeli ekstre). Hem satır penceresinde hem daire kartı sekmesinde AYNI bileşen.
 * Tarih aralığı varsayılanı: yıl başı → bugün. Excel / PDF / Yazdır aynı veriyi kullanır (hesap /api/rapor + veri katmanı).
 */
export function HesapOzetiGorunum({ tur, kimlik, bugun }: { tur: "daire" | "cari"; kimlik: string; bugun: string }) {
  const [bas, setBas] = React.useState(`${bugun.slice(0, 4)}-01-01`);
  const [bit, setBit] = React.useState(bugun);
  const [veri, setVeri] = React.useState<Ozet | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [yuk, setYuk] = React.useState(true);
  const [indiriyor, setIndiriyor] = React.useState(false);
  const sira = React.useRef(0);

  const getir = React.useCallback(async (b: string, s: string) => {
    const n = ++sira.current;
    setYuk(true); setHata(null);
    const r = tur === "daire"
      ? await hesapOzetiAction({ daireIdler: [kimlik], baslangic: b, bitis: s })
      : await cariOzetiAction({ cariIdler: [kimlik], baslangic: b, bitis: s });
    if (n !== sira.current) return;
    setYuk(false);
    if (!r.ok) { setHata(r.hata); setVeri(null); return; }
    const o = r.ozet as { daireler?: Ozet[]; cariler?: Ozet[] };
    setVeri((tur === "daire" ? o.daireler?.[0] : o.cariler?.[0]) ?? null);
  }, [tur, kimlik]);
  React.useEffect(() => { void getir(bas, bit); }, [kimlik, tur]); // eslint-disable-line react-hooks/exhaustive-deps

  const gecerli = /^\d{4}-\d{2}-\d{2}$/.test(bas) && /^\d{4}-\d{2}-\d{2}$/.test(bit) && bas <= bit;
  async function excel() {
    setIndiriyor(true);
    const m = await xlsxIndir("/api/rapor/hesap-ozeti", { tur, ids: [kimlik], bas, bit }, `hesap-ozeti-${kimlik}.xlsx`);
    setIndiriyor(false);
    if (m) setHata(m);
  }
  const yaz = (oto: "yazdir" | "pdf") => yazdirSayfasiAc(hesapOzetiYazdirAdresi({ tur, ids: [kimlik], bas, bit }, oto));

  return (
    <div className="grid gap-4" data-testid="hesap-ozeti">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-medium">Başlangıç<TarihAlani value={bas} max={bit} onChange={(e) => setBas(e.target.value)} className="w-40" aria-label="Başlangıç tarihi" /></label>
        <label className="grid gap-1 text-sm font-medium">Bitiş<TarihAlani value={bit} onChange={(e) => setBit(e.target.value)} className="w-40" aria-label="Bitiş tarihi" /></label>
        <Button variant="outline" onClick={() => getir(bas, bit)} disabled={!gecerli || yuk} data-testid="ozet-goster"><RefreshCw className={yuk ? "animate-spin" : ""} aria-hidden /> Göster</Button>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="max-sm:h-11" onClick={excel} disabled={!gecerli || indiriyor} data-testid="ozet-excel"><FileSpreadsheet aria-hidden /> {indiriyor ? "Hazırlanıyor…" : "Excel"}</Button>
          <Button variant="outline" size="sm" className="max-sm:h-11" onClick={() => yaz("pdf")} disabled={!gecerli} data-testid="ozet-pdf"><FileText aria-hidden /> PDF</Button>
          <Button variant="outline" size="sm" className="max-sm:h-11" onClick={() => yaz("yazdir")} disabled={!gecerli} data-testid="ozet-yazdir"><Printer aria-hidden /> Yazdır</Button>
        </div>
      </div>
      {!gecerli && <p role="alert" className="text-sm text-warning-text">Başlangıç tarihi bitişten sonra olamaz.</p>}
      {hata && <p role="alert" data-testid="ozet-hata" className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-text">{hata}</p>}
      {yuk && !veri && <div className="grid gap-2" aria-busy="true" aria-label="Hesap özeti yükleniyor">{[0, 1, 2, 3].map((i) => <div key={i} className="h-9 animate-pulse rounded-lg bg-muted" />)}</div>}
      {veri && (
        <div className={yuk ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <dl className="mb-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <Kutu ad="Devir" deger={<BakiyeHucre kurus={veri.devir} />} />
            <Kutu ad="Dönem borcu" deger={<Tutar kurus={veri.toplamBorc} tur="borc" />} />
            <Kutu ad="Dönem ödemesi" deger={<Tutar kurus={veri.toplamAlacak} tur="alacak" />} />
            <Kutu ad="Kapanış" deger={<span data-testid="ozet-kapanis" data-kurus={veri.kapanis}><BakiyeHucre kurus={veri.kapanis} /></span>} />
          </dl>
          {veri.satirlar.length === 0 ? (
            <BosDurum ikon={ScrollText} baslik="Bu aralıkta hareket yok" aciklama="Tarih aralığını genişletin; devir bakiyesi yukarıda görünür." />
          ) : (
            <KaydirmaliTablo etiket="Hesap özeti hareketleri" maxYukseklik="26rem">
              <THead><TR className="hover:bg-transparent"><TH>Tarih</TH><TH>Açıklama</TH><TH align="right">Borç</TH><TH align="right">Alacak</TH><TH align="right">Bakiye</TH></TR></THead>
              <TBody>
                {veri.satirlar.map((s, i) => (
                  <TR key={i} data-testid="ozet-satir">
                    <TD className="whitespace-nowrap">{tarihBicim(s.tarih)}</TD>
                    <TD className="min-w-[10rem]">{s.aciklama}</TD>
                    <TD align="right">{s.borc ? <Tutar kurus={s.borc} tur="borc" /> : <span className="text-muted-foreground">—</span>}</TD>
                    <TD align="right">{s.alacak ? <Tutar kurus={s.alacak} tur="alacak" /> : <span className="text-muted-foreground">—</span>}</TD>
                    <TD align="right"><BakiyeHucre kurus={s.bakiye} alacakEtiketi={false} /></TD>
                  </TR>
                ))}
              </TBody>
            </KaydirmaliTablo>
          )}
        </div>
      )}
    </div>
  );
}

function Kutu({ ad, deger }: { ad: string; deger: React.ReactNode }) {
  return <div className="rounded-lg border border-border bg-card px-3 py-2"><dt className="text-xs text-muted-foreground">{ad}</dt><dd className="mt-0.5 text-sm font-semibold">{deger}</dd></div>;
}
