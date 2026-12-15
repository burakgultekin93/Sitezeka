"use client";
import * as React from "react";
import { Copy, Download, FileArchive, Info, Mail, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pencere } from "@/components/ui/pencere";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { panoyaKopyala } from "@/components/hesap-durumu/kopyala";
import { ZIP_ONAY_ESIGI, pdfZipIndir } from "@/components/hesap-durumu/zip-indir";
import { EPOSTA_SABLONLARI, EPOSTA_SABLON_SIRASI, PDF_EKLENIR, epostaDoldur, mailtoAdresi, tonSablonu, type EpostaSablonKod } from "@/lib/eposta-sablonlari";
import { ROL_ADI, TON_ADI } from "@/lib/hesap-durumu";
import { tarihBicim } from "@/lib/format";
import { epostaEylemIzi, epostaPaketiGetir, type EpostaEylemi, type EpostaIstegi, type EpostaOgesi } from "@/lib/veri/uyeler-actions";

type Secim = "OTOMATIK" | EpostaSablonKod;
interface Kart extends EpostaOgesi { sablon: EpostaSablonKod; konu: string; govde: string }
const anahtar = (o: { kisiId: string; daire: string; rol: string }) => `${o.kisiId}|${o.daire}|${o.rol}`;
const alan = "w-full rounded-lg border border-border bg-card px-3 py-2 text-sm";

