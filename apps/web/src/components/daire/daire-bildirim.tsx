"use client";
import * as React from "react";
import { AlertTriangle, FileText, Info, MessageSquare, Printer, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { PanelAltCubuk } from "@/components/ortak/yan-panel";
import { HataKutusu, RolRozeti, Yukleniyor } from "@/components/kisi/kisi-ortak";
import { paraBicim } from "@/lib/format";
import { borcBildirimOlustur, borcBildirimOnizle, daireKisiGecmisi, type BorcBildirimSonucu } from "@/lib/veri/kisi-karti-actions";
import type { BorcBildirimOnizleme } from "@/lib/veri/kisi-karti-actions";

type Kanal = "YAZI" | "PORTAL" | "SMS";
const DURUM_AD: Record<string, string> = { HAZIRLANDI: "Hazırlandı (yazdırmaya hazır)", PORTALDA: "Sakin portalında", SIMULE_EDILDI: "Simülasyon (gerçek SMS gitmedi)", ATLANDI: "Atlandı" };
const KANAL_AD: Record<Kanal, string> = { YAZI: "Yazılı bildirim", PORTAL: "Portal bildirimi", SMS: "SMS" };

/** Daire kartı "Bildirim" sekmesi: muhatap seç, önizle, kanalları işaretle, oluştur. Hiçbir şey "Oluştur"a basılana kadar kaydedilmez. */
export function BildirimSekmesi({ daireKod }: { daireKod: string }) {
  const [muhataplar, setMuhataplar] = React.useState<{ kisiId: string; ad: string; rol: "MALIK" | "KIRACI" }[] | null>(null);
  const [kisiId, setKisiId] = React.useState("");
  const [on, setOn] = React.useState<BorcBildirimOnizleme | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = React.useState(false);
  const [kanallar, setKanallar] = React.useState<Record<Kanal, boolean>>({ YAZI: true, PORTAL: true, SMS: true });
  const [sonuc, setSonuc] = React.useState<BorcBildirimSonucu | null>(null);
  const [bekliyor, setBekliyor] = React.useState(false);
  const [olusturHata, setOlusturHata] = React.useState<string | null>(null);

  React.useEffect(() => {
    let iptal = false;
    setMuhataplar(null); setKisiId(""); setOn(null); setSonuc(null);
    daireKisiGecmisi(daireKod).then((r) => {
      if (iptal) return;
      if (!r.ok) { setHata(r.hata); setMuhataplar([]); return; }
      const l = r.gecmis.kayitlar.filter((k) => k.aktif).map((k) => ({ kisiId: k.kisiId, ad: k.ad, rol: k.rol }));
      const tek = new Map<string, (typeof l)[number]>();
      for (const k of l) if (!tek.has(k.kisiId)) tek.set(k.kisiId, k);
      const liste = [...tek.values()];
      setMuhataplar(liste); setHata(null);
      setKisiId(liste[0]?.kisiId ?? "");
    }).catch(() => { if (!iptal) { setHata("Muhatap listesi okunamadı."); setMuhataplar([]); } });
    return () => { iptal = true; };
  }, [daireKod]);

  React.useEffect(() => {
    if (!kisiId) { setOn(null); return; }
    let iptal = false;
    setYukleniyor(true); setHata(null); setSonuc(null); setOlusturHata(null);
    borcBildirimOnizle(daireKod, kisiId).then((r) => {
      if (iptal) return;
      setYukleniyor(false);
      if (!r.ok) { setHata(r.hata); setOn(null); return; }
      setOn(r.onizleme);
      setKanallar({ YAZI: true, PORTAL: true, SMS: r.onizleme.sms.gonderilebilir });
    }).catch(() => { if (!iptal) { setYukleniyor(false); setHata("Önizleme hazırlanamadı. Tekrar deneyin."); } });
    return () => { iptal = true; };
  }, [daireKod, kisiId]);

  const secili = (Object.keys(kanallar) as Kanal[]).filter((k) => kanallar[k]);
  async function olustur() {
    if (!on || bekliyor || secili.length === 0) return;
    setBekliyor(true); setOlusturHata(null);
    try {
      const r = await borcBildirimOlustur({ daireId: daireKod, kisiId, kanallar: secili });
      if (!r.ok) { setOlusturHata(r.hata); return; }
      setSonuc(r.sonuc);
    } catch { setOlusturHata("Oluşturulamadı: bağlantı sorunu. Tekrar deneyin."); } finally { setBekliyor(false); }
  }
  const yaziAdresi = (oto: "yazdir" | "pdf") => `/yazdir/borc-yazisi?daire=${encodeURIComponent(daireKod)}&kisi=${encodeURIComponent(kisiId)}&oto=${oto}`;

  if (muhataplar === null) return <Yukleniyor etiket="Muhataplar yükleniyor" />;
  if (muhataplar.length === 0) return <div data-testid="bildirim-sekmesi">{hata ? <HataKutusu>{hata}</HataKutusu> : <p className="rounded-lg bg-muted px-3 py-3 text-sm text-muted-foreground" data-testid="bildirim-muhatap-yok">Bu bölümde aktif malik ya da kiracı yok; bildirim gönderilecek kimse bulunamadı. Önce Kişiler sekmesinden ekleyin.</p>}</div>;

  const yaziUyari = on?.uyarilar.filter((u) => !/IBAN/.test(u)) ?? [];
  const ibanYok = on?.yazi.iban === "________";
  return (
    <div className="grid gap-4" data-testid="bildirim-sekmesi">
      <p className="flex items-start gap-2 rounded-lg bg-primary-soft px-3 py-2.5 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /><span>Önce önizleyin; <strong>Oluştur</strong>&nbsp;düğmesine basana kadar hiçbir şey kaydedilmez. SMS bu sürümde simülasyondur, gerçek SMS gitmez.</span></p>
      <label className="grid gap-1 text-sm font-medium">Muhatap (kime?)
        <Select value={kisiId} onChange={(e) => setKisiId(e.target.value)} data-testid="bildirim-muhatap">{muhataplar.map((m) => <option key={m.kisiId} value={m.kisiId}>{m.ad} ({m.rol === "MALIK" ? "malik" : "kiracı"})</option>)}</Select>
      </label>
      {hata && <HataKutusu testid="bildirim-hata">{hata}</HataKutusu>}
      {yukleniyor && !on && <Yukleniyor etiket="Önizleme hazırlanıyor" />}
      {on && (
        <div className={yukleniyor ? "grid gap-4 opacity-60" : "grid gap-4"} data-testid="bildirim-onizleme" data-bor={on.borcVar}>
          {yaziUyari.length > 0 && <ul className="grid gap-1 rounded-lg bg-warning-soft px-3 py-2.5 text-sm text-warning-text" data-testid="bildirim-uyarilar">{yaziUyari.map((u) => <li key={u} className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /><span>{u}</span></li>)}</ul>}

          <section aria-label="Yazılı bildirim önizlemesi" className="grid gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><FileText className="size-4" aria-hidden /> Yazılı bildirim <RolRozeti rol={on.muhatapRol} /></h3>
            <article className="rounded-md border border-border bg-white p-5 text-[13px] leading-relaxed text-black shadow-card" data-testid="yazi-onizleme">
              <p className="mb-3 rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-700" data-testid="yazi-ust-not">{on.yazi.ustNot}</p>
              <header className="mb-3 border-b border-zinc-300 pb-2"><p className="font-semibold">{on.yazi.siteAdi}</p><h4 className="text-base font-semibold">{on.yazi.baslik}</h4><p className="text-xs text-zinc-600">{on.yazi.tarihMetni} · {on.yazi.daireKodu}</p></header>
              <p className="mb-2">Sayın {on.yazi.muhatapAd},</p>
              <p className="mb-3">{on.yazi.paragraflar[1]}</p>
              {on.yazi.satirlar.length === 0 ? <p className="mb-3 italic text-zinc-600">Vadesi gelmiş borç kalemi yok.</p> : (
                <div className="mb-3 overflow-x-auto"><table className="w-full border-collapse text-xs" data-testid="yazi-tablo">
                  <thead><tr className="border-b-2 border-zinc-400 text-left"><th scope="col" className="py-1 pr-2">Dönem</th><th scope="col" className="py-1 pr-2">Kalem</th><th scope="col" className="py-1 pr-2">Vade</th><th scope="col" className="py-1 text-right">Kalan</th></tr></thead>
                  <tbody>{on.yazi.satirlar.map((s, i) => <tr key={i} className="border-b border-zinc-200"><td className="py-1 pr-2 whitespace-nowrap">{s.donemMetni}</td><td className="py-1 pr-2">{s.kalemMetni}</td><td className="py-1 pr-2 whitespace-nowrap tabular-nums">{s.vadeMetni}</td><td className="py-1 text-right tabular-nums">{paraBicim(s.kalanKurus)}</td></tr>)}</tbody>
                  <tfoot><tr className="border-t-2 border-zinc-400 font-semibold"><td className="py-1.5" colSpan={3}>Toplam</td><td className="py-1.5 text-right tabular-nums" data-testid="yazi-toplam" data-kurus={on.yazi.toplamKurus}>{paraBicim(on.yazi.toplamKurus)}</td></tr></tfoot>
                </table></div>
              )}
              <p className="mb-1"><strong>Son ödeme tarihi:</strong> <span className="tabular-nums" data-testid="yazi-son-odeme">{on.yazi.sonOdemeMetni}</span></p>
              <p className="mb-1"><strong>Ödeme hesabı:</strong> {on.yazi.ibanSahibi} — IBAN: <span className="tabular-nums" data-testid="yazi-iban">{on.yazi.iban}</span></p>
              {ibanYok && <p className="mt-1 text-xs text-amber-800" data-testid="yazi-iban-uyari">Ayarlardan site IBAN&apos;ı girilmemiş; yazdırınca elle doldurun.</p>}
            </article>
          </section>

          <section aria-label="Portal bildirimi" className="grid gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Smartphone className="size-4" aria-hidden /> Portal bildirimi</h3>
            <div className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm" data-testid="portal-onizleme"><p className="font-medium">{on.portal.baslik}</p><p className="mt-1 text-muted-foreground">{on.portal.metin}</p></div>
            <p className="text-xs text-muted-foreground">Yalnız bu bölümün sakini, portala girince görür.</p>
          </section>

          <section aria-label="SMS önizlemesi" className="grid gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><MessageSquare className="size-4" aria-hidden /> SMS <Badge tone="accent">Simülasyon</Badge></h3>
            <div className="rounded-lg border border-border bg-card px-3 py-2.5 text-sm" data-testid="sms-onizleme">
              <p className="font-medium" data-testid="sms-metin">{on.sms.metin}</p>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">{on.sms.karakter} karakter · {on.sms.parca} parça · alıcı {on.sms.hedef}</p>
              {on.sms.gonderilebilir
                ? <p className="mt-1 text-xs text-success-text" data-testid="sms-durum">SMS hazırlanabilir (tutar ve isim içermez).</p>
                : <p className="mt-1 text-xs text-warning-text" data-testid="sms-durum">SMS atlanacak: {on.sms.atlanmaNedeni}</p>}
            </div>
          </section>

          {!sonuc && (
            <fieldset className="grid gap-1" data-testid="bildirim-kanallar">
              <legend className="mb-1 text-sm font-semibold">Hangi kanallar oluşturulsun?</legend>
              {(["YAZI", "PORTAL", "SMS"] as Kanal[]).map((k) => {
                const kapali = k === "SMS" && !on.sms.gonderilebilir;
                return (
                  <label key={k} className={`flex min-h-11 items-center gap-3 rounded-lg border border-border px-3 text-sm ${kapali ? "opacity-60" : ""}`}>
                    <input type="checkbox" className="size-5" checked={kanallar[k] && !kapali} disabled={kapali} onChange={(e) => setKanallar((o) => ({ ...o, [k]: e.target.checked }))} data-testid={`kanal-${k}`} />
                    <span>{KANAL_AD[k]}{k === "SMS" ? " (simülasyon)" : ""}</span>
                  </label>
                );
              })}
            </fieldset>
          )}
          {olusturHata && <HataKutusu testid="bildirim-olustur-hata">{olusturHata}</HataKutusu>}
          {sonuc && (
            <section aria-label="Sonuç" className="grid gap-2 rounded-lg border border-success-text/30 bg-success-soft px-3 py-3" data-testid="bildirim-sonuc">
              <p className="text-sm font-semibold text-success-text">Bildirim kayıtları oluşturuldu</p>
              <ul className="grid gap-1 text-sm">{sonuc.kayitlar.map((k) => <li key={k.kanal} data-testid={`sonuc-${k.kanal}`} data-durum={k.durum}><strong>{KANAL_AD[k.kanal]}:</strong> {DURUM_AD[k.durum] ?? k.durum}{k.neden ? ` — ${k.neden}` : ""}</li>)}</ul>
              <p className="text-xs text-muted-foreground">Kalan SMS kredisi: {sonuc.krediKalan}. Dışarıya hiçbir şey gönderilmedi.</p>
            </section>
          )}
        </div>
      )}
      <PanelAltCubuk>
        {sonuc?.yazi ? (<>
          <a href={yaziAdresi("pdf")} target="_blank" rel="noopener noreferrer" data-testid="yazi-pdf" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted max-sm:w-full"><FileText className="size-4" aria-hidden /> PDF</a>
          <a href={yaziAdresi("yazdir")} target="_blank" rel="noopener noreferrer" data-testid="yazi-yazdir" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 max-sm:w-full"><Printer className="size-4" aria-hidden /> Yazdır</a>
        </>) : (
          <Button type="button" onClick={olustur} disabled={!on || !on.borcVar || secili.length === 0 || bekliyor || !!sonuc} data-testid="bildirim-olustur" className="max-sm:w-full">{bekliyor ? "Oluşturuluyor…" : sonuc ? "Oluşturuldu" : "Oluştur"}</Button>
        )}
      </PanelAltCubuk>
    </div>
  );
}
