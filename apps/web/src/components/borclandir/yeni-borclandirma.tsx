"use client";
import { TarihAlani } from "@/components/ui/tarih-alani";
import * as React from "react";
import { useRouter } from "next/navigation";
import { sonraYenile } from "@/lib/istemci-yenile";
import { CheckCircle2, Eye, Megaphone, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Pencere } from "@/components/ui/pencere";
import { paraBicim, tutarMetniniCevir } from "@/lib/format";
import { borclandirmaOnizle, borclandirmaUygula } from "@/lib/veri/borclandirma-actions";
import type { BorclandirmaGirdi, BorcHedef, BorcTuru, BorcYontemi, Onizleme, SorumluSecim, UygulaSonuc } from "@/lib/veri/borclandirma";
import { Alan, HedefSecici, SORUMLU_ADI, TUR_ACIKLAMA, TUR_ADI, YONTEM_ACIKLAMA, YONTEM_ADI, tutarEtiketi, type DaireKisa } from "./ortak";
import { OnizlemeTablosu } from "./onizleme-tablosu";
import { GeriAlPenceresi, type GeriAlHedef } from "./geri-al-penceresi";

interface Form {
  tur: BorcTuru; donem: string; vade: string; yontem: BorcYontemi; tutar: string; hedef: BorcHedef; blokIds: string[]; dairelerIds: string[];
  sorumlu: SorumluSecim; aciklama: string; kararNo: string; uygulamaTarihi: string; avansAy: string;
}
const ILK: Form = { tur: "AIDAT", donem: "2026-12", vade: "2026-12-15", yontem: "SABIT", tutar: "", hedef: "TUMU", blokIds: [], dairelerIds: [], sorumlu: "MALIK", aciklama: "", kararNo: "", uygulamaTarihi: "", avansAy: "2" };
const TURLER: BorcTuru[] = ["AIDAT", "ISLETME_AVANSI", "YAKIT", "DEMIRBAS", "EK_BUTCE", "DIGER"];
const YONTEMLER: BorcYontemi[] = ["SABIT", "ARSA_PAYI", "M2", "M2_BIRIM", "KISI_BASI", "ESIT", "AIDAT_GRUBU"];

