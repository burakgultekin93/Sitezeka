"use client";
// P6-B: Genel kurul ayarları kartı (Ayarlar altı). Basit dil; sayı/oran seçilince yönetim planı uyarısı gösterilir.
import * as React from "react";
import { AlertTriangle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useBirim } from "@/components/birim-baglam";
import { genelKurulAyariKaydetAction } from "@/app/(yonetici)/ayarlar/genel-kurul/actions";
import { BILGI_AMACLI_SERIT, KAT_MULKIYETI_DURUMLARI, KAT_MULKIYETI_ETIKET } from "@sitezeka/genel-kurul/src/gk5";
import type { GenelKurulSiteAyari } from "@sitezeka/genel-kurul/src/ayar";

const NISAP_UYARISI = "Yönetim planınızda yazılı olmalı. TASLAK — AVUKAT ONAYI BEKLİYOR; emredici kanun hükümleri saklıdır.";
const PERIYOT_UYARISI = "Kanun olağan toplantıyı yılda bir öngörür; 2 yılda bir seçimi yönetim planınıza dayanmalıdır. TASLAK — AVUKAT ONAYI BEKLİYOR; emredici kanun hükümleri saklıdır.";

function Secenek({ ad, deger, secili, onSec, baslik, aciklama, children }: { ad: string; deger: string; secili: boolean; onSec: () => void; baslik: string; aciklama?: string; children?: React.ReactNode }) {
  return (
    <label className={`flex min-h-12 cursor-pointer gap-3 rounded-lg border p-3 ${secili ? "border-primary bg-primary-soft" : "border-border bg-card hover:bg-muted"}`}>
      <input type="radio" name={ad} value={deger} checked={secili} onChange={onSec} className="mt-1 size-4 shrink-0" data-testid={`gk-${ad}-${deger}`} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{baslik}</span>
        {aciklama && <span className="block text-sm text-muted-foreground">{aciklama}</span>}
        {children}
      </span>
    </label>
  );
}