export function EpostaPenceresi({ acik, kapat, istekler, eskiAtlanan }: { acik: boolean; kapat: () => void; istekler: EpostaIstegi[]; eskiAtlanan: number }) {
  const [durum, setDurum] = React.useState<"yukleniyor" | "hazir" | "hata">("yukleniyor");
  const [hata, setHata] = React.useState<string | null>(null);
  const [siteAd, setSiteAd] = React.useState("");
  const [bugun, setBugun] = React.useState("");
  const [ham, setHam] = React.useState<EpostaOgesi[]>([]);
  const [kartlar, setKartlar] = React.useState<Record<string, Kart>>({});
  const [genel, setGenel] = React.useState<Secim>("OTOMATIK");
  const [bilgi, setBilgi] = React.useState<string | null>(null);
  const [zip, setZip] = React.useState<{ yapilan: number; toplam: number } | null>(null);
  const [zipOnay, setZipOnay] = React.useState<number | null>(null);
  const [zipHata, setZipHata] = React.useState<string | null>(null);
  const zamanlayici = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const kartUret = React.useCallback((o: EpostaOgesi, kod: EpostaSablonKod, site: string, tarih: string): Kart => {
    const s = EPOSTA_SABLONLARI[kod];
    const d = { ad: o.ad, daire: o.daire, site, tarih: tarihBicim(tarih) };
    return { ...o, sablon: kod, konu: epostaDoldur(s.konu, d), govde: epostaDoldur(s.govde, d) };
  }, []);

  React.useEffect(() => {
    if (!acik) return;
    let iptal = false;
    setDurum("yukleniyor"); setHata(null); setGenel("OTOMATIK"); setZipHata(null); setZipOnay(null);
    void epostaPaketiGetir(istekler).then((r) => {
      if (iptal) return;
      if (!r.ok) { setHata(r.hata); setDurum("hata"); return; }
      setSiteAd(r.siteAd); setBugun(r.bugun); setHam(r.ogeler);
      setKartlar(Object.fromEntries(r.ogeler.filter((o) => !o.atlama).map((o) => [anahtar(o), kartUret(o, tonSablonu(o.ton), r.siteAd, r.bugun)])));
      setDurum("hazir");
    });
    return () => { iptal = true; };
  }, [acik, istekler, kartUret]);

  const liste = Object.values(kartlar);
  const atlananlar = ham.filter((o) => o.atlama);

  function genelDegis(v: Secim) {
    setGenel(v);
    setKartlar((k) => Object.fromEntries(Object.entries(k).map(([a, c]) => [a, kartUret(c, v === "OTOMATIK" ? tonSablonu(c.ton) : v, siteAd, bugun)])));
  }
  const kartSablon = (a: string, kod: EpostaSablonKod) => setKartlar((k) => ({ ...k, [a]: kartUret(k[a]!, kod, siteAd, bugun) }));
  const kartAlan = (a: string, alanAdi: "konu" | "govde", v: string) => setKartlar((k) => ({ ...k, [a]: { ...k[a]!, [alanAdi]: v } }));

  function duyur(m: string) { setBilgi(m); if (zamanlayici.current) clearTimeout(zamanlayici.current); zamanlayici.current = setTimeout(() => setBilgi(null), 4000); }
  async function kopyala(metin: string, tur: EpostaEylemi, ne: string) {
    const ok = await panoyaKopyala(metin);
    duyur(ok ? `${ne} kopyalandı` : "Kopyalanamadı; metni elle seçip kopyalayın");
    if (ok) void epostaEylemIzi(tur, 1);
  }

  const zipHedef = liste.filter((k) => PDF_EKLENIR(k.sablon));
  async function zipIndir() {
    setZipOnay(null); setZipHata(null);
    if (!zipHedef.length) return;
    setZip({ yapilan: 0, toplam: zipHedef.length });
    try { await pdfZipIndir(zipHedef.map((k) => ({ daire: k.daire, rol: k.rol })), bugun, {}, (yapilan, toplam) => setZip({ yapilan, toplam })); duyur(`${zipHedef.length} PDF ZIP olarak indirildi`); }
    catch (e) { setZipHata(e instanceof Error ? e.message : "PDF'ler hazırlanamadı."); }
    finally { setZip(null); }
  }

  return (
    <Pencere acik={acik} kapat={kapat} baslik="Toplu e-posta hazırla" genislik="56rem" testid="eposta-penceresi"
      altBaslik={`${istekler.length} kişi seçildi${eskiAtlanan > 0 ? `, ${eskiAtlanan} eski üye listeye alınmadı` : ""}`}>
      <div className="grid gap-4">
        <p className="flex items-start gap-2 rounded-lg bg-primary-soft px-3 py-2.5 text-sm" data-testid="eposta-not">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span><strong>Sistem e-posta göndermez; metni kopyalayıp kendi e-posta programınızdan gönderin.</strong> Her kişiye ayrı e-posta hazırlanır; toplu alıcı (BCC) kullanmayın. Hesap durumu PDF&apos;i ekte siz eklersiniz. Kiracının PDF&apos;inde gecikme tazminatı yer almaz.</span>
        </p>
        <p className="text-xs font-semibold text-warning-text" data-testid="eposta-taslak">TASLAK — AVUKAT ONAYI BEKLİYOR. Metinler genel bilgilendirme amaçlıdır; göndermeden önce okuyun.</p>

        {durum === "yukleniyor" && <div role="status" aria-label="E-posta listesi hazırlanıyor" className="grid gap-2">{[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />)}</div>}
        {durum === "hata" && <p role="alert" className="rounded-lg bg-warning-soft px-3 py-2.5 text-sm text-warning-text" data-testid="eposta-hata">{hata}</p>}

        {durum === "hazir" && (
          <>
            <div className="flex flex-wrap items-end gap-3 rounded-[var(--radius-card)] border border-border bg-card p-3">
              <label className="grid gap-1 text-sm font-medium">Şablon (herkese uygula)
                <Select value={genel} onChange={(e) => genelDegis(e.target.value as Secim)} data-testid="eposta-sablon-genel" className="min-w-64">
                  <option value="OTOMATIK">Her kişi için önerilen ton</option>
                  {EPOSTA_SABLON_SIRASI.map((k) => <option key={k} value={k}>{EPOSTA_SABLONLARI[k].ad}</option>)}
                </Select>
              </label>
              <Button variant="outline" onClick={() => (zipHedef.length > ZIP_ONAY_ESIGI ? setZipOnay(zipHedef.length) : void zipIndir())} disabled={!zipHedef.length || !!zip} data-testid="eposta-zip"><FileArchive aria-hidden /> Tüm PDF&apos;leri ZIP indir ({zipHedef.length})</Button>
              <p className="text-sm text-muted-foreground" data-testid="eposta-sayac">{liste.length} kişi hazır{atlananlar.length > 0 ? `, ${atlananlar.length} kişi atlandı` : ""}</p>
            </div>
            {zipOnay !== null && !zip && (
              <div role="alertdialog" aria-label="ZIP onayı" className="flex flex-wrap items-center gap-3 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">
                <p className="font-medium">{zipOnay} PDF hazırlanacak, devam?</p>
                <Button onClick={() => void zipIndir()}>Devam</Button><Button variant="outline" onClick={() => setZipOnay(null)}>Vazgeç</Button>
              </div>
            )}
            {zip && <p role="progressbar" aria-valuemin={0} aria-valuemax={zip.toplam} aria-valuenow={zip.yapilan} aria-label="PDF'ler hazırlanıyor" className="text-sm text-muted-foreground" data-testid="eposta-zip-ilerleme">PDF&apos;ler hazırlanıyor: {zip.yapilan} / {zip.toplam}</p>}
            {zipHata && <p role="alert" className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-text">{zipHata}</p>}
            <p className="min-h-5 text-sm text-success-text" role="status" aria-live="polite" data-testid="eposta-durum">{bilgi}</p>

            {atlananlar.length > 0 && (
              <div className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text" data-testid="eposta-atlananlar">
                <p className="flex items-center gap-2 font-semibold"><TriangleAlert className="size-4" aria-hidden />{atlananlar.length} kişi atlandı</p>
                <ul className="mt-1 list-disc pl-5">{atlananlar.map((o) => <li key={anahtar(o)}>{o.ad || "Kişi"} ({o.daire}, {ROL_ADI[o.rol].toLocaleLowerCase("tr-TR")}): {o.atlama}</li>)}</ul>
                <p className="mt-1 text-xs">E-posta adresini kişi kartından ekleyebilirsiniz.</p>
              </div>
            )}

            <ul className="grid gap-4" aria-label="Hazırlanan e-postalar">
              {liste.map((k) => {
                const a = anahtar(k);
                const t = `${k.daire}-${k.rol}`;
                return (
                  <li key={a} className="grid gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4" data-testid={`eposta-kart-${t}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-base">{k.ad}</strong>
                      <span className="text-sm text-muted-foreground">{k.daire}</span>
                      <Badge tone={k.rol === "MALIK" ? "primary" : "accent"}>{ROL_ADI[k.rol]}</Badge>
                      <Badge tone={k.ton === "BILGI" ? "neutral" : "warning"} title="Vadesi geçmiş aidat ay sayısına göre önerilen ton">Önerilen ton: {TON_ADI[k.ton]}</Badge>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
                      <label className="grid gap-1 text-sm font-medium">Alıcı
                        <span className="flex gap-2"><Input readOnly value={k.eposta ?? ""} data-testid={`eposta-adres-${t}`} aria-label={`${k.ad} e-posta adresi`} />
                          <Button variant="outline" onClick={() => void kopyala(k.eposta ?? "", "KOPYALA_ADRES", "Adres")} aria-label={`${k.ad} adresini kopyala`} data-testid={`eposta-adres-kopya-${t}`}><Copy aria-hidden /></Button></span>
                      </label>
                      <label className="grid gap-1 text-sm font-medium">Şablon
                        <Select value={k.sablon} onChange={(e) => kartSablon(a, e.target.value as EpostaSablonKod)} data-testid={`eposta-sablon-${t}`}>{EPOSTA_SABLON_SIRASI.map((s) => <option key={s} value={s}>{EPOSTA_SABLONLARI[s].ad}</option>)}</Select>
                      </label>
                    </div>
                    <label className="grid gap-1 text-sm font-medium">Konu
                      <span className="flex gap-2"><Input value={k.konu} onChange={(e) => kartAlan(a, "konu", e.target.value)} data-testid={`eposta-konu-${t}`} />
                        <Button variant="outline" onClick={() => void kopyala(k.konu, "KOPYALA_KONU", "Konu")} aria-label={`${k.ad} konusunu kopyala`} data-testid={`eposta-konu-kopya-${t}`}><Copy aria-hidden /></Button></span>
                    </label>
                    <label className="grid gap-1 text-sm font-medium">Metin <span className="text-xs font-normal text-muted-foreground">(ekranda düzenleyebilirsiniz; değişiklik kaydedilmez)</span>
                      <textarea rows={8} value={k.govde} onChange={(e) => kartAlan(a, "govde", e.target.value)} className={alan} data-testid={`eposta-govde-${t}`} />
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="outline" onClick={() => void kopyala(k.govde, "KOPYALA_GOVDE", "Metin")} data-testid={`eposta-govde-kopya-${t}`}><Copy aria-hidden /> Metni kopyala</Button>
                      {PDF_EKLENIR(k.sablon) && (
                        <a href={`/api/hesap-durumu/pdf?daire=${encodeURIComponent(k.daire)}&rol=${k.rol}`} download data-testid={`eposta-pdf-${t}`} aria-label={`${k.ad} ${k.daire} hesap durumu PDF indir`}
                          className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-muted"><Download className="size-4" aria-hidden /> PDF&apos;i indir</a>
                      )}
                      <a href={mailtoAdresi(k.eposta ?? "", k.konu, k.govde)} onClick={() => void epostaEylemIzi("MAILTO", 1)} data-testid={`eposta-mailto-${t}`} aria-label={`${k.ad} için e-posta programında aç`}
                        className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90"><Mail className="size-4" aria-hidden /> E-posta programında aç</a>
                    </div>
                    {PDF_EKLENIR(k.sablon)
                      ? <p className="text-xs text-muted-foreground" data-testid={`eposta-pdf-notu-${t}`}>Not: e-posta programı dosya ekleyemez; açılan iletiye indirdiğiniz PDF&apos;i ekleyip gönderin.{k.rol === "KIRACI" ? " Kiracı PDF'inde gecikme tazminatı yer almaz." : ""}</p>
                      : <p className="text-xs text-muted-foreground">Genel duyuruya kişiye özel hesap PDF&apos;i eklenmez. Köşeli parantezli [KONU] bölümünü doldurun.</p>}
                  </li>
                );
              })}
            </ul>
            {liste.length === 0 && <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">E-postası olan kişi kalmadı. Seçtiğiniz kişilerin e-posta adresini kişi kartından ekleyin.</p>}
          </>
        )}
      </div>
    </Pencere>
  );
}
