"use client";
import { useMemo, useState } from "react";
import { Copy, Download, FileArchive, FileText, Info, Users } from "lucide-react";
import { zipSync } from "fflate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { BosDurum } from "@/components/ortak/bos-durum";
import { HataDurumu } from "@/components/ortak/hata-durumu";
import { Tutar } from "@/components/tutar";
import { MESAJ_ENCOK_UZUNLUK, ROL_ADI, TON_ADI, ZIP_ADI, mesajDoldur, type Rol, type Ton } from "@/lib/hesap-durumu";
import type { HesapDurumuSatiri } from "@/lib/veri/hesap-durumu";
import { panoyaKopyala } from "./kopyala";
import { MesajPaneli } from "./mesaj-paneli";

type Kitle = "TUMU" | "BORCLU" | "BLOK" | "SECILI";
type RolSuzgec = "HEPSI" | Rol;
const PARCA = 20;
/** Bu sayıdan fazla PDF için ZIP öncesi onay istenir. */
const ONAY_ESIGI = 20;
const anahtar = (s: { daireKodu: string; rol: Rol }) => `${s.daireKodu}|${s.rol}`;
const TON_TONE: Record<Ton, "primary" | "warning"> = { BILGI: "primary", NAZIK: "warning", CIDDI: "warning" };

interface Ilerleme { yapilan: number; toplam: number }