export function GenelKurulAyarKarti({ ilk, bolumSayisi }: { ilk: GenelKurulSiteAyari; bolumSayisi: number }) {
  const b = useBirim();
  const [a, setA] = React.useState(ilk);
  const [sayi, setSayi] = React.useState(ilk.nisapSabitSayi ? String(ilk.nisapSabitSayi) : "");
  const [yuzde, setYuzde] = React.useState(ilk.nisapOzelYuzde ? String(ilk.nisapOzelYuzde) : "");
  const [durum, setDurum] = React.useState<{ tur: "ok" | "hata"; metin: string } | null>(null);
  const [bekle, setBekle] = React.useTransition();

  const kaydet = () => setBekle(async () => {
    setDurum(null);
    const r = await genelKurulAyariKaydetAction({
      ...a,
      nisapSabitSayi: a.nisapModu === "SABIT_SAYI" && sayi.trim() !== "" ? Number(sayi) : null,
      nisapOzelYuzde: a.nisapModu === "OZEL_ORAN" && yuzde.trim() !== "" ? Number(yuzde) : null,
    });
    setDurum(r.ok ? { tur: "ok", metin: "Kaydedildi." } : { tur: "hata", metin: r.hata });
  });
  const uyari = (m: string) => (
    <span role="note" data-testid="gk-ayar-uyari" className="mt-2 flex gap-2 rounded-md border border-warning/40 bg-warning-soft p-2 text-xs text-warning-text">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />{m}
    </span>
  );

  return (
    <Card data-testid="genel-kurul-ayar-karti">
      <CardHeader>
        <CardTitle>Genel kurul ayarları</CardTitle>
        <CardDescription>Olağan toplantı ne sıklıkta yapılır ve toplantı kaç kişiyle açılır? Emin değilseniz önerilen seçeneği bırakın.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">Olağan toplantı sıklığı</legend>
          <Secenek ad="periyot" deger="YILLIK" secili={a.genelKurulPeriyot === "YILLIK"} onSec={() => setA({ ...a, genelKurulPeriyot: "YILLIK" })} baslik="Her yıl (önerilen)" />
          <Secenek ad="periyot" deger="IKI_YILLIK" secili={a.genelKurulPeriyot === "IKI_YILLIK"} onSec={() => setA({ ...a, genelKurulPeriyot: "IKI_YILLIK" })} baslik="2 yılda bir" aciklama="Yönetim planınız böyle diyorsa.">
            {a.genelKurulPeriyot === "IKI_YILLIK" && uyari(PERIYOT_UYARISI)}
          </Secenek>
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">Toplantının açılması için gereken katılım</legend>
          <Secenek ad="nisap" deger="KANUNI" secili={a.nisapModu === "KANUNI"} onSec={() => setA({ ...a, nisapModu: "KANUNI" })} baslik="Kanundaki gibi (önerilen)" aciklama={`${b.cogul} sayısının da arsa payının da yarısından fazlası katılmalı.`} />
          <Secenek ad="nisap" deger="SABIT_SAYI" secili={a.nisapModu === "SABIT_SAYI"} onSec={() => setA({ ...a, nisapModu: "SABIT_SAYI" })} baslik="Yönetim planımızdaki sayı" aciklama={`En az kaç ${b.kucukTekil} katılırsa toplantı açılır?`}>
            {a.nisapModu === "SABIT_SAYI" && (
              <span className="mt-2 block">
                <label className="flex items-center gap-2 text-sm">En az
                  <Input type="number" inputMode="numeric" min={1} max={bolumSayisi} value={sayi} onChange={(e) => setSayi(e.target.value)} className="h-10 w-24" aria-label={`En az kaç ${b.kucukTekil}`} data-testid="gk-nisap-sayi" />
                  {b.kucukTekil} (toplam {bolumSayisi})
                </label>
                {uyari(NISAP_UYARISI)}
              </span>
            )}
          </Secenek>
          <Secenek ad="nisap" deger="OZEL_ORAN" secili={a.nisapModu === "OZEL_ORAN"} onSec={() => setA({ ...a, nisapModu: "OZEL_ORAN" })} baslik="Özel oran" aciklama="Yönetim planınızda bir yüzde yazıyorsa.">
            {a.nisapModu === "OZEL_ORAN" && (
              <span className="mt-2 block">
                <label className="flex items-center gap-2 text-sm">En az %
                  <Input type="number" inputMode="numeric" min={1} max={100} value={yuzde} onChange={(e) => setYuzde(e.target.value)} className="h-10 w-24" aria-label="En az yüzde kaç" data-testid="gk-nisap-yuzde" />
                  (hem sayı hem arsa payı)
                </label>
                {uyari(NISAP_UYARISI)}
              </span>
            )}
          </Secenek>
        </fieldset>
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">Elektronik (e-posta) çağrı</legend>
          <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3">
            <input type="checkbox" checked={a.planElektronikCagri} onChange={(e) => setA({ ...a, planElektronikCagri: e.target.checked })} className="mt-1 size-4 shrink-0" data-testid="gk-plan-elektronik" />
            <span className="text-sm"><span className="block font-medium">Yönetim planında elektronik çağrı hükmü var</span><span className="block text-muted-foreground">İşaretli değilse çağrı yöntemi olarak e-posta seçilemez.</span></span>
          </label>
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">Yapının durumu</legend>
          <select value={a.katMulkiyetiDurumu} onChange={(e) => setA({ ...a, katMulkiyetiDurumu: e.target.value as GenelKurulSiteAyari["katMulkiyetiDurumu"] })} className="h-10 rounded-md border border-border bg-card px-2 text-sm" aria-label="Yapının kat mülkiyeti durumu" data-testid="gk-kat-mulkiyeti">
            {KAT_MULKIYETI_DURUMLARI.map((d) => <option key={d} value={d}>{KAT_MULKIYETI_ETIKET[d]}</option>)}
          </select>
          {a.katMulkiyetiDurumu !== "KAT_MULKIYETI" && uyari(BILGI_AMACLI_SERIT)}
        </fieldset>

        <p className="text-xs text-muted-foreground">Bu ayar yalnız toplantının açılması içindir; karar çoğunluğu değişmez. Yönetim planınızı <a className="underline" href="/ayarlar/yonetim-plani">buradan</a> yükleyip kontrol edebilirsiniz.</p>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={kaydet} disabled={bekle} data-testid="gk-ayar-kaydet">{bekle ? "Kaydediliyor…" : "Kaydet"}</Button>
          {durum && (
            <span role={durum.tur === "hata" ? "alert" : "status"} data-testid="gk-ayar-durum" className={`flex items-center gap-1 text-sm ${durum.tur === "hata" ? "text-danger" : "text-success"}`}>
              {durum.tur === "ok" && <Check className="size-4" aria-hidden />}{durum.metin}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
