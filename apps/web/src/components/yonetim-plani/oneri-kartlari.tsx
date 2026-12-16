"use client";
// Yönetim planı önerileri: risk renkli kartlar. Sistem kendiliğinden ayar değiştirmez; "Uygula" yalnız onay penceresinden sonra çalışır.
import * as React from "react";
import { ArrowRight, CheckCircle2, Info, Lock, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pencere } from "@/components/ui/pencere";
import { cn } from "@/lib/utils";
import { tarihBicim } from "@/lib/format";
import { oneriUygula, oneriYoksay } from "@/lib/veri/yonetim-plani-actions";
import type { OneriKart } from "@/lib/veri/yonetim-plani";
import { orandanYuzdeye } from "./alan-tanimlari";

const RISK = {
  YUKSEK: { ad: "Yüksek önem", serit: "border-l-danger", rozet: "bg-danger-soft text-foreground", ikon: "text-danger" },
  ORTA: { ad: "Orta önem", serit: "border-l-warning", rozet: "bg-warning-soft text-warning-text", ikon: "text-warning" },
  DUSUK: { ad: "Düşük önem", serit: "border-l-primary", rozet: "bg-primary-soft text-primary", ikon: "text-primary" },
} as const;

const AYAR_ADI: Record<string, string> = {
  gecikmeOraniAylik: "Aylık gecikme oranı", gecikmeYontemi: "Gecikme bedeli yöntemi", tazminatSirasi: "Ödemenin borca düşüm sırası", mahsupSirasi: "Eski borç sırası",
  dagitimAnahtari: "Gider paylaşım esası", olaganToplantiAyi: "Olağan toplantı ayı", cagriMinGun: "Çağrı süresi", kararModeli: "Karar nisabı",
};
const DEGER_ADI: Record<string, string> = {
  GUN_BAZLI: "Geciken gün kadar", TAM_AY: "Başlayan her ay tam ay", TAZMINAT_ONCE: "Önce gecikme bedeli", ANAPARA_ONCE: "Önce aidat (anapara)", ESKI_BORC_ONCE: "Önce en eski borç", KALEM_SIRASI: "Kalem sırasına göre",
};
export function ayarDegeriMetni(ayar: string, d: string | number | null): string {
  if (d === null || d === undefined) return "—";
  const s = String(d);
  if (ayar === "gecikmeOraniAylik" && /^\d+(\.\d+)?$/.test(s)) return `%${orandanYuzdeye(s)} (aylık)`;
  return DEGER_ADI[s] ?? s;
}

export function ozetSay(k: OneriKart[]) {
  const b = k.filter((x) => x.karar === "BEKLIYOR");
  return { yuksek: b.filter((x) => x.risk === "YUKSEK").length, orta: b.filter((x) => x.risk === "ORTA").length, dusuk: b.filter((x) => x.risk === "DUSUK").length, bekleyen: b.length, karar: k.length - b.length };
}

function Sayac({ n, ad, risk }: { n: number; ad: string; risk: keyof typeof RISK }) {
  return (
    <div className={cn("flex items-center gap-3 rounded-xl border border-l-4 border-border bg-card px-4 py-3", RISK[risk].serit)} data-testid={`ozet-${risk.toLowerCase()}`}>
      <span className="text-2xl font-semibold tabular-nums leading-none">{n}</span>
      <span className="text-sm text-muted-foreground">{ad}</span>
    </div>
  );
}

export function OneriKartlari({ oneriler, yazmaNedeni, salt = false, onGuncelle, onMesaj }: {
  oneriler: OneriKart[]; yazmaNedeni: string | null; salt?: boolean; onGuncelle?: (k: OneriKart) => void; onMesaj?: (m: string) => void;
}) {
  const s = ozetSay(oneriler);
  const [uygula, setUygula] = React.useState<OneriKart | null>(null);
  const [yoksay, setYoksay] = React.useState<OneriKart | null>(null);
  const pasif = salt || !!yazmaNedeni;
  return (
    <div className="space-y-4">
      {!salt && (
        <div className="grid gap-3 sm:grid-cols-3" aria-label="Öneri özeti" data-testid="oneri-ozet">
          <Sayac n={s.yuksek} ad="yüksek önemli" risk="YUKSEK" />
          <Sayac n={s.orta} ad="orta önemli" risk="ORTA" />
          <Sayac n={s.dusuk} ad="düşük önemli" risk="DUSUK" />
        </div>
      )}
      {!salt && yazmaNedeni && oneriler.length > 0 && (
        <p role="note" className="flex items-start gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm" data-testid="oneri-pasif-neden"><Lock className="mt-0.5 size-4 shrink-0" aria-hidden />Düğmeler şu an pasif: {yazmaNedeni}</p>
      )}
      {oneriler.length === 0 ? (
        <Card className="flex items-start gap-3 p-5" data-testid="oneri-bos">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
          <div>
            <p className="font-medium">Bu bilgilere göre ek bir öneri çıkmadı.</p>
            <p className="mt-1 text-sm text-muted-foreground">Yalnız girdiğiniz alanlar değerlendirilir. Boş bıraktıklarınız için öneri üretilmez; dilerseniz sürümü düzenleyip alan ekleyebilirsiniz.</p>
          </div>
        </Card>
      ) : (
        <ul className="space-y-3" data-testid="oneri-listesi">
          {oneriler.map((k) => <li key={k.id}><Kart k={k} pasif={pasif} salt={salt} yazmaNedeni={yazmaNedeni} onUygula={() => setUygula(k)} onYoksay={() => setYoksay(k)} /></li>)}
        </ul>
      )}
      <UygulaPenceresi kart={uygula} kapat={() => setUygula(null)} bitti={(k, m) => { setUygula(null); onGuncelle?.(k); onMesaj?.(m); }} />
      <YoksayPenceresi kart={yoksay} kapat={() => setYoksay(null)} bitti={(k) => { setYoksay(null); onGuncelle?.(k); onMesaj?.("Öneri yoksayıldı. Ayarlarınız değişmedi."); }} />
    </div>
  );
}

