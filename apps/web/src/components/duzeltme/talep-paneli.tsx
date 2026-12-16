"use client";
// KY-F: /duzeltme-talepleri. Yönetici (duzeltme.karar): kuyruk + önce/sonra farkı + etki + fişler + Onayla/Reddet.
// Yalnız talep.olustur (KULLANICI): "Taleplerim" (yalnız kendi talepleri, durum + red gerekçesi). Hesap yok: tüm rakamlar sunucudan gelir.
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, ChevronLeft, ClipboardCheck, Lock, ShieldAlert, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { Tutar } from "@/components/tutar";
import { BosDurum } from "@/components/bos-durum";
import { duzeltmeOnayla, duzeltmeOnizle, duzeltmeReddet, duzeltmeTalepleri } from "@/lib/veri/duzeltme-actions";
import type { EtkiOlcumu, OnaySonucu, OnizlemeSonucu, TalepOzet, DuzeltmeDurumu, YazilanFis } from "@/lib/veri/duzeltme";
import { sonraYenile } from "@/lib/istemci-yenile";
import { paraBicim, tarihBicim } from "@/lib/format";
import { ALAN_ADI, DurumRozetiTalep, degerYaz, tarihSaat } from "./ortak";

type Filtre = DuzeltmeDurumu | "HEPSI";

