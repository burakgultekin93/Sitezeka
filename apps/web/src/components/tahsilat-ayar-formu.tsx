"use client";
import * as React from "react";
import { DaireSecici } from "@/components/ortak/daire-secici";
import { AlertTriangle, ArrowDown, ArrowUp, ArrowRight, Check, Scale } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tutar } from "@/components/tutar";
import { KALEM_ADI, ayBicim, paraBicim } from "@/lib/format";
import { cn } from "@/lib/utils";
import { kaydet, onizle, type AyarDegerleri, type OnizlemeSonucu } from "@/app/(yonetici)/ayarlar/tahsilat/actions";

/** GEÇİCİ metinler (docs/hukuk/ayar-mahsup-metinleri.md): madde metinleri özet/yorumdur, tam metin DOĞRULANMADI. Hukuk bağlamı yenisini yazınca burası güncellenir. */
const DAYANAK = {
  ESKI_BORC_ONCE: "KMK m.20: ortak gider ve avans payları her ay ödenir; geciken ödemeye geciktiği günler için aylık %5 gecikme tazminatı uygulanır. Kanunda ödemenin hangi aidata işleneceği ayrıca düzenlenmemiştir; en eski borca işlemek yaygın uygulamadır (TBK m.100/101 genel mahsup kuralları).",
  KALEM_SIRASI: "Kanunda kalem sırası öngörülmez. Yönetim planı veya kurul kararı ödemelerin önce belirli bir gidere (ör. yakıt) işlenmesini düzenleyebilir; dayanağı varsa kullanın.",
  TAZMINAT_ONCE: "TBK m.100 (özet): ödenen tutar borcun tamamını karşılamıyorsa önce giderlere, sonra faize, en son anaparaya mahsup edilir. Gecikme tazminatının bu anlamda faiz sayılıp sayılmadığı avukat teyidine tabidir.",
  ANAPARA_ONCE: "Yönetim planında veya genel kurul kararında ödemelerin önce ana borca işleneceği yazıyorsa bu seçenek kullanılabilir. Kanun varsayılanından (önce tazminat) farklı sonuç doğurur; dayanağınız yoksa önermiyoruz.",
} as const;
const PLAN_UYARISI = "Yönetim planınızı da kontrol edin: burada kanun varsayılanı gösterilir, yönetim planında farklı hüküm veya kurul kararı olabilir. Planınıza uygun seçeneği işaretleyin.";

function Dayanak({ metin }: { metin: string }) {
  return (
    <span className="mt-2 block rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground" data-testid="dayanak">
      {metin}
    </span>
  );
}

function PlanUyarisi() {
  return (
    <div role="note" data-testid="plan-uyarisi" className="flex gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{PLAN_UYARISI}</p>
    </div>
  );
}

const ILK_KALEMLER = ["AIDAT", "YAKIT", "DEMIRBAS"];
const kalemAd = (k: string) => KALEM_ADI[k] ?? k;

function Secenek({
  ad, deger, secili, onSec, baslik, aciklama, children,
}: { ad: string; deger: string; secili: boolean; onSec: () => void; baslik: string; aciklama: string; children?: React.ReactNode }) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer gap-3 rounded-lg border p-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
        secili ? "border-primary bg-primary-soft" : "border-border hover:bg-muted",
      )}
    >
      <input type="radio" name={ad} value={deger} checked={secili} onChange={onSec} className="mt-1 size-4 accent-[var(--color-primary)]" />
      <span className="text-sm">
        <span className="block font-medium">{baslik}</span>
        <span className="block text-muted-foreground">{aciklama}</span>
        {children}
      </span>
    </label>
  );
}

function Grup({ baslik, aciklama, children }: { baslik: string; aciklama: string; children: React.ReactNode }) {
  return (
    <Card>
      <fieldset>
        <CardHeader>
          <legend className="text-base font-semibold tracking-tight">{baslik}</legend>
          <CardDescription>{aciklama}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2">{children}</CardContent>
      </fieldset>
    </Card>
  );
}

function Fark({ once, sonra }: { once: number; sonra: number }) {
  const f = sonra - once;
  if (f === 0) return <span className="text-sm text-muted-foreground">değişmedi</span>;
  return (
    <span className={cn("text-sm font-medium tabular-nums", f > 0 ? "text-warning-text" : "text-success-text")}>
      {f > 0 ? "+" : ""}{paraBicim(f)}
    </span>
  );
}

