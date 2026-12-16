"use client";
import * as React from "react";
import { Input } from "@/components/ui/input";
import type { KurulumDurumu, KurulumSiteHatasi } from "@/lib/veri/kurulum-v2-tipler";

export function Alan({ etiket, hata, yardim, children, htmlFor }: { etiket: string; hata?: string; yardim?: string; children: React.ReactNode; htmlFor: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium">{etiket}</label>
      {children}
      {yardim && !hata && <p className="text-xs text-muted-foreground">{yardim}</p>}
      {hata && <p role="alert" className="text-sm font-medium text-danger">{hata}</p>}
    </div>
  );
}

export function AdimSite({ durum, hatalar, bugun, siteDegistir, blokSayisi, blokAdi, blokDaire }: {
  durum: KurulumDurumu; hatalar: KurulumSiteHatasi[]; bugun: string;
  siteDegistir: (p: Partial<KurulumDurumu["site"]>) => void;
  blokSayisi: (n: number) => void; blokAdi: (i: number, ad: string) => void; blokDaire: (i: number, n: number | undefined) => void;
}) {
  const h = (a: KurulumSiteHatasi["alan"]) => hatalar.find((x) => x.alan === a)?.mesaj;
  const [sayiMetni, setSayiMetni] = React.useState(String(durum.bloklar.length));
  const toplam = durum.bloklar.reduce((t, b) => t + (b.daireSayisi ?? 0), 0);
  return (
    <div className="space-y-6" data-testid="adim-1">
      <div className="space-y-4">
        <Alan etiket="Site adı" htmlFor="siteAdi" hata={h("ad")}>
          <Input id="siteAdi" value={durum.site.ad} onChange={(e) => siteDegistir({ ad: e.target.value })} placeholder="Örnek: Güneşli Evleri Sitesi" autoComplete="off" aria-invalid={!!h("ad")} />
        </Alan>
        <div className="grid gap-4 sm:grid-cols-2">
          <Alan etiket="İl" htmlFor="il" hata={h("il")}>
            <Input id="il" value={durum.site.il} onChange={(e) => siteDegistir({ il: e.target.value })} placeholder="Örnek: Ankara" aria-invalid={!!h("il")} />
          </Alan>
          <Alan etiket="İlçe" htmlFor="ilce" yardim="İsterseniz boş bırakın.">
            <Input id="ilce" value={durum.site.ilce ?? ""} onChange={(e) => siteDegistir({ ilce: e.target.value })} placeholder="Örnek: Çankaya" />
          </Alan>
        </div>
        <Alan etiket="Adres" htmlFor="adres" yardim="İsterseniz boş bırakın.">
          <Input id="adres" value={durum.site.adres ?? ""} onChange={(e) => siteDegistir({ adres: e.target.value })} autoComplete="off" />
        </Alan>
        <Alan etiket="Açılış (devir) tarihi" htmlFor="acilisTarihi" hata={h("acilisTarihi")} yardim="Eski yönetimden devraldığınız tarih. Açılış bakiyeleri bu tarihle yazılır.">
          <Input id="acilisTarihi" type="date" max={bugun} value={durum.site.acilisTarihi} onChange={(e) => siteDegistir({ acilisTarihi: e.target.value })} className="max-w-52" aria-invalid={!!h("acilisTarihi")} />
        </Alan>
      </div>

      <fieldset className="space-y-3 border-t border-border pt-5">
        <legend className="text-sm font-semibold">Bloklar ve daire sayıları</legend>
        <p className="text-sm text-muted-foreground">Tek bina ise 1 blok bırakın. Daire sayılarını yazınca bir sonraki adımda tablo satırları hazır gelir.</p>
        <Alan etiket="Kaç blok var?" htmlFor="blokSayisi" hata={h("bloklar")}>
          <Input id="blokSayisi" data-testid="blok-sayisi" type="number" inputMode="numeric" min={1} max={26} value={sayiMetni} className="max-w-32"
            onChange={(e) => { setSayiMetni(e.target.value); const n = Number(e.target.value); if (Number.isInteger(n) && n >= 1 && n <= 26) blokSayisi(n); }} aria-invalid={!!h("bloklar")} />
        </Alan>
        {(() => { const n = Number(sayiMetni); return sayiMetni !== "" && (!Number.isInteger(n) || n < 1 || n > 26) ? <p role="alert" className="text-sm font-medium text-danger">Blok sayısı 1 ile 26 arasında olmalı. Tek binaysa 1 yazın.</p> : null; })()}
        <div className="space-y-2">
          {durum.bloklar.map((b, i) => (
            <div key={i} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1fr_11rem]" data-testid={`blok-satir-${i}`}>
              <Alan etiket={`${i + 1}. blok adı`} htmlFor={`blokAd${i}`}>
                <Input id={`blokAd${i}`} data-testid={`blok-ad-${i}`} value={b.ad} onChange={(e) => blokAdi(i, e.target.value)} />
              </Alan>
              <Alan etiket="Daire sayısı" htmlFor={`blokDaire${i}`}>
                <Input id={`blokDaire${i}`} data-testid={`blok-daire-${i}`} type="number" inputMode="numeric" min={0} max={1000} value={b.daireSayisi ?? ""}
                  onChange={(e) => { const n = e.target.value === "" ? undefined : Number(e.target.value); blokDaire(i, n !== undefined && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : undefined); }} />
              </Alan>
            </div>
          ))}
        </div>
        <p className="text-sm font-medium" aria-live="polite" data-testid="blok-toplam">{toplam > 0 ? `Toplam ${toplam} daire: tabloda satırları hazır bulacaksınız.` : "Daire sayısını bilmiyorsanız boş bırakın; tabloya Excel'den yapıştırabilirsiniz."}</p>
      </fieldset>
    </div>
  );
}
