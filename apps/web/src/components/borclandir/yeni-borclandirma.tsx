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
import { paraBicim, tutarMetni, tutarMetniniCevir } from "@/lib/format";
import { borclandirmaOnizle, borclandirmaUygula, gecenAyinAynisiAl } from "@/lib/veri/borclandirma-actions";
import type { BorclandirmaGirdi, BorcHedef, BorcTuru, BorcYontemi, Onizleme, SorumluSecim, UygulaSonuc } from "@/lib/veri/borclandirma";
import { Alan, HedefSecici, SORUMLU_ADI, TUR_ACIKLAMA, TUR_ADI, YONTEM_ACIKLAMA, YONTEM_ADI, tutarEtiketi, type DaireKisa } from "./ortak";
import { OnizlemeTablosu, OnizlemeOzeti } from "./onizleme-tablosu";
import { BuyukPencere } from "./buyuk-pencere";
import { YUVARLAMA_ADI, type YuvarlamaAdim, type YuvarlamaSecim, type YuvarlamaYontem } from "./onizleme-tipleri";
import { GeriAlPenceresi, type GeriAlHedef } from "./geri-al-penceresi";

const m2Bicim = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
interface Form {
  tur: BorcTuru; donem: string; vade: string; yontem: BorcYontemi; tutar: string; hedef: BorcHedef; blokIds: string[]; dairelerIds: string[];
  sorumlu: SorumluSecim; aciklama: string; kararNo: string; uygulamaTarihi: string; avansAy: string; yuvarlama: YuvarlamaSecim;
}
const ILK: Form = { tur: "AIDAT", donem: "2026-12", vade: "2026-12-15", yontem: "SABIT", tutar: "", hedef: "TUMU", blokIds: [], dairelerIds: [], sorumlu: "MALIK", aciklama: "", kararNo: "", uygulamaTarihi: "", avansAy: "2", yuvarlama: { adim: "YOK", yontem: "YAKIN" } };
const TURLER: BorcTuru[] = ["AIDAT", "ISLETME_AVANSI", "YAKIT", "DEMIRBAS", "EK_BUTCE", "DIGER"];
const ADIMLAR: YuvarlamaAdim[] = ["YOK", "KURUS_YOK", "BES", "ON"];
const YONTEMLER: BorcYontemi[] = ["SABIT", "ARSA_PAYI", "M2", "M2_BIRIM", "KISI_BASI", "ESIT", "AIDAT_GRUBU"];

/** KR-2: kurulumdan gelen pasif aidat planı (kurulumPlaniGetir) — formu ön doldurur; uygulama yine önizle + onay ile. */
export interface KurulumOnDolum { girdi: BorclandirmaGirdi; aylikToplamKurus: number; daireSayisi: number; vadeGecmiste: boolean }

