"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Building2, ListChecks, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ayBicim, paraBicim, tarihBicim, tutarMetni, tutarMetniniCevir } from "@/lib/format";
import { talimatAdaylari, talimatOlustur } from "@/lib/veri/talimat-actions";
import type { TalimatAdayi, TalimatTuru } from "@/lib/veri/talimat";
import { kurusToplam } from "@sitezeka/hesap";

type Kasa = { id: string; ad: string; bakiyeKurus: number };
const TURLER: { tur: TalimatTuru; ad: string; ac: string; ikon: typeof Building2 }[] = [
  { tur: "TEDARIKCI", ad: "Tedarikçi ödemesi", ac: "Asansör, temizlik, elektrik gibi firma faturaları", ikon: Building2 },
  { tur: "PERSONEL", ad: "Personel maaşı", ac: "Güvenlik, kapıcı, temizlik personeli net maaşları", ikon: Users },
  { tur: "KARISIK", ad: "Karışık", ac: "Aynı listede hem fatura hem maaş", ikon: ListChecks },
];

export function YeniTalimat() {
  const router = useRouter();
  const [tur, setTur] = React.useState<TalimatTuru | null>(null);
  const [adaylar, setAdaylar] = React.useState<TalimatAdayi[]>([]);
  const [kasalar, setKasalar] = React.useState<Kasa[]>([]);
  const [yukleniyor, setYukleniyor] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  const [tedarikci, setTedarikci] = React.useState("");
  const [donem, setDonem] = React.useState("");
  const [secili, setSecili] = React.useState<Record<string, string>>({}); // giderId -> tutar metni
  const [kasaId, setKasaId] = React.useState("");
  const [aciklama, setAciklama] = React.useState("");
  const [kaydediyor, setKaydediyor] = React.useState(false);

  async function turSec(t: TalimatTuru) {
    setTur(t); setYukleniyor(true); setHata(null); setSecili({}); setTedarikci(""); setDonem("");
    const r = await talimatAdaylari(t);
    setYukleniyor(false);
    if (!r.ok) { setHata(r.hata); setAdaylar([]); return; }
    setAdaylar(r.adaylar); setKasalar(r.kasalar); setKasaId((k) => (r.kasalar.some((x) => x.id === k) ? k : r.kasalar[0]?.id ?? ""));
  }

  const tedarikciler = React.useMemo(() => [...new Map(adaylar.map((a) => [a.tedarikciId, a.tedarikci])).entries()], [adaylar]);
  const donemler = React.useMemo(() => [...new Set(adaylar.map((a) => a.donem))].sort().reverse(), [adaylar]);
  const gorunen = adaylar.filter((a) => (!tedarikci || a.tedarikciId === tedarikci) && (!donem || a.donem === donem));

  const kurus = (a: TalimatAdayi): number | null => (a.giderId in secili ? tutarMetniniCevir(secili[a.giderId]!) : null);
  const tutarHatasi = (a: TalimatAdayi): string | null => {
    if (!(a.giderId in secili)) return null;
    const k = kurus(a);
    if (k === null || k <= 0) return "Tutar sıfırdan büyük olmalı";
    if (k > a.kalanKurus) return `En çok ${paraBicim(a.kalanKurus)}`;
    return null;
  };
  const seciliAdaylar = adaylar.filter((a) => a.giderId in secili);
  const toplam = kurusToplam(seciliAdaylar.map((a) => kurus(a) ?? 0));
  const gecersiz = seciliAdaylar.some((a) => tutarHatasi(a));
  const kasa = kasalar.find((k) => k.id === kasaId);
  const yetersiz = kasa ? kasa.bakiyeKurus < toplam : false;
  const kaydedilebilir = !!tur && seciliAdaylar.length > 0 && !gecersiz && !!kasaId && !kaydediyor;

  function isaretle(a: TalimatAdayi, acik: boolean) {
    setSecili((s) => { const y = { ...s }; if (acik) y[a.giderId] = tutarMetni(a.kalanKurus); else delete y[a.giderId]; return y; });
  }
  function tumunuSec(acik: boolean) {
    setSecili((s) => { const y = { ...s }; for (const a of gorunen) { if (acik) y[a.giderId] ??= tutarMetni(a.kalanKurus); else delete y[a.giderId]; } return y; });
  }

  async function kaydet() {
    if (!tur || !kaydedilebilir) return;
    setKaydediyor(true); setHata(null);
    const r = await talimatOlustur({ tur, kasaHesapId: kasaId, aciklama: aciklama.trim() || undefined, satirlar: seciliAdaylar.map((a) => ({ giderId: a.giderId, tutarKurus: kurus(a)! })) });
    if (!r.ok) { setKaydediyor(false); setHata(r.hata); return; }
    router.push(`/talimat/${r.talimat.id}`);
  }

  return (
    <div className="grid gap-5" data-testid="yeni-talimat-ekrani">
      <section aria-labelledby="adim1">
        <h2 id="adim1" className="mb-2 text-base font-semibold">1. Ne ödeyeceksiniz?</h2>
        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-labelledby="adim1">
          {TURLER.map((t) => (
            <button key={t.tur} type="button" role="radio" aria-checked={tur === t.tur} onClick={() => turSec(t.tur)} data-testid={`tur-${t.tur}`}
              className={cn("flex min-h-24 flex-col items-start gap-1 rounded-[var(--radius-card)] border bg-card p-4 text-left shadow-card transition-colors", tur === t.tur ? "border-primary ring-2 ring-primary/30" : "border-border hover:bg-muted/50")}>
              <span className="flex items-center gap-2 font-medium"><t.ikon className="size-5 text-primary" aria-hidden />{t.ad}</span>
              <span className="text-sm text-muted-foreground">{t.ac}</span>
            </button>
          ))}
        </div>
      </section>

      {hata && <p role="alert" data-testid="talimat-hata" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm text-warning-text">{hata}</p>}
      {yukleniyor && <div role="status" aria-label="Yükleniyor" className="grid gap-2">{[0, 1, 2].map((i) => <div key={i} className="h-11 animate-pulse rounded bg-muted" />)}</div>}

      {tur && !yukleniyor && !hata && (
        <>
          <section aria-labelledby="adim2">
            <h2 id="adim2" className="mb-2 text-base font-semibold">2. Ödenecekleri seçin</h2>
            {adaylar.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground" data-testid="aday-bos">Ödenmeyi bekleyen kalem yok. Önce Giderler sayfasından fatura girin ve onaylayın.</p>
            ) : (
              <Card><CardContent className="grid gap-3 p-4">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="grid gap-1"><label htmlFor="yt-ted" className="text-sm font-medium">Alıcı</label><Select id="yt-ted" value={tedarikci} onChange={(e) => setTedarikci(e.target.value)} className="w-56"><option value="">Tümü</option>{tedarikciler.map(([id, ad]) => <option key={id} value={id}>{ad}</option>)}</Select></div>
                  {donemler.length > 1 && <div className="grid gap-1"><label htmlFor="yt-donem" className="text-sm font-medium">Dönem</label><Select id="yt-donem" value={donem} onChange={(e) => setDonem(e.target.value)} className="w-44"><option value="">Tümü</option>{donemler.map((d) => <option key={d} value={d}>{ayBicim(d)}</option>)}</Select></div>}
                  <Button type="button" variant="ghost" size="sm" onClick={() => tumunuSec(true)}>Görünenleri seç</Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => tumunuSec(false)}>Seçimi kaldır</Button>
                </div>
                <Table>
                  <THead><TR className="hover:bg-transparent"><TH><span className="sr-only">Seç</span></TH><TH>Alıcı</TH><TH>Belge</TH><TH>Vade</TH><TH align="right">Kalan</TH><TH align="right">Bu talimatta ödenecek</TH></TR></THead>
                  <TBody>
                    {gorunen.map((a) => {
                      const acik = a.giderId in secili; const h = tutarHatasi(a);
                      return (
                        <TR key={a.giderId} data-testid="aday-satir" data-gider={a.giderId} className={acik ? "bg-primary-soft/40" : ""}>
                          <TD><input type="checkbox" className="size-5" checked={acik} onChange={(e) => isaretle(a, e.target.checked)} aria-label={`${a.tedarikci} ${a.belgeNo ?? ""} seç`} data-testid="aday-sec" /></TD>
                          <TD className="min-w-40"><span className="font-medium">{a.tedarikci}</span>{a.ibanMaske && <span className="block text-xs tabular-nums text-muted-foreground">{a.ibanMaske}</span>}
                            {a.acikTalimat && <Badge tone="warning" className="mt-1" data-testid="aday-uyari"><AlertTriangle className="size-3" aria-hidden />{a.acikTalimat}'te zaten var</Badge>}</TD>
                          <TD>{a.belgeNo ?? "—"}<span className="block text-xs text-muted-foreground">{ayBicim(a.donem)}</span></TD>
                          <TD className="whitespace-nowrap">{a.vade ? tarihBicim(a.vade) : "—"}</TD>
                          <TD align="right" className="whitespace-nowrap">{paraBicim(a.kalanKurus)}</TD>
                          <TD align="right">{acik ? (
                            <div className="grid justify-items-end gap-0.5"><Input value={secili[a.giderId]} onChange={(e) => setSecili((s) => ({ ...s, [a.giderId]: e.target.value }))} inputMode="decimal" aria-label={`${a.tedarikci} tutar`} aria-invalid={!!h} className="w-32 text-right tabular-nums" data-testid="aday-tutar" />{h && <span role="alert" className="text-xs text-danger">{h}</span>}</div>
                          ) : <span className="text-muted-foreground">—</span>}</TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </Table>
              </CardContent></Card>
            )}
          </section>

          {adaylar.length > 0 && (
            <section aria-labelledby="adim3" className="grid gap-3">
              <h2 id="adim3" className="text-base font-semibold">3. Hangi hesaptan ödeyeceksiniz?</h2>
              <div className="flex flex-wrap items-end gap-3">
                <div className="grid gap-1"><label htmlFor="yt-kasa" className="text-sm font-medium">Banka hesabı</label>
                  <Select id="yt-kasa" value={kasaId} onChange={(e) => setKasaId(e.target.value)} className="w-72" data-testid="kasa-sec">{kasalar.map((k) => <option key={k.id} value={k.id}>{k.ad} · {paraBicim(k.bakiyeKurus)}</option>)}</Select></div>
                <div className="grid min-w-56 flex-1 gap-1"><label htmlFor="yt-ac" className="text-sm font-medium">Not (isteğe bağlı)</label><Input id="yt-ac" value={aciklama} onChange={(e) => setAciklama(e.target.value)} maxLength={200} placeholder="Örn. Kasım ay sonu ödemeleri" /></div>
              </div>
              {yetersiz && <p className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text" data-testid="bakiye-uyari"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />Seçili hesabın bakiyesi ({paraBicim(kasa!.bakiyeKurus)}) toplamdan az. Kaydetmenizi engellemez; ödemeden önce hesabı kontrol edin.</p>}
              <div className="sticky bottom-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card">
                <p className="text-sm"><span className="text-muted-foreground">{seciliAdaylar.length} satır · Toplam </span><strong className="text-lg tabular-nums" data-testid="yeni-toplam" data-kurus={toplam}>{paraBicim(toplam)}</strong></p>
                <Button type="button" onClick={kaydet} disabled={!kaydedilebilir} data-testid="talimat-kaydet">{kaydediyor ? "Kaydediliyor…" : "Talimatı kaydet (taslak)"}</Button>
              </div>
              <p className="text-xs text-muted-foreground">Kaydetmek para hareketi oluşturmaz; yalnız taslak liste hazırlar.</p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