export function HesapDurumuEkrani({ satirlar, bloklar, bugun, siteAd, mesajlar: ilkMesajlar, varsayilanBaslangic }: {
  satirlar: HesapDurumuSatiri[]; bloklar: string[]; bugun: string; siteAd: string; mesajlar: Record<Ton, string>; varsayilanBaslangic: string;
}) {
  const [mesajlar, setMesajlar] = useState(ilkMesajlar);
  const [kitle, setKitle] = useState<Kitle>("TUMU");
  const [blok, setBlok] = useState(bloklar[0] ?? "");
  const [rol, setRol] = useState<RolSuzgec>("HEPSI");
  const [bas, setBas] = useState(varsayilanBaslangic);
  const [bit, setBit] = useState("");
  const [secili, setSecili] = useState<Set<string>>(new Set());
  const [ilerleme, setIlerleme] = useState<Ilerleme | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [bitti, setBitti] = useState<string | null>(null);
  const [onayBekle, setOnayBekle] = useState<number | null>(null);
  const [kopyaDurumu, setKopyaDurumu] = useState<string | null>(null);

  const gorunen = useMemo(() => satirlar.filter((s) => {
    if (rol !== "HEPSI" && s.rol !== rol) return false;
    if (kitle === "BORCLU") return s.borcKurus > 0;
    if (kitle === "BLOK") return s.blok === blok;
    if (kitle === "SECILI") return secili.has(anahtar(s));
    return true;
  }), [satirlar, rol, kitle, blok, secili]);

  const seciliGorunen = gorunen.filter((s) => secili.has(anahtar(s)));
  const hepsiSecili = gorunen.length > 0 && seciliGorunen.length === gorunen.length;
  const donemSorgusu = (() => { const q = new URLSearchParams(); if (bas) q.set("bas", bas); if (bit) q.set("bit", bit); return q.toString(); })();
  const pdfAdresi = (s: HesapDurumuSatiri) => `/api/hesap-durumu/pdf?daire=${encodeURIComponent(s.daireKodu)}&rol=${s.rol}${donemSorgusu ? `&${donemSorgusu}` : ""}`;

  const degistir = (s: HesapDurumuSatiri) => setSecili((x) => { const y = new Set(x); const k = anahtar(s); if (y.has(k)) y.delete(k); else y.add(k); return y; });
  const hepsiniDegistir = () => setSecili((x) => { const y = new Set(x); if (hepsiSecili) gorunen.forEach((s) => y.delete(anahtar(s))); else gorunen.forEach((s) => y.add(anahtar(s))); return y; });

  const mesajKopyala = async (s: HesapDurumuSatiri) => {
    const m = mesajDoldur(mesajlar[s.ton], { ad: s.kisiAd, daire: s.daireKodu, site: siteAd });
    setKopyaDurumu((await panoyaKopyala(m)) ? `${s.daireKodu} (${ROL_ADI[s.rol]}) için ${TON_ADI[s.ton].toLocaleLowerCase("tr-TR")} mesaj kopyalandı` : "Kopyalanamadı; mesaj panelinden elle kopyalayın");
    setTimeout(() => setKopyaDurumu(null), 3500);
  };

  const zipIstegi = () => {
    const n = gorunen.filter((s) => secili.has(anahtar(s))).length;
    if (n > ONAY_ESIGI) setOnayBekle(n); else void zipIndir();
  };

  const zipIndir = async () => {
    setOnayBekle(null);
    const hedef = gorunen.filter((s) => secili.has(anahtar(s)));
    if (!hedef.length) return;
    setHata(null); setBitti(null); setIlerleme({ yapilan: 0, toplam: hedef.length });
    try {
      const dosyalar: Record<string, Uint8Array> = {};
      for (let i = 0; i < hedef.length; i += PARCA) {
        const parca = hedef.slice(i, i + PARCA);
        const r = await fetch("/api/hesap-durumu/toplu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ogeler: parca.map((s) => ({ daire: s.daireKodu, rol: s.rol })), bas: bas || undefined, bit: bit || undefined }) });
        const j = (await r.json().catch(() => ({}))) as { dosyalar?: { ad: string; base64: string }[]; hata?: string };
        if (!r.ok || !j.dosyalar) throw new Error(j.hata ?? "PDF'ler hazırlanamadı.");
        for (const d of j.dosyalar) dosyalar[d.ad] = Uint8Array.from(atob(d.base64), (c) => c.charCodeAt(0));
        setIlerleme({ yapilan: Math.min(i + parca.length, hedef.length), toplam: hedef.length });
      }
      const zip = zipSync(dosyalar, { level: 0 }); // PDF zaten sıkıştırılmış
      const url = URL.createObjectURL(new Blob([zip.buffer as ArrayBuffer], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url; a.download = ZIP_ADI(bugun); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setBitti(`${hedef.length} PDF, ${ZIP_ADI(bugun)} dosyasında indirildi.`);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "PDF'ler hazırlanamadı.");
    } finally { setIlerleme(null); }
  };

  const yuzde = ilerleme ? Math.round((ilerleme.yapilan / ilerleme.toplam) * 100) : 0;

  return (
    <div className="grid gap-5">
      <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-border bg-primary-soft p-4 text-sm" data-testid="bilgi-seridi">
        <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <p>PDF&apos;in içinde mektup yoktur: yalnızca borçlandırmalar, ödemeler ve kalan bakiye gösterilir. <strong>Kiracı belgesinde gecikme tazminatı yer almaz</strong> (kiracı yalnızca ana tutardan sorumludur). Belgeler kişisel veri içerir; yalnızca ilgili kişiye, bire bir gönderin, gruplara atmayın. İndirmeler kayıt altına alınır.</p>
      </div>

      <MesajPaneli mesajlar={mesajlar} onDegis={setMesajlar} />

      <Card>
        <CardContent className="grid gap-4 pt-5">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <label className="grid gap-1 text-sm font-medium">Kimler
              <Select value={kitle} onChange={(e) => setKitle(e.target.value as Kitle)} data-testid="suzgec-kitle">
                <option value="TUMU">Tüm daireler</option>
                <option value="BORCLU">Yalnız borcu olanlar</option>
                <option value="BLOK">Blok seç</option>
                <option value="SECILI">Seçtiğim daireler</option>
              </Select>
            </label>
            {kitle === "BLOK" && (
              <label className="grid gap-1 text-sm font-medium">Blok
                <Select value={blok} onChange={(e) => setBlok(e.target.value)} data-testid="suzgec-blok">{bloklar.map((b) => <option key={b} value={b}>{b}</option>)}</Select>
              </label>
            )}
            <label className="grid gap-1 text-sm font-medium">Malik / kiracı
              <Select value={rol} onChange={(e) => setRol(e.target.value as RolSuzgec)} data-testid="suzgec-rol">
                <option value="HEPSI">Malik ve kiracı</option>
                <option value="MALIK">Yalnız malikler</option>
                <option value="KIRACI">Yalnız kiracılar</option>
              </Select>
            </label>
            <label className="grid gap-1 text-sm font-medium">Dönem başı
              <Input type="date" value={bas} onChange={(e) => setBas(e.target.value)} data-testid="donem-bas" />
            </label>
            <label className="grid gap-1 text-sm font-medium">Dönem sonu <span className="text-xs font-normal text-muted-foreground">(boşsa güncel)</span>
              <Input type="date" value={bit} onChange={(e) => setBit(e.target.value)} data-testid="donem-bit" />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button onClick={zipIstegi} disabled={!seciliGorunen.length || !!ilerleme} data-testid="zip-indir"><FileArchive /> Seçilenleri ZIP olarak indir ({seciliGorunen.length})</Button>
            <Button variant="outline" onClick={hepsiniDegistir} disabled={!gorunen.length} data-testid="hepsini-sec"><Users /> {hepsiSecili ? "Seçimi kaldır" : `Görünen ${gorunen.length} satırı seç`}</Button>
            <p className="text-sm text-muted-foreground" data-testid="sayac">{gorunen.length} satır gösteriliyor, {secili.size} seçili</p>
          </div>

          {onayBekle !== null && !ilerleme && (
            <div role="alertdialog" aria-label="ZIP onayı" data-testid="zip-onay" className="flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">
              <p className="font-medium" data-testid="zip-onay-metin">{onayBekle} PDF hazırlanacak, devam?</p>
              <Button onClick={() => void zipIndir()} data-testid="zip-onay-devam">Devam</Button>
              <Button variant="outline" onClick={() => setOnayBekle(null)} data-testid="zip-onay-vazgec">Vazgeç</Button>
            </div>
          )}

          {ilerleme && (
            <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={yuzde} aria-label="PDF'ler hazırlanıyor" data-testid="zip-ilerleme" className="grid gap-1">
              <div className="h-3 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${yuzde}%` }} /></div>
              <p className="text-sm text-muted-foreground">PDF&apos;ler hazırlanıyor: {ilerleme.yapilan} / {ilerleme.toplam}</p>
            </div>
          )}
          {bitti && <p role="status" data-testid="zip-bitti" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success-text">{bitti}</p>}
          {hata && <HataDurumu ne="PDF'ler hazırlanamadı" neden={hata} kucuk testid="zip-hata" />}
          <p className="min-h-5 text-sm text-success-text" role="status" aria-live="polite" data-testid="kopya-durumu">{kopyaDurumu}</p>
        </CardContent>
      </Card>

      {satirlar.length === 0 ? (
        <BosDurum ikon={FileText} baslik="Henüz daire yok" aciklama="Hesap durumu belgesi hazırlamak için önce daireleri ve sakinleri ekleyin." eylem={{ href: "/daireler", etiket: "Dairelere git" }} />
      ) : gorunen.length === 0 ? (
        <BosDurum ikon={FileText} baslik="Bu süzgece uyan satır yok" aciklama={kitle === "SECILI" ? "Önce \"Tüm daireler\" listesinden satırları işaretleyin." : "Süzgeci değiştirerek başka daireleri görebilirsiniz."} />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm" data-testid="hesap-durumu-tablo">
              <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="w-12 px-3 py-3"><input type="checkbox" className="size-5" checked={hepsiSecili} onChange={hepsiniDegistir} aria-label="Görünen tüm satırları seç" data-testid="sec-hepsi" /></th>
                  <th className="px-3 py-3">Daire</th><th className="px-3 py-3">Kişi</th><th className="px-3 py-3">Sıfat</th>
                  <th className="px-3 py-3 text-right">Vadesi gelmiş borç</th><th className="px-3 py-3">Ton</th><th className="px-3 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {gorunen.map((s) => (
                  <tr key={anahtar(s)} className="border-t border-border" data-testid={`satir-${s.daireKodu}-${s.rol}`}>
                    <td className="px-3 py-2"><input type="checkbox" className="size-5" checked={secili.has(anahtar(s))} onChange={() => degistir(s)} aria-label={`${s.daireKodu} ${ROL_ADI[s.rol]} seç`} /></td>
                    <td className="px-3 py-2 font-semibold">{s.daireKodu}</td>
                    <td className="px-3 py-2">{s.kisiAd}</td>
                    <td className="px-3 py-2 text-muted-foreground">{ROL_ADI[s.rol]}</td>
                    <td className="px-3 py-2 text-right"><Tutar kurus={s.borcKurus} tur="borc" /></td>
                    <td className="px-3 py-2"><Badge tone={TON_TONE[s.ton]} className={s.ton === "CIDDI" ? "bg-warning-text text-white" : undefined} data-testid={`ton-${s.daireKodu}-${s.rol}`}>{TON_ADI[s.ton]}</Badge></td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-2">
                        <a href={pdfAdresi(s)} download data-testid={`pdf-${s.daireKodu}-${s.rol}`} aria-label={`${s.daireKodu} ${ROL_ADI[s.rol]} PDF indir`} className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-muted"><Download className="size-4" aria-hidden /> PDF indir</a>
                        <Button variant="outline" onClick={() => mesajKopyala(s)} data-testid={`kopyala-${s.daireKodu}-${s.rol}`} aria-label={`${s.daireKodu} ${ROL_ADI[s.rol]} için mesajı kopyala`}><Copy /> Mesajı kopyala</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">Ton: gecikmiş aidatı yok ya da az ise Bilgilendirme, 1-2 ay Nazik, 3 ay ve üzeri Ciddi. Mesaj en çok {MESAJ_ENCOK_UZUNLUK} karakter. Hukuki metinler taslaktır; avukat onayı beklenir.</p>
    </div>
  );
}