export function YeniBorclandirma({ daireler }: { daireler: DaireKisa[] }) {
  const router = useRouter();
  const [f, setF] = React.useState<Form>(ILK);
  const [on, setOn] = React.useState<Onizleme | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [sonuc, setSonuc] = React.useState<{ s: UygulaSonuc; ad: string; daire: number } | null>(null);
  const [onay, setOnay] = React.useState(false);
  const [geriAl, setGeriAl] = React.useState<GeriAlHedef | null>(null);
  const [geriMesaj, setGeriMesaj] = React.useState<string | null>(null);
  const [bekliyor, basla] = React.useTransition();

  const guncelle = (p: Partial<Form>) => {
    setF((x) => {
      const y = { ...x, ...p };
      if (p.tur && p.tur !== "AIDAT" && y.yontem === "AIDAT_GRUBU") y.yontem = "SABIT";
      if (p.tur === "ISLETME_AVANSI" && y.yontem !== "SABIT" && y.yontem !== "M2_BIRIM") y.yontem = "SABIT"; // avans: aidat yöntemi sabit ya da m² başına
      return y;
    });
    setOn(null); setHata(null);
  };
  const tutarKutusu = tutarEtiketi(f.yontem, f.tur);

  function girdiYap(): BorclandirmaGirdi | null {
    let tutarKurus = 0;
    if (f.yontem !== "AIDAT_GRUBU") {
      const t = tutarMetniniCevir(f.tutar);
      if (t === null || t <= 0) { setHata("Tutarı 1.500,00 gibi yazın."); return null; }
      tutarKurus = t;
    }
    let avansAySayisi: number | undefined;
    if (f.tur === "ISLETME_AVANSI") {
      avansAySayisi = Number(f.avansAy);
      if (!Number.isInteger(avansAySayisi) || avansAySayisi < 1 || avansAySayisi > 24) { setHata("Avans kaç aylık aidat tutarında? 1 ile 24 arasında tam sayı yazın."); return null; }
    }
    return {
      ...(avansAySayisi ? { avansAySayisi } : {}),
      tur: f.tur, donem: f.donem, vade: f.vade, yontem: f.yontem, tutarKurus, hedef: f.hedef,
      ...(f.hedef === "BLOK" ? { blokIds: f.blokIds } : {}), ...(f.hedef === "DAIRELER" ? { dairelerIds: f.dairelerIds } : {}),
      aciklama: f.aciklama, sorumlu: f.sorumlu, ...(f.uygulamaTarihi ? { uygulamaTarihi: f.uygulamaTarihi } : {}), ...(f.kararNo.trim() ? { kararNo: f.kararNo } : {}),
    };
  }
  function onizle() {
    setSonuc(null); setGeriMesaj(null);
    const g = girdiYap();
    if (!g) return;
    basla(async () => {
      const s = await borclandirmaOnizle(g);
      if (!s.ok) { setHata(s.hata); setOn(null); return; }
      setHata(null); setOn(s.onizleme);
    });
  }
  function uygula() {
    if (!on) return;
    basla(async () => {
      const s = await borclandirmaUygula(on);
      setOnay(false);
      if (!s.ok) { setHata(s.hata); return; }
      setSonuc({ s: s.sonuc, ad: on.girdi.aciklama, daire: on.daireSayisi });
      setOn(null);
      sonraYenile(router);
    });
  }

  const bitti = sonuc?.s;
  return (
    <div className="grid gap-6">
      {bitti && (
        <div role="status" data-testid="uygula-sonuc" className="rounded-[var(--radius-card)] border border-success/40 bg-success-soft p-5">
          <p className="flex items-center gap-2 font-semibold text-success-text"><CheckCircle2 className="size-5" aria-hidden />
            {bitti.durum === "ZAMANLANDI" ? "Zamanlandı" : "Borçlandırıldı"}: {sonuc.daire} daire, toplam {paraBicim(bitti.toplamKurus)}
          </p>
          <p className="mt-1 text-sm">{bitti.durum === "ZAMANLANDI" ? "Belirlediğiniz tarihte uygulanacak. Bekleyen taslaklar sekmesinden görebilirsiniz." : `Muhasebe fiş no ${bitti.fisNo ?? "-"}. Hatalıysa aşağıdan geri alabilirsiniz; hiçbir şey silinmez.`}</p>
          {bitti.uyarilar.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{bitti.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" data-testid="sonuc-geri-al" onClick={() => setGeriAl({ id: bitti.islemId, ad: sonuc.ad, toplamKurus: bitti.toplamKurus, daireSayisi: sonuc.daire })}><Undo2 className="size-4" aria-hidden /> Geri al</Button>
            {bitti.durum !== "ZAMANLANDI" && <LinkButton href={`/iletisim?sablon=GENEL_DUYURU&metin=${encodeURIComponent(`Sn. {ad}, {daire} için ${sonuc.ad} borçlandırması yapılmıştır. Ayrıntı: {portal_linki} {site_ad}`)}`} variant="outline" data-testid="borclandirmayi-duyur"><Megaphone aria-hidden /> Bu borçlandırmayı duyur</LinkButton>}
            <Button variant="ghost" onClick={() => { setSonuc(null); setF(ILK); }}>Yeni borçlandırma</Button>
          </div>
        </div>
      )}
      {geriMesaj && <p role="status" data-testid="geri-al-sonuc" className="rounded-lg border border-border bg-muted p-3 text-sm">{geriMesaj}</p>}

      <Card>
        <CardHeader>
          <CardTitle>1. Ne borçlandırılacak?</CardTitle>
          <CardDescription>Önce türü seçin, sonra bilgileri doldurup “Önizle”ye basın. Önizlemede hiçbir şey kaydedilmez.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div role="radiogroup" aria-label="Borç türü" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {TURLER.map((t) => (
              <label key={t} className={cn("flex min-h-16 cursor-pointer flex-col justify-center rounded-lg border px-3 py-2 has-[:focus-visible]:outline-2", f.tur === t ? "border-primary bg-primary-soft" : "border-border bg-card hover:bg-muted")}>
                <input type="radio" name="tur" value={t} checked={f.tur === t} onChange={() => guncelle({ tur: t })} className="sr-only" />
                <span className="text-sm font-semibold">{TUR_ADI[t]}</span>
                <span className="text-xs text-muted-foreground">{TUR_ACIKLAMA[t]}</span>
              </label>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Alan etiket="Dönem" htmlFor="b-donem" ipucu="Borcun ait olduğu ay."><Input id="b-donem" type="month" value={f.donem} onChange={(e) => guncelle({ donem: e.target.value })} /></Alan>
            <Alan etiket="Son ödeme tarihi (vade)" htmlFor="b-vade" ipucu="Bu tarihten sonra gecikme bedeli işlemeye başlar."><TarihAlani id="b-vade" value={f.vade} onChange={(e) => guncelle({ vade: e.target.value })} /></Alan>
            <Alan etiket="Nasıl dağıtılsın?" htmlFor="b-yontem" ipucu={YONTEM_ACIKLAMA[f.yontem]}>
              <Select id="b-yontem" value={f.yontem} onChange={(e) => guncelle({ yontem: e.target.value as BorcYontemi })}>
                {YONTEMLER.filter((y) => (y !== "AIDAT_GRUBU" || f.tur === "AIDAT") && (f.tur !== "ISLETME_AVANSI" || y === "SABIT" || y === "M2_BIRIM")).map((y) => <option key={y} value={y}>{YONTEM_ADI[y]}</option>)}
              </Select>
            </Alan>
            {tutarKutusu ? (
              <Alan etiket={tutarKutusu.etiket} htmlFor="b-tutar" ipucu={tutarKutusu.ipucu}>
                <Input id="b-tutar" inputMode="decimal" placeholder="Örn. 1.500,00" value={f.tutar} onChange={(e) => guncelle({ tutar: e.target.value })} />
              </Alan>
            ) : <div className="self-center rounded-lg bg-muted p-3 text-sm text-muted-foreground">Tutar girmenize gerek yok; her dairenin grubundaki tutar kullanılır.</div>}
          </div>

          {f.tur === "ISLETME_AVANSI" && (
            <Alan etiket="Kaç aylık aidat tutarında?" htmlFor="b-avans-ay" ipucu="Avans tek seferliktir ve aidattan ayrı izlenir. Gecikme bedeli işleyip işlemeyeceği site ayarındadır (varsayılan: işlemez).">
              <Input id="b-avans-ay" type="number" inputMode="numeric" min={1} max={24} value={f.avansAy} onChange={(e) => guncelle({ avansAy: e.target.value })} data-testid="b-avans-ay" />
            </Alan>
          )}

          <HedefSecici daireler={daireler} hedef={f.hedef} blokIds={f.blokIds} dairelerIds={f.dairelerIds} onChange={guncelle} />

          <Alan etiket="Borç kimin hesabına yazılsın?" htmlFor="b-sorumlu" ipucu="Kiracı hesabı yoksa o daire için uyarı gösterilir.">
            <Select id="b-sorumlu" value={f.sorumlu} onChange={(e) => guncelle({ sorumlu: e.target.value as SorumluSecim })}>
              {(Object.keys(SORUMLU_ADI) as SorumluSecim[]).map((s) => <option key={s} value={s}>{SORUMLU_ADI[s]}</option>)}
            </Select>
          </Alan>

          <details className="rounded-lg border border-border p-3">
            <summary className="flex min-h-9 cursor-pointer items-center text-sm font-medium">Ek bilgiler (isteğe bağlı)</summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Alan etiket="Açıklama" htmlFor="b-aciklama" ipucu="Boş bırakırsanız otomatik yazılır (ör. Aralık 2026 aidatı)."><Input id="b-aciklama" maxLength={200} value={f.aciklama} onChange={(e) => guncelle({ aciklama: e.target.value })} /></Alan>
              <Alan etiket="Genel kurul karar no" htmlFor="b-karar" ipucu={f.tur === "AIDAT" && !f.kararNo.trim() ? "Aidat tutarı genel kurul kararına dayanmalı; karar numarasını yazmanız önerilir." : undefined}><Input id="b-karar" maxLength={60} value={f.kararNo} onChange={(e) => guncelle({ kararNo: e.target.value })} /></Alan>
              <Alan etiket="İleri tarihte uygula" htmlFor="b-ileri" ipucu="Boş bırakırsanız hemen uygulanır. Gelecek bir tarih verirseniz Zamanlandı olarak bekler."><TarihAlani id="b-ileri" value={f.uygulamaTarihi} onChange={(e) => guncelle({ uygulamaTarihi: e.target.value })} /></Alan>
            </div>
          </details>

          {hata && <p role="alert" data-testid="borc-hata" className="rounded-lg border border-danger/40 bg-danger-soft p-3 text-sm font-medium text-danger">{hata}</p>}
          <div>
            <Button onClick={onizle} disabled={bekliyor} data-testid="onizle"><Eye className="size-4" aria-hidden /> {bekliyor && !on ? "Hesaplanıyor…" : "Önizle"}</Button>
          </div>
        </CardContent>
      </Card>

      {on && (
        <Card data-testid="onizleme-karti">
          <CardHeader>
            <CardTitle>2. Kontrol edin</CardTitle>
            <CardDescription>“{on.girdi.aciklama}” için aşağıdaki borçlar yazılacak. Uygulamadan önce hiçbir kayıt yapılmadı.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <OnizlemeTablosu o={on} />
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => setOnay(true)} disabled={!on.uygulanabilir || bekliyor} data-testid="uygula">{on.zamanlanacak ? "Zamanla" : "Uygula"}</Button>
              {!on.uygulanabilir && <span className="text-sm text-muted-foreground">Engeller giderilmeden uygulanamaz.</span>}
            </div>
          </CardContent>
        </Card>
      )}

      <Pencere acik={onay} kapat={() => setOnay(false)} baslik={on?.zamanlanacak ? "Borçlandırmayı zamanla" : "Borçlandırmayı onayla"} testid="uygula-pencere">
        {on && (
          <>
            <p className="mt-3 text-base" data-testid="uygula-ozet">
              <strong>{on.daireSayisi} daireye toplam {paraBicim(on.toplamKurus)} borç {on.zamanlanacak ? `yazılmak üzere zamanlanacak (${on.girdi.uygulamaTarihi?.split("-").reverse().join(".")})` : "yazılacak"}.</strong>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">Bu işlem sonradan “İşlem geçmişi”nden gerekçe yazarak geri alınabilir. Hiçbir kayıt silinmez.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOnay(false)} disabled={bekliyor}>Vazgeç</Button>
              <Button onClick={uygula} disabled={bekliyor} data-testid="uygula-onayla">{bekliyor ? "Yazılıyor…" : on.zamanlanacak ? "Evet, zamanla" : "Evet, borçlandır"}</Button>
            </div>
          </>
        )}
      </Pencere>
      <GeriAlPenceresi hedef={geriAl} kapat={() => setGeriAl(null)} bitti={(m) => { setGeriAl(null); setSonuc(null); setGeriMesaj(m); sonraYenile(router); }} />
    </div>
  );
}