function Kart({ k, pasif, salt, yazmaNedeni, onUygula, onYoksay }: { k: OneriKart; pasif: boolean; salt: boolean; yazmaNedeni: string | null; onUygula: () => void; onYoksay: () => void }) {
  const r = RISK[k.risk];
  const karar = k.karar !== "BEKLIYOR";
  const nedenId = `neden-${k.id}`;
  return (
    <Card className={cn("border-l-4 p-4 sm:p-5", r.serit, karar && "bg-muted/40")} data-testid="oneri-karti" data-risk={k.risk} data-kural={k.kuralKodu} data-karar={k.karar}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold", r.rozet)}><ShieldAlert className={cn("size-3.5", r.ikon)} aria-hidden />{r.ad}</span>
        {k.etiket === "PLANDA_YOK" && <Badge tone="accent" data-testid="planda-yok-rozeti">Planda yok, ürün varsayılanı</Badge>}
        {k.yalnizBilgi && <Badge tone="neutral">Yalnız bilgi</Badge>}
        <span className="text-xs text-muted-foreground">{k.kuralKodu}</span>
        {karar && (
          <Badge tone={k.karar === "UYGULANDI" ? "success" : "neutral"} className="ml-auto" data-testid="karar-rozeti">
            {k.karar === "UYGULANDI" ? "Uygulandı" : "Yoksayıldı"}{k.kararTarihi ? ` · ${tarihBicim(k.kararTarihi.slice(0, 10))}` : ""}
          </Badge>
        )}
      </div>
      <p className="mt-3 text-[15px] leading-relaxed">{k.tavsiye}</p>

      {k.oneri && (
        <div className="mt-3 rounded-lg border border-border bg-primary-soft/50 px-3 py-2.5 text-sm" data-testid="onerilen-ayar">
          <p className="text-xs font-medium text-muted-foreground">Önerilen ayar · {AYAR_ADI[k.oneri.ayarAlani] ?? k.oneri.ayarAlani}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
            {k.oneri.mevcutDeger !== null && <><span className="text-muted-foreground line-through decoration-1">{ayarDegeriMetni(k.oneri.ayarAlani, k.oneri.mevcutDeger)}</span><ArrowRight className="size-4 text-muted-foreground" aria-hidden /></>}
            <span>{ayarDegeriMetni(k.oneri.ayarAlani, k.oneri.deger)}</span>
          </p>
          {!k.oneri.desteklenir && (
            <p className="mt-2 flex items-start gap-2 text-muted-foreground" data-testid="destek-notu"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />{k.oneri.destekNotu ?? "Bu ayar henüz otomatik uygulanamıyor; elle değiştirmeniz gerekir."} Sistem ayarınız değişmez.</p>
          )}
        </div>
      )}

      {k.atif && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span>Dayanak: {k.atif}</span>
          <Badge tone="warning" data-testid="dogrulanmadi">doğrulanmadı</Badge>
        </p>
      )}
      {karar && k.gerekce && <p className="mt-2 text-sm text-muted-foreground">Gerekçe: {k.gerekce}</p>}
      {karar && k.kararVeren && <p className="mt-1 text-xs text-muted-foreground">Karar veren: {k.kararVeren}</p>}
      <p className="mt-3 text-xs text-muted-foreground">{k.altNot}</p>

      {!karar && !salt && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {k.uygulanabilir && <Button onClick={onUygula} disabled={pasif} aria-describedby={yazmaNedeni ? nedenId : undefined} title={yazmaNedeni ?? undefined} data-testid="uygula">Uygula</Button>}
          <Button variant="outline" onClick={onYoksay} disabled={pasif} aria-describedby={yazmaNedeni ? nedenId : undefined} title={yazmaNedeni ?? undefined} data-testid="yoksay">Yoksay</Button>
          {yazmaNedeni && <span id={nedenId} className="sr-only">{yazmaNedeni}</span>}
        </div>
      )}
    </Card>
  );
}