export function YeniBorclandirma({ daireler, gecenAyVar = false, kurulumPlani = null }: { daireler: DaireKisa[]; gecenAyVar?: boolean; kurulumPlani?: KurulumOnDolum | null }) {
  const router = useRouter();
  const [f, setF] = React.useState<Form>(() => {
    const g = kurulumPlani?.girdi;
    if (!g || g.yontem === "HAZIR_TUTAR") return ILK;
    return {
      ...ILK, tur: g.tur, donem: g.donem, vade: g.vade, yontem: g.yontem, tutar: g.yontem === "AIDAT_GRUBU" ? "" : tutarMetni(g.tutarKurus),
      hedef: g.hedef, blokIds: g.blokIds ?? [], dairelerIds: g.dairelerIds ?? [], sorumlu: g.sorumlu, aciklama: g.aciklama ?? "",
    };
  });
  const [on, setOn] = React.useState<Onizleme | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [sonuc, setSonuc] = React.useState<{ s: UygulaSonuc; ad: string; daire: number } | null>(null);
  const [onay, setOnay] = React.useState(false);
  const [uygulaHata, setUygulaHata] = React.useState<string | null>(null);
  const [pencere, setPencere] = React.useState(false);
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
  const [gecenUyari, setGecenUyari] = React.useState<string[]>([]);
  // BR-3: son uygulanmış aidatın bir ay ileri alınmış girdisiyle formu doldurur; önizleme/onay akışı değişmez.
  function gecenAyiDoldur() {
    setGecenUyari([]);
    basla(async () => {
      const s = await gecenAyinAynisiAl();
      if (!s.ok) { setHata(s.hata); return; }
      if (!s.sonuc) { setHata("Daha önce uygulanmış bir aidat borçlandırması yok."); return; }
      const g = s.sonuc.girdi;
      if (g.yontem === "HAZIR_TUTAR") { setHata("Geçen ay hazır tutar listesiyle borçlandırılmış; bu yöntem formda doldurulamaz."); return; }
      setSonuc(null); setOn(null); setHata(null);
      setF({
        ...ILK, tur: g.tur, donem: g.donem, vade: g.vade, yontem: g.yontem, tutar: g.yontem === "AIDAT_GRUBU" ? "" : tutarMetni(g.tutarKurus),
        hedef: g.hedef, blokIds: g.blokIds ?? [], dairelerIds: g.dairelerIds ?? [], sorumlu: g.sorumlu, aciklama: g.aciklama, kararNo: g.kararNo ?? "",
        yuvarlama: g.yuvarlama ?? ILK.yuvarlama,
      });
      setGecenUyari(s.sonuc.uyarilar);
    });
  }
  const tutarKutusu = tutarEtiketi(f.yontem, f.tur);
  const m2Goster = f.yontem === "M2" || f.yontem === "M2_BIRIM";
  const secili = daireler.filter((d) => f.hedef === "TUMU" || (f.hedef === "BLOK" && f.blokIds.includes(d.blok)) || (f.hedef === "DAIRELER" && f.dairelerIds.includes(d.id)));
  const m2Toplam = daireler.some((d) => d.m2 !== undefined) ? secili.reduce((t, d) => t + (d.m2 ?? 0), 0) : null;
  const m2Say = secili.length;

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
      yuvarlama: f.yuvarlama,
    } as BorclandirmaGirdi;
  }
  function onizle() {
    setSonuc(null); setGeriMesaj(null); setUygulaHata(null);
    const g = girdiYap();
    if (!g) return;
    basla(async () => {
      const s = await borclandirmaOnizle(g);
      if (!s.ok) { setHata(s.hata); setOn(null); return; }
      setHata(null); setOn(s.onizleme); setPencere(true);
    });
  }
  function uygula() {
    if (!on) return;
    basla(async () => {
      const s = await borclandirmaUygula(on);
      setOnay(false);
      if (!s.ok) { setUygulaHata(s.hata); return; }
      setUygulaHata(null);
      setSonuc({ s: s.sonuc, ad: on.girdi.aciklama, daire: on.daireSayisi });
      setOn(null);
      sonraYenile(router);
    });
  }

  const bitti = sonuc?.s;
  const sonucKarti = bitti && (
      <div role="status" data-testid="uygula-sonuc" className="rounded-[var(--radius-card)] border border-success/40 bg-success-soft p-5">
        <p className="flex items-center gap-2 font-semibold text-success-text"><CheckCircle2 className="size-5" aria-hidden />
          {bitti.durum === "ZAMANLANDI" ? "Zamanlandı" : "Borçlandırıldı"}: {sonuc.daire} daire, toplam {paraBicim(bitti.toplamKurus)}
        </p>
        <p className="mt-1 text-sm">{bitti.durum === "ZAMANLANDI" ? "Belirlediğiniz tarihte uygulanacak. Bekleyen taslaklar sekmesinden görebilirsiniz." : `Muhasebe fiş no ${bitti.fisNo ?? "-"}. Hatalıysa aşağıdan geri alabilirsiniz; hiçbir şey silinmez.`}</p>
        {bitti.uyarilar.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{bitti.uyarilar.map((u) => <li key={u}>{u}</li>)}</ul>}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" data-testid="sonuc-geri-al" onClick={() => setGeriAl({ id: bitti.islemId, ad: sonuc.ad, toplamKurus: bitti.toplamKurus, daireSayisi: sonuc.daire })}><Undo2 className="size-4" aria-hidden /> Geri al</Button>
          {bitti.durum !== "ZAMANLANDI" && <LinkButton href={`/iletisim?sablon=GENEL_DUYURU&metin=${encodeURIComponent(`Sn. {ad}, {daire} için ${sonuc.ad} borçlandırması yapılmıştır. Ayrıntı: {portal_linki} {site_ad}`)}`} variant="outline" data-testid="borclandirmayi-duyur"><Megaphone aria-hidden /> Bu borçlandırmayı duyur</LinkButton>}
          <Button variant="ghost" onClick={() => { setSonuc(null); setPencere(false); setF(ILK); }}>Yeni borçlandırma</Button>
        </div>
      </div>
    );
  return (
    <div className="grid gap-6">
      {!pencere && sonucKarti}
      {kurulumPlani && !sonuc && (
        <p role="status" data-testid="kurulum-on-dolum" className="rounded-lg border border-primary/30 bg-primary-soft p-3 text-sm text-primary">
          Form, kurulumda girdiğiniz aidat bilgileriyle dolduruldu: {kurulumPlani.daireSayisi} daire, aylık toplam {paraBicim(kurulumPlani.aylikToplamKurus)}. Kontrol edip “Önizle”ye basın; onaylamadan hiçbir şey yazılmaz.
          {kurulumPlani.vadeGecmiste ? " Vade günü bu ay için geçmiş görünüyor; isterseniz vadeyi değiştirin." : ""}
        </p>
      )}
      {geriMesaj && <p role="status" data-testid="geri-al-sonuc" className="rounded-lg border border-border bg-muted p-3 text-sm">{geriMesaj}</p>}

      <Card>
        <CardHeader>
          <CardTitle>1. Ne borçlandırılacak?</CardTitle>
          <CardDescription>Önce türü seçin, sonra bilgileri doldurup “Önizle”ye basın. Önizlemede hiçbir şey kaydedilmez.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          {gecenAyVar && (
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={gecenAyiDoldur} disabled={bekliyor} data-testid="gecen-ayin-aynisi">Geçen ayın aynısı</Button>
              <span className="text-sm text-muted-foreground">Son uygulanan aidatı bir ay ileri alıp forma doldurur; siz kontrol edip önizlersiniz.</span>
            </div>
          )}
          {gecenUyari.length > 0 && <ul role="alert" data-testid="gecen-ay-uyari" className="list-disc rounded-lg border border-warning/40 bg-warning-soft p-3 pl-7 text-sm">{gecenUyari.map((u) => <li key={u}>{u}</li>)}</ul>}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3" data-testid="yuvarlama-alani">
            <div className="flex flex-wrap items-center gap-2">
              <span id="yuv-etiket" className="text-sm font-medium">Yuvarlama:</span>
              <div role="radiogroup" aria-labelledby="yuv-etiket" className="inline-flex overflow-hidden rounded-lg border border-border">
                {ADIMLAR.map((a) => (
                  <label key={a} className={cn("flex min-h-11 min-w-16 cursor-pointer items-center justify-center px-3 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2", f.yuvarlama.adim === a ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>
                    <input type="radio" name="yuvarlama-adim" value={a} checked={f.yuvarlama.adim === a} onChange={() => guncelle({ yuvarlama: { ...f.yuvarlama, adim: a } })} className="sr-only" />
                    {YUVARLAMA_ADI[a]}
                  </label>
                ))}
              </div>
            </div>
            {f.yuvarlama.adim !== "YOK" && (
              <div role="radiogroup" aria-label="Yuvarlama yönü" className="inline-flex overflow-hidden rounded-lg border border-border">
                {([["YAKIN", "En yakın"], ["YUKARI", "Yukarı"]] as [YuvarlamaYontem, string][]).map(([y, ad]) => (
                  <label key={y} className={cn("flex min-h-11 min-w-20 cursor-pointer items-center justify-center px-3 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2", f.yuvarlama.yontem === y ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>
                    <input type="radio" name="yuvarlama-yontem" value={y} checked={f.yuvarlama.yontem === y} onChange={() => guncelle({ yuvarlama: { ...f.yuvarlama, yontem: y } })} className="sr-only" />
                    {ad}
                  </label>
                ))}
              </div>
            )}
          </div>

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
            {m2Goster && m2Toplam !== null && (
              <p className="self-center rounded-lg bg-muted p-3 text-sm sm:col-span-2" data-testid="form-m2-toplam">Toplam m²: <strong className="tabular-nums">{m2Bicim(m2Toplam)}</strong> <span className="text-muted-foreground">({m2Say} bölüm)</span></p>
            )}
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

      <BuyukPencere acik={pencere} kapat={() => { setPencere(false); setOnay(false); }} testid="onizleme-pencere"
        baslik={sonuc ? "Sonuç" : "Kontrol edin"}
        ust={on && !sonuc ? <OnizlemeOzeti o={on} /> : undefined}
        alt={sonuc ? (
          <Button onClick={() => setPencere(false)} data-testid="pencere-kapat">Kapat</Button>
        ) : on ? (
          <>
            {!on.uygulanabilir && <span className="mr-auto text-sm text-muted-foreground">Engeller giderilmeden uygulanamaz.</span>}
            <Button variant="outline" onClick={() => setPencere(false)} disabled={bekliyor} data-testid="duzelt">Düzelt</Button>
            <Button onClick={() => setOnay(true)} disabled={!on.uygulanabilir || bekliyor} data-testid="uygula">{on.zamanlanacak ? "Kaydet" : "Borçlandır"}</Button>
          </>
        ) : <Button onClick={() => setPencere(false)}>Kapat</Button>}>
        {sonuc ? sonucKarti : on ? (
          <div className="grid gap-3">
            <p className="text-sm text-muted-foreground">“{on.girdi.aciklama}” için aşağıdaki borçlar yazılacak. Uygulamadan önce hiçbir kayıt yapılmadı.</p>
            {uygulaHata && <p role="alert" data-testid="uygula-hata" className="rounded-lg border border-danger/40 bg-danger-soft p-3 text-sm font-medium text-danger">{uygulaHata}</p>}
            <OnizlemeTablosu o={on} pencere />
          </div>
        ) : null}
      </BuyukPencere>

      <Pencere acik={onay} kapat={() => setOnay(false)} baslik={on?.zamanlanacak ? "Borçlandırmayı kaydet" : "Borçlandırmayı onayla"} testid="uygula-pencere">
        {on && (
          <>
            <p className="mt-3 text-base" data-testid="uygula-ozet">
              <strong>{on.daireSayisi} bölüme toplam {paraBicim(on.toplamKurus)} borç {on.zamanlanacak ? `yazılmak üzere kaydedilecek (${on.girdi.uygulamaTarihi?.split("-").reverse().join(".")})` : "yazılacak"}. Emin misiniz?</strong>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">Bu işlem sonradan “İşlem geçmişi”nden gerekçe yazarak geri alınabilir. Hiçbir kayıt silinmez.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOnay(false)} disabled={bekliyor} data-testid="uygula-vazgec">Vazgeç</Button>
              <Button onClick={uygula} disabled={bekliyor} data-testid="uygula-onayla">{bekliyor ? "Yazılıyor…" : "Onayla"}</Button>
            </div>
          </>
        )}
      </Pencere>
      <GeriAlPenceresi hedef={geriAl} kapat={() => setGeriAl(null)} bitti={(m) => { setGeriAl(null); setSonuc(null); setGeriMesaj(m); sonraYenile(router); }} />
    </div>
  );
}