export function TalepPaneli({ ilk, karar }: { ilk: TalepOzet[]; karar: boolean }) {
  const router = useRouter();
  const [liste, setListe] = React.useState<TalepOzet[]>(ilk);
  const [filtre, setFiltre] = React.useState<Filtre>(karar ? "BEKLIYOR" : "HEPSI");
  const [seciliId, setSeciliId] = React.useState<string | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);

  const yenile = React.useCallback(async () => {
    const r = await duzeltmeTalepleri();
    if (r.ok) setListe(r.talepler); else setHata(r.hata);
    sonraYenile(router); // menü rozeti
  }, [router]);

  const say = (d: Filtre) => (d === "HEPSI" ? liste.length : liste.filter((t) => t.durum === d).length);
  const gorunen = liste.filter((t) => filtre === "HEPSI" || t.durum === filtre);
  const secili = liste.find((t) => t.id === seciliId) ?? null;
  const sekmeler = [
    { value: "BEKLIYOR", label: `Bekleyen (${say("BEKLIYOR")})` },
    { value: "ONAYLANDI", label: `Onaylanan (${say("ONAYLANDI")})` },
    { value: "REDDEDILDI", label: `Reddedilen (${say("REDDEDILDI")})` },
    ...(karar ? [] : [{ value: "HEPSI", label: `Tümü (${say("HEPSI")})` }]),
  ];

  return (
    <div className="space-y-4" data-testid="talep-paneli" data-mod={karar ? "karar" : "taleplerim"}>
      {!karar && (
        <Card className="flex items-start gap-3 border-accent/30 bg-accent-soft p-4 text-sm" role="note">
          <ClipboardCheck className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
          <p>Burada yalnız <strong>sizin açtığınız</strong> düzeltme talepleri görünür. Talep onaylanana kadar kayıt değişmez. Yeni talep için ilgili tahsilat, gider, borç ya da kişi kaydındaki <strong>“Düzeltme talep et”</strong> düğmesini kullanın.</p>
        </Card>
      )}
      {hata && <p role="alert" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}

      <div className={secili ? "hidden lg:block" : ""}>
        <div className="max-w-full overflow-x-auto pb-1"><Tabs items={sekmeler} value={filtre} onChange={(v) => { setFiltre(v as Filtre); setSeciliId(null); }} label="Talep durumu" /></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className={secili ? "hidden lg:block" : ""}>
          {gorunen.length === 0 ? (
            <BosDurum ikon={ClipboardCheck}
              baslik={filtre === "BEKLIYOR" ? "Bekleyen talep yok" : "Bu durumda talep yok"}
              aciklama={karar ? "Personel bir kayıtta hata görünce “Düzeltme talep et” der; talepler burada toplanır. Şu an sizi bekleyen bir şey yok." : "Henüz düzeltme talebi açmadınız. Hatalı gördüğünüz kayıtta “Düzeltme talep et” diyebilirsiniz."} />
          ) : (
            <ul className="space-y-2" aria-label="Düzeltme talepleri" data-testid="talep-listesi">
              {gorunen.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setSeciliId(t.id)} aria-pressed={t.id === seciliId} data-testid="talep-satir" data-durum={t.durum} data-tur={t.kayitTuru}
                    className={`block min-h-11 w-full rounded-[var(--radius-card)] border bg-card p-4 text-left transition-colors hover:bg-muted ${t.id === seciliId ? "border-primary ring-1 ring-primary" : "border-border"}`}>
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">{t.kayitTuruAdi}</span>
                      <DurumRozetiTalep durum={t.durum} />
                    </span>
                    <span className="mt-1 block font-medium">{t.ozet}</span>
                    <span className="mt-1 block text-sm text-muted-foreground">{karar ? `${t.talepEden} · ` : ""}{tarihSaat(t.talepTarihi)}</span>
                    <span className="mt-1 line-clamp-2 block text-sm">{t.gerekce}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={secili ? "" : "hidden lg:block"}>
          {secili ? (
            <Detay key={secili.id} talep={secili} karar={karar} geri={() => setSeciliId(null)} yenile={yenile} />
          ) : (
            <div className="hidden rounded-[var(--radius-card)] border border-dashed border-border p-10 text-center text-sm text-muted-foreground lg:block">Ayrıntıyı görmek için soldan bir talep seçin.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Detay({ talep, karar, geri, yenile }: { talep: TalepOzet; karar: boolean; geri: () => void; yenile: () => Promise<void> }) {
  const bekleyen = talep.durum === "BEKLIYOR";
  const [onizleme, setOnizleme] = React.useState<OnizlemeSonucu | null>(null);
  const [yukHata, setYukHata] = React.useState<string | null>(null);
  const [sonuc, setSonuc] = React.useState<{ tur: "onay"; veri: OnaySonucu } | { tur: "red" } | null>(null);
  const [redAcik, setRedAcik] = React.useState(false);
  const [redGerekce, setRedGerekce] = React.useState("");
  const [hata, setHata] = React.useState<string | null>(null);
  const [mesgul, basla] = React.useTransition();

  React.useEffect(() => {
    if (!(karar && bekleyen)) return;
    let iptal = false;
    duzeltmeOnizle(talep.id).then((r) => { if (iptal) return; if (r.ok) setOnizleme(r.onizleme); else setYukHata(r.hata); });
    return () => { iptal = true; };
  }, [talep.id, karar, bekleyen]);

  const onayla = () => basla(async () => {
    setHata(null);
    const r = await duzeltmeOnayla(talep.id);
    if (!r.ok) return setHata(r.hata);
    setSonuc({ tur: "onay", veri: r.sonuc });
    await yenile();
  });
  const reddet = () => {
    if (redGerekce.trim().length < 3) { setHata("Red gerekçesini yazın (en az 3 karakter); talep eden neden reddedildiğini görecek."); return; }
    basla(async () => {
      setHata(null);
      const r = await duzeltmeReddet(talep.id, redGerekce.trim());
      if (!r.ok) return setHata(r.hata);
      setSonuc({ tur: "red" });
      await yenile();
    });
  };

  const karaVerildi = sonuc !== null || !bekleyen;
  return (
    <Card className="space-y-5 p-4 sm:p-5" data-testid="talep-detay" data-talep={talep.id}>
      <div>
        <button type="button" onClick={geri} className="mb-2 inline-flex h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground lg:hidden"><ChevronLeft className="size-4" aria-hidden /> Listeye dön</button>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{talep.kayitTuruAdi} düzeltmesi</h2>
          <DurumRozetiTalep durum={sonuc ? (sonuc.tur === "onay" ? "ONAYLANDI" : "REDDEDILDI") : talep.durum} />
        </div>
        <p className="mt-1 text-sm">{talep.ozet}</p>
        <p className="mt-1 text-sm text-muted-foreground">{talep.talepEden} · {tarihSaat(talep.talepTarihi)}</p>
      </div>

      <div className="rounded-lg bg-muted p-3 text-sm"><p className="text-xs font-medium text-muted-foreground">Gerekçe</p><p data-testid="talep-gerekce">{talep.gerekce}</p></div>

      <FarkTablosu satirlar={talep.degisiklik} />

      {karar && bekleyen && !sonuc && (
        <>
          {yukHata && <p role="alert" className="rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">{yukHata}</p>}
          {!onizleme && !yukHata && <div role="status" aria-label="Etki hesaplanıyor" className="space-y-2"><div className="h-5 w-1/2 animate-pulse rounded bg-muted" /><div className="h-24 animate-pulse rounded bg-muted" /></div>}
          {onizleme && <Etki o={onizleme} />}
        </>
      )}

      {sonuc?.tur === "onay" && <OnaySonuc s={sonuc.veri} />}
      {sonuc?.tur === "red" && <p role="status" data-testid="red-sonuc" className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm"><XCircle className="mt-0.5 size-4 shrink-0" aria-hidden />Talep reddedildi; kayıt değişmedi. Gerekçe talep edene gösterilecek.</p>}

      {!sonuc && !bekleyen && (
        <div className="rounded-lg border border-border p-3 text-sm" data-testid="karar-bilgisi">
          <p className="font-medium">{talep.durum === "ONAYLANDI" ? "Onaylandı" : "Reddedildi"}{talep.kararVeren ? ` · ${talep.kararVeren}` : ""}{talep.kararTarihi ? ` · ${tarihSaat(talep.kararTarihi)}` : ""}</p>
          {talep.durum === "REDDEDILDI" && talep.kararGerekcesi && <p className="mt-1" data-testid="red-gerekcesi"><span className="text-muted-foreground">Red gerekçesi:</span> {talep.kararGerekcesi}</p>}
          {talep.durum === "ONAYLANDI" && <p className="mt-1 text-muted-foreground">Eski kayıt silinmedi: ters kayıt ve yeni kayıt yazıldı; kaydın “Geçmiş” bölümünde görünür.</p>}
        </div>
      )}
      {!karar && bekleyen && <p className="text-sm text-muted-foreground" data-testid="bekleme-notu">Yönetici henüz karar vermedi. Kayıt şu an eski değerinde duruyor.</p>}

      {hata && <p role="alert" data-testid="karar-hata" className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />{hata}</p>}

      {karar && bekleyen && !karaVerildi && (
        <div className="space-y-3 border-t border-border pt-4">
          {redAcik && (
            <div className="space-y-1">
              <label htmlFor="red-gerekce" className="text-sm font-medium">Red gerekçesi (zorunlu)</label>
              <textarea id="red-gerekce" data-testid="red-gerekce" rows={2} value={redGerekce} onChange={(e) => setRedGerekce(e.target.value)} placeholder="Ör. makbuzda 1.250,00 yazıyor; kayıt doğru"
                className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm placeholder:text-muted-foreground" />
            </div>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            {!redAcik ? (
              <Button variant="outline" data-testid="reddet" onClick={() => { setRedAcik(true); setHata(null); }} disabled={mesgul}>Reddet</Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => { setRedAcik(false); setHata(null); }} disabled={mesgul}>Vazgeç</Button>
                <Button variant="outline" data-testid="red-gonder" onClick={reddet} disabled={mesgul}>Reddi gönder</Button>
              </>
            )}
            {!redAcik && <Button data-testid="onayla" onClick={onayla} disabled={mesgul || !onizleme?.uygulanabilir}>{mesgul ? "İşleniyor…" : "Onayla ve düzelt"}</Button>}
          </div>
        </div>
      )}
    </Card>
  );
}

function FarkTablosu({ satirlar }: { satirlar: TalepOzet["degisiklik"] }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">Ne değişecek?</h3>
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full text-sm" data-testid="fark-tablosu">
          <thead className="bg-muted text-left text-xs text-muted-foreground"><tr><th scope="col" className="px-3 py-2 font-medium">Alan</th><th scope="col" className="px-3 py-2 font-medium">Önce</th><th scope="col" className="px-3 py-2 font-medium">Sonra</th></tr></thead>
          <tbody>
            {satirlar.map((s) => (
              <tr key={s.alan} className="border-t border-border" data-alan={s.alan}>
                <th scope="row" className="px-3 py-2 text-left font-medium">{ALAN_ADI[s.alan] ?? s.alan}</th>
                <td className="px-3 py-2 tabular-nums text-muted-foreground line-through decoration-muted-foreground/50" data-testid="fark-once">{degerYaz(s.alan, s.once)}</td>
                <td className="bg-success-soft px-3 py-2 font-semibold tabular-nums text-success-text" data-testid="fark-sonra"><span className="inline-flex items-center gap-1"><ArrowRight className="size-3.5 shrink-0" aria-hidden />{degerYaz(s.alan, s.sonra)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function etkiSatirlari(once: EtkiOlcumu, sonra: EtkiOlcumu): { ad: string; once: number; sonra: number; tur: "borc" | "alacak" }[] {
  const l: { ad: string; once: number; sonra: number; tur: "borc" | "alacak" }[] = [];
  const d0 = once.daire, d1 = sonra.daire;
  if (d0 || d1) {
    const kod = (d1 ?? d0)!.kod;
    l.push({ ad: `${kod} dairesinin borcu`, once: d0?.alacakKurus ?? 0, sonra: d1?.alacakKurus ?? 0, tur: "borc" });
    if ((d0?.avansKurus ?? 0) !== 0 || (d1?.avansKurus ?? 0) !== 0) l.push({ ad: `${kod} dairesinin fazla ödemesi`, once: d0?.avansKurus ?? 0, sonra: d1?.avansKurus ?? 0, tur: "alacak" });
  }
  if (once.kasa || sonra.kasa) l.push({ ad: `Kasa: ${(sonra.kasa ?? once.kasa)!.ad}`, once: once.kasa?.bakiyeKurus ?? 0, sonra: sonra.kasa?.bakiyeKurus ?? 0, tur: "alacak" });
  if (once.tedarikci || sonra.tedarikci) l.push({ ad: `Ödenecek: ${(sonra.tedarikci ?? once.tedarikci)!.ad}`, once: once.tedarikci?.odenecekKurus ?? 0, sonra: sonra.tedarikci?.odenecekKurus ?? 0, tur: "borc" });
  return l;
}

function Etki({ o }: { o: OnizlemeSonucu }) {
  const satirlar = etkiSatirlari(o.etkiOnce, o.etkiSonra);
  return (
    <div className="space-y-4" data-testid="onizleme">
      {o.engeller.length > 0 && (
        <div role="alert" data-testid="onay-engeli" className="space-y-1 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">
          <p className="flex items-center gap-2 font-semibold"><ShieldAlert className="size-4" aria-hidden />Şu an onaylanamaz</p>
          <ul className="list-disc pl-5">{o.engeller.map((e) => <li key={e}>{e}</li>)}</ul>
          <p>Talebi reddedip talep edenden yeniden açmasını isteyebilirsiniz.</p>
        </div>
      )}
      {o.kilitliDonemUyarisi && (
        <p data-testid="kilitli-uyari" className="flex items-start gap-2 rounded-lg border border-accent/30 bg-accent-soft p-3 text-sm"><Lock className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />{o.kilitliDonemUyarisi}</p>
      )}
      {o.uyarilar.filter((u) => u !== o.kilitliDonemUyarisi).length > 0 && (
        <ul className="list-disc rounded-lg bg-warning-soft p-3 pl-7 text-sm text-warning-text" data-testid="onay-uyarilar">{o.uyarilar.filter((u) => u !== o.kilitliDonemUyarisi).map((u) => <li key={u}>{u}</li>)}</ul>
      )}
      {o.uygulanabilir && satirlar.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Neleri etkiler?</h3>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-sm" data-testid="etki-tablosu">
              <thead className="bg-muted text-xs text-muted-foreground"><tr><th scope="col" className="px-3 py-2 text-left font-medium">Bakiye</th><th scope="col" className="px-3 py-2 text-right font-medium">Önce</th><th scope="col" className="px-3 py-2 text-right font-medium">Sonra</th></tr></thead>
              <tbody>
                {satirlar.map((s) => (
                  <tr key={s.ad} className="border-t border-border">
                    <th scope="row" className="px-3 py-2 text-left font-medium">{s.ad}</th>
                    <td className="px-3 py-2 text-right"><Tutar kurus={s.once} tur={s.tur} className="font-normal" /></td>
                    <td className="px-3 py-2 text-right"><Tutar kurus={s.sonra} tur={s.tur} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {o.uygulanabilir && o.yazilacakFisler.length > 0 && <FisListesi baslik="Onaylarsanız şu kayıtlar yazılır" fisler={o.yazilacakFisler} />}
    </div>
  );
}

function FisListesi({ baslik, fisler }: { baslik: string; fisler: YazilanFis[] }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold">{baslik}</h3>
      <ul className="space-y-2" data-testid="fis-listesi">
        {fisler.map((f) => (
          <li key={f.id} className="rounded-lg border border-border p-3 text-sm" data-testid="fis-satir">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">Fiş {f.no} · {tarihBicim(f.tarih)}</span>{f.dengeli ? <Badge tone="success">Dengeli</Badge> : <Badge tone="warning">Dengesiz</Badge>}</div>
            <p className="mt-1 text-muted-foreground">{f.aciklama}</p>
            <p className="mt-1 tabular-nums text-xs text-muted-foreground">Borç {paraBicim(f.borcKurus)} · Alacak {paraBicim(f.alacakKurus)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OnaySonuc({ s }: { s: OnaySonucu }) {
  return (
    <div className="space-y-3" data-testid="onay-sonuc" role="status">
      <p className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-sm text-success-text"><CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />Düzeltme uygulandı. Eski kayıt silinmedi; ters kayıt ve yeni kayıt yazıldı, işlem denetim izine eklendi.</p>
      {s.uyarilar.length > 0 && <ul className="list-disc rounded-lg bg-warning-soft p-3 pl-7 text-sm text-warning-text">{s.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>}
      <FisListesi baslik="Yazılan kayıtlar" fisler={s.fisler} />
    </div>
  );
}