function UygulaPenceresi({ kart, kapat, bitti }: { kart: OneriKart | null; kapat: () => void; bitti: (k: OneriKart, mesaj: string) => void }) {
  const [dayanak, setDayanak] = React.useState("");
  const [mesgul, setMesgul] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  React.useEffect(() => { setDayanak(""); setHata(null); setMesgul(false); }, [kart?.id]);
  const o = kart?.oneri;
  const dayanakEksik = !!o?.dayanakGerekli && dayanak.trim().length < 5;
  async function onayla() {
    if (!kart || !o) return;
    setMesgul(true); setHata(null);
    const r = await oneriUygula(kart.id, { beklenenMevcut: o.mevcutDeger ?? undefined, dayanak: o.dayanakGerekli ? dayanak.trim() : undefined });
    setMesgul(false);
    if (!r.ok) return setHata(r.hata);
    const s = r.sonuc;
    bitti(s.oneri, s.degisti ? `Ayar güncellendi: ${AYAR_ADI[o.ayarAlani] ?? o.ayarAlani} → ${ayarDegeriMetni(o.ayarAlani, s.yeni)}.${s.uyarilar.length ? " " + s.uyarilar.join(" ") : ""}` : (s.uyarilar[0] ?? "Ayar zaten bu değerdeydi."));
  }
  return (
    <Pencere acik={!!kart} kapat={kapat} baslik="Bu ayarı değiştirelim mi?" testid="uygula-pencere">
      {kart && o && (
        <div className="mt-3 space-y-4">
          <p className="text-sm text-muted-foreground">Siz onaylamadan hiçbir ayar değişmez. Onaylarsanız değişiklik kayda geçer (kim, ne zaman, eski ve yeni değer).</p>
          <div className="rounded-xl border border-border bg-muted/50 p-4">
            <p className="text-xs font-medium text-muted-foreground">{AYAR_ADI[o.ayarAlani] ?? o.ayarAlani}</p>
            <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
              <div><p className="text-xs text-muted-foreground">Şimdi</p><p className="font-semibold" data-testid="mevcut-deger">{ayarDegeriMetni(o.ayarAlani, o.mevcutDeger)}</p></div>
              <ArrowRight className="hidden size-5 text-muted-foreground sm:block" aria-hidden />
              <div><p className="text-xs text-muted-foreground">Yeni</p><p className="font-semibold text-primary" data-testid="yeni-deger">{ayarDegeriMetni(o.ayarAlani, o.deger)}</p></div>
            </div>
          </div>
          {o.dayanakGerekli && (
            <div>
              <label htmlFor="yp-dayanak" className="text-sm font-medium">Dayanak (zorunlu)</label>
              <p className="mt-0.5 text-xs text-muted-foreground">Bu yöntemi neye dayanarak seçtiğinizi kısaca yazın. Örn. plan maddesi ya da kurul karar tarihi. Kişi adı yazmayın.</p>
              <Input id="yp-dayanak" className="mt-2" value={dayanak} maxLength={200} onChange={(e) => setDayanak(e.target.value)} data-testid="dayanak" />
            </div>
          )}
          <p className="text-xs text-muted-foreground">Taslak öneridir; emin değilseniz avukatınıza danışın.</p>
          {hata && <p role="alert" className="rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text" data-testid="uygula-hata">{hata}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={kapat} disabled={mesgul}>Vazgeç</Button>
            <Button onClick={onayla} disabled={mesgul || dayanakEksik} data-testid="uygula-onayla">{mesgul ? "Uygulanıyor…" : "Onayla ve uygula"}</Button>
          </div>
        </div>
      )}
    </Pencere>
  );
}

function YoksayPenceresi({ kart, kapat, bitti }: { kart: OneriKart | null; kapat: () => void; bitti: (k: OneriKart) => void }) {
  const [gerekce, setGerekce] = React.useState("");
  const [mesgul, setMesgul] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  React.useEffect(() => { setGerekce(""); setHata(null); setMesgul(false); }, [kart?.id]);
  async function onayla() {
    if (!kart) return;
    setMesgul(true); setHata(null);
    const r = await oneriYoksay(kart.id, gerekce.trim() || undefined);
    setMesgul(false);
    if (!r.ok) return setHata(r.hata);
    bitti(r.oneri);
  }
  return (
    <Pencere acik={!!kart} kapat={kapat} baslik="Bu öneriyi yoksayalım mı?" testid="yoksay-pencere">
      {kart && (
        <div className="mt-3 space-y-4">
          <p className="text-sm text-muted-foreground">Ayarlarınız değişmez. Kart gri olur ve kararınız kayda geçer.</p>
          <div>
            <label htmlFor="yp-gerekce" className="text-sm font-medium">Gerekçe (isteğe bağlı)</label>
            <Input id="yp-gerekce" className="mt-2" value={gerekce} maxLength={200} onChange={(e) => setGerekce(e.target.value)} placeholder="Örn. Kurul farklı karar aldı" data-testid="gerekce" />
          </div>
          {hata && <p role="alert" className="rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-text">{hata}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={kapat} disabled={mesgul}>Vazgeç</Button>
            <Button onClick={onayla} disabled={mesgul} data-testid="yoksay-onayla">{mesgul ? "Kaydediliyor…" : "Yoksay"}</Button>
          </div>
        </div>
      )}
    </Pencere>
  );
}