export function TahsilatAyarFormu({
  kayitli, daireler, varsayilanDaire,
}: { kayitli: AyarDegerleri; daireler: { id: string; sakin: string; malik?: string; kiraci?: string | null }[]; varsayilanDaire: string }) {
  const [ayar, setAyar] = React.useState<AyarDegerleri>(kayitli);
  const [kayitliAyar, setKayitliAyar] = React.useState<AyarDegerleri>(kayitli);
  const [daire, setDaire] = React.useState(varsayilanDaire);
  const [sonuc, setSonuc] = React.useState<OnizlemeSonucu | null>(null);
  const [hesaplaniyor, setHesaplaniyor] = React.useState(true);
  const [hata, setHata] = React.useState(false);
  const [onay, setOnay] = React.useState(false);
  const [kaydediliyor, setKaydediliyor] = React.useState(false);
  const [mesaj, setMesaj] = React.useState<string | null>(null);

  const degisti = JSON.stringify(ayar) !== JSON.stringify(kayitliAyar);

  React.useEffect(() => {
    let iptal = false;
    if (!daire) { setSonuc(null); setHesaplaniyor(false); setHata(false); return; }
    setHesaplaniyor(true);
    setHata(false);
    // Küçük gecikme: art arda tıklamada gereksiz hesap yapılmaz.
    const t = setTimeout(() => {
      onizle(daire, ayar)
        .then((r) => { if (!iptal) { setSonuc(r); setHesaplaniyor(false); } })
        .catch(() => { if (!iptal) { setHata(true); setHesaplaniyor(false); } });
    }, 150);
    return () => { iptal = true; clearTimeout(t); };
  }, [daire, ayar, kayitliAyar]);

  const sira = ayar.kalemSirasi.split(",");
  function tasi(i: number, yon: -1 | 1) {
    const y = [...sira];
    const j = i + yon;
    if (j < 0 || j >= ILK_KALEMLER.length) return;
    [y[i], y[j]] = [y[j]!, y[i]!];
    setAyar({ ...ayar, kalemSirasi: y.join(",") });
  }

  async function kaydetTikla() {
    setKaydediliyor(true);
    setMesaj(null);
    try {
      await kaydet(ayar, onay);
      setKayitliAyar(ayar);
      setOnay(false);
      setMesaj("Ayar kaydedildi. Tüm dairelerin bakiyesi yeni ayarla hesaplanıyor.");
    } catch {
      setMesaj("Kaydedilemedi. Lütfen tekrar deneyin.");
    } finally {
      setKaydediliyor(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="grid content-start gap-4">
        <Grup baslik="Ödeme hangi borçtan düşsün?" aciklama="Bir daire borcunun bir kısmını ödediğinde para önce hangi borca işlensin.">
          <Secenek ad="mahsup" deger="ESKI_BORC_ONCE" secili={ayar.mahsupSirasi === "ESKI_BORC_ONCE"} onSec={() => setAyar({ ...ayar, mahsupSirasi: "ESKI_BORC_ONCE" })}
            baslik="En eski borç önce (önerilen)" aciklama="Vadesi en önce gelen borç kapatılır; kalem fark etmez."><Dayanak metin={DAYANAK.ESKI_BORC_ONCE} /></Secenek>
          <Secenek ad="mahsup" deger="KALEM_SIRASI" secili={ayar.mahsupSirasi === "KALEM_SIRASI"} onSec={() => setAyar({ ...ayar, mahsupSirasi: "KALEM_SIRASI" })}
            baslik="Kalem sırasına göre" aciklama="Aşağıdaki kalem sırası izlenir (ör. önce yakıt, sonra aidat).">
            <Dayanak metin={DAYANAK.KALEM_SIRASI} />
            {ayar.mahsupSirasi === "KALEM_SIRASI" && (
              <span className="mt-3 block" onClick={(e) => e.preventDefault()}>
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Kalem sırası</span>
                <ol className="grid gap-1">
                  {sira.slice(0, ILK_KALEMLER.length).map((k, i) => (
                    <li key={k} className="flex items-center gap-2 rounded-md bg-card px-3 py-1 ring-1 ring-border">
                      <span className="w-5 text-muted-foreground tabular-nums">{i + 1}.</span>
                      <span className="flex-1 font-medium">{kalemAd(k)}</span>
                      <Button type="button" variant="ghost" size="sm" aria-label={`${kalemAd(k)} kalemini yukarı taşı`} disabled={i === 0} onClick={() => tasi(i, -1)}>
                        <ArrowUp />
                      </Button>
                      <Button type="button" variant="ghost" size="sm" aria-label={`${kalemAd(k)} kalemini aşağı taşı`} disabled={i === ILK_KALEMLER.length - 1} onClick={() => tasi(i, 1)}>
                        <ArrowDown />
                      </Button>
                    </li>
                  ))}
                </ol>
              </span>
            )}
          </Secenek>
          <PlanUyarisi />
        </Grup>

        <Grup baslik="Önce gecikme bedeli mi, önce ana borç mu?" aciklama="Ödeme bir borca ulaştığında önce hangi kısım kapansın. İsterseniz önce faizi (gecikme bedelini) işletin, isterseniz ana borçtan düşsün.">
          <Secenek ad="tazminat" deger="TAZMINAT_ONCE" secili={ayar.tazminatSirasi === "TAZMINAT_ONCE"} onSec={() => setAyar({ ...ayar, tazminatSirasi: "TAZMINAT_ONCE" })}
            baslik="Önce gecikme bedeli (önerilen)" aciklama="Biriken gecikme bedeli düşülür, kalan ana borca gider."><Dayanak metin={DAYANAK.TAZMINAT_ONCE} /></Secenek>
          <Secenek ad="tazminat" deger="ANAPARA_ONCE" secili={ayar.tazminatSirasi === "ANAPARA_ONCE"} onSec={() => setAyar({ ...ayar, tazminatSirasi: "ANAPARA_ONCE" })}
            baslik="Önce ana borç" aciklama="Ana borç kapanır, gecikme bedeli sonra düşülür."><Dayanak metin={DAYANAK.ANAPARA_ONCE} /></Secenek>
          <PlanUyarisi />
        </Grup>

        <Grup baslik="Gecikme bedeli nasıl hesaplansın?" aciklama="Aylık %5 oranı kullanılır. Fark, gecikilen süreyi nasıl saydığınızdadır.">
          <Secenek ad="yontem" deger="GUN_BAZLI" secili={ayar.gecikmeYontemi === "GUN_BAZLI"} onSec={() => setAyar({ ...ayar, gecikmeYontemi: "GUN_BAZLI" })}
            baslik="Gün bazlı (önerilen)" aciklama="Geciken her gün için hesaplanır (aylık %5 ÷ 30 × gün)." />
          <Secenek ad="yontem" deger="TAM_AY" secili={ayar.gecikmeYontemi === "TAM_AY"} onSec={() => setAyar({ ...ayar, gecikmeYontemi: "TAM_AY" })}
            baslik="Tam ay" aciklama="Yalnızca tamamlanan her ay için hesaplanır." />
          {ayar.gecikmeYontemi === "TAM_AY" && (
            <div role="alert" className="flex gap-2 rounded-lg border border-warning bg-warning-soft p-3 text-sm text-warning-text">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p><strong>Yalnızca yönetim planı veya kurul kararı dayanağı varsa kullanın.</strong> Kanundaki gün esasından farklı sonuç verir; çoğu durumda daha düşük tazminat çıkar.</p>
            </div>
          )}
          <div className="mt-1 flex gap-2 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
            <Scale className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p>Kat Mülkiyeti Kanunu m.20, gecikilen günler için aylık %5 öngörür; gün bazlı okuma bu ifadeye dayanır. Ödemelerin sırası için Borçlar Kanunu m.100 esas alınmıştır. Madde numaralarını kaynağından kontrol edin.</p>
            </div>
          </div>
        </Grup>
      </div>

      <div className="grid content-start gap-4 lg:sticky lg:top-4 lg:self-start">
        <Card aria-live="polite">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Canlı önizleme: önce / sonra</CardTitle>
              {hesaplaniyor && <span className="text-xs text-muted-foreground">Hesaplanıyor…</span>}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
              <label htmlFor="ornek-daire" className="text-muted-foreground">Örnek daire</label>
              <div className="w-full max-w-sm sm:w-80">
                <DaireSecici id="ornek-daire" data-testid="ornek-daire" ariaLabel="Örnek daire" value={daire} onChange={(k) => setDaire(k)}
                  daireler={daireler.map((d) => ({ kod: d.id, malik: d.malik || d.sakin, kiraci: d.kiraci }))} />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {!daire ? (
              <p className="text-sm text-muted-foreground" data-testid="ornek-daire-bos">Önizleme için yukarıdan bir daire seçin. Adı ya da kodu yazarak arayabilirsiniz.</p>
            ) : hata ? (
              <p role="alert" className="text-sm text-warning-text">Önizleme hesaplanamadı. Sayfayı yenileyip tekrar deneyin.</p>
            ) : !sonuc ? (
              <div className="grid gap-2" aria-busy="true">
                <div className="h-16 animate-pulse rounded-lg bg-muted" />
                <div className="h-24 animate-pulse rounded-lg bg-muted" />
              </div>
            ) : (
              <div className={cn("transition-opacity", hesaplaniyor && "opacity-60")}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-muted p-4" data-testid="onizleme-toplam">
                  <div>
                    <p className="text-xs text-muted-foreground">Şimdiki toplam borç</p>
                    <Tutar kurus={sonuc.once.toplamKurus} tur="borc" className="text-lg" />
                  </div>
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                  <div>
                    <p className="text-xs text-muted-foreground">Bu ayarla</p>
                    <span data-testid="onizleme-sonra"><Tutar kurus={sonuc.sonra.toplamKurus} tur="borc" className="text-lg" /></span>
                  </div>
                  <div className="ml-auto text-right">
                    <p className="text-xs text-muted-foreground">Fark</p>
                    <Fark once={sonuc.once.toplamKurus} sonra={sonuc.sonra.toplamKurus} />
                  </div>
                </div>

                <table className="mt-4 w-full text-[13px]">
                  <caption className="sr-only">Kalem bazında önce ve sonra</caption>
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th scope="col" className="py-2 text-left font-medium">Kalem</th>
                      <th scope="col" className="py-2 text-right font-medium">Önce</th>
                      <th scope="col" className="py-2 text-right font-medium">Sonra</th>
                      <th scope="col" className="py-2 text-right font-medium">Fark</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sonuc.kalemler.map((k) => (
                      <tr key={k.kalem} className="border-b border-border last:border-0">
                        <th scope="row" className="py-2 text-left font-medium">{kalemAd(k.kalem)}</th>
                        <td className="py-2 text-right"><Tutar kurus={k.once.toplamKurus} tur="borc" className="font-normal" /></td>
                        <td className="py-2 text-right"><Tutar kurus={k.sonra.toplamKurus} tur="borc" className="font-normal" /></td>
                        <td className="py-2 text-right"><Fark once={k.once.toplamKurus} sonra={k.sonra.toplamKurus} /></td>
                      </tr>
                    ))}
                    <tr className="text-muted-foreground">
                      <th scope="row" className="py-2 text-left font-normal">Gecikme bedeli (toplam)</th>
                      <td className="py-2 text-right"><Tutar kurus={sonuc.once.tazminatKurus} tur="notr" className="font-normal" /></td>
                      <td className="py-2 text-right"><Tutar kurus={sonuc.sonra.tazminatKurus} tur="notr" className="font-normal" /></td>
                      <td className="py-2 text-right"><Fark once={sonuc.once.tazminatKurus} sonra={sonuc.sonra.tazminatKurus} /></td>
                    </tr>
                  </tbody>
                </table>

                {sonuc.satirlar.length > 0 ? (
                  <div className="mt-4">
                    <p className="mb-1 text-sm font-medium">Değişen borçlar</p>
                    <ul className="divide-y divide-border text-sm">
                      {sonuc.satirlar.map((s) => (
                        <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span>{ayBicim(s.donem)} {kalemAd(s.kalem).toLocaleLowerCase("tr")}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {paraBicim(s.onceKurus)} <ArrowRight className="mx-1 inline size-3" aria-hidden /> <span className="font-medium text-foreground">{paraBicim(s.sonraKurus)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">Bu daire için seçili ayar bakiyeyi değiştirmiyor. Başka bir örnek daire deneyebilirsiniz.</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="p-5">
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" checked={onay} onChange={(e) => setOnay(e.target.checked)} disabled={!degisti} className="mt-1 size-4 accent-[var(--color-primary)]" />
            <span>
              <span className="block font-medium">Bu ayar tüm dairelerin bakiye dağılımını değiştirir.</span>
              <span className="block text-muted-foreground">Değişikliği anladığımı onaylıyorum. Kayıt, denetim izine yazılır.</span>
            </span>
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button type="button" onClick={kaydetTikla} disabled={!degisti || !onay || kaydediliyor}>
              <Check aria-hidden /> {kaydediliyor ? "Kaydediliyor…" : "Ayarı kaydet"}
            </Button>
            <Button type="button" variant="outline" onClick={() => { setAyar(kayitliAyar); setOnay(false); }} disabled={!degisti}>Vazgeç</Button>
            {!degisti && !mesaj && <span className="text-sm text-muted-foreground">Kayıtlı ayarla aynı.</span>}
          </div>
          {mesaj && <p role="status" className="mt-3 text-sm text-success-text">{mesaj}</p>}
        </Card>
      </div>
    </div>
  );
}
