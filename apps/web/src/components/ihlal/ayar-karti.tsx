"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { sonraYenile } from "@/lib/istemci-yenile";
import { paraBicim, tutarMetniniCevir } from "@/lib/format";
import { ihlalAyariKaydet } from "@/lib/veri/ihlal-actions";
import type { IhlalAyari } from "@/lib/veri/ihlal";
import { Haber, alanSinifi } from "./ortak";

/** Modül ayarı: ihlalModulu, uyariZorunlu, cezaUstSinirKurus, itirazGun. Modül kapalıyken açıklama + "Modülü aç". */
export function IhlalAyarKarti({ ayar }: { ayar: IhlalAyari }) {
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const [uyari, setUyari] = React.useState(ayar.uyariZorunlu);
  const [sinir, setSinir] = React.useState(ayar.cezaUstSinirKurus ? String(ayar.cezaUstSinirKurus / 100).replace(".", ",") : "");
  const [gun, setGun] = React.useState(String(ayar.itirazGun));
  const [haber, setHaber] = React.useState<{ tur: "ok" | "hata"; metin: string } | null>(null);

  const kaydet = (g: Partial<IhlalAyari>, mesaj: string) => basla(async () => {
    setHaber(null);
    const s = await ihlalAyariKaydet(g);
    if (!s.ok) return setHaber({ tur: "hata", metin: s.hata });
    setHaber({ tur: "ok", metin: mesaj });
    sonraYenile(router);
  });
  const ayarlariKaydet = () => {
    const sinirKurus = sinir.trim() === "" ? null : tutarMetniniCevir(sinir);
    if (sinir.trim() !== "" && (sinirKurus === null || sinirKurus <= 0)) return setHaber({ tur: "hata", metin: "Üst sınırı TL olarak yazın (örn. 1.500,00) ya da boş bırakın." });
    const n = Number(gun);
    if (!Number.isInteger(n) || n < 1 || n > 365) return setHaber({ tur: "hata", metin: "İtiraz süresi 1 ile 365 gün arasında olmalı." });
    kaydet({ uyariZorunlu: uyari, cezaUstSinirKurus: sinirKurus, itirazGun: n }, "Ayarlar kaydedildi.");
  };

  if (!ayar.ihlalModulu) {
    return (
      <Card className="p-6" data-testid="ihlal-kapali">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><ShieldAlert className="size-6" aria-hidden /></span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">Kural ihlali modülü kapalı</h2>
            <p className="mt-1 text-sm text-muted-foreground">Gürültü, otopark, evcil hayvan gibi site kuralı ihlallerini tarih, yer, fotoğraf ve tutanakla kaydedebilir; uyarı, ihtar ve cezai şart adımlarını sırayla yürütebilirsiniz. Ceza kararı yalnızca sizin onayınızla borca işlenir; hiçbir şey kendiliğinden yapılmaz.</p>
            <p className="mt-2 text-sm text-muted-foreground">Yönetim planında dayanak maddesi olmasa da modülü açabilirsiniz; bu durumda ceza "dayanaksız" sayılır ve sakine bu durum açıkça yazılır.</p>
            {haber && <div className="mt-3"><Haber tur={haber.tur}>{haber.metin}</Haber></div>}
            <Button className="mt-4 h-11" onClick={() => kaydet({ ihlalModulu: true }, "Modül açıldı.")} disabled={bekliyor} data-testid="ihlal-modul-ac">Modülü aç</Button>
          </div>
        </div>
      </Card>
    );
  }
  return (
    <Card className="mb-5 p-0" data-testid="ihlal-ayar-karti">
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm font-semibold">
          <span>Modül ayarları</span>
          <span className="text-xs font-normal text-muted-foreground">Uyarı {ayar.uyariZorunlu ? "zorunlu" : "isteğe bağlı"} · itiraz {ayar.itirazGun} gün · üst sınır {ayar.cezaUstSinirKurus ? paraBicim(ayar.cezaUstSinirKurus) : "yok"}</span>
        </summary>
        <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-3">
          <label className="flex items-start gap-3 text-sm sm:col-span-3"><input type="checkbox" className="mt-0.5 size-5" checked={uyari} onChange={(e) => setUyari(e.target.checked)} data-testid="ayar-uyari" />
            <span><span className="font-medium">Cezadan önce yazılı uyarı zorunlu</span><span className="block text-muted-foreground">Açıkken uyarısız ceza ancak gerekçe yazarak kesilir; gerekçe kayda geçer.</span></span></label>
          <label className={alanSinifi}>Ceza üst sınırı (TL, boş = sınır yok)<Input inputMode="decimal" value={sinir} onChange={(e) => setSinir(e.target.value)} placeholder="Örn. 1.500,00" data-testid="ayar-sinir" /></label>
          <label className={alanSinifi}>İtiraz süresi (gün)<Input inputMode="numeric" value={gun} onChange={(e) => setGun(e.target.value)} data-testid="ayar-gun" /></label>
          <div className="flex items-end"><Button className="h-11 w-full sm:w-auto" onClick={ayarlariKaydet} disabled={bekliyor} data-testid="ayar-kaydet">Ayarları kaydet</Button></div>
          {haber && <div className="sm:col-span-3"><Haber tur={haber.tur}>{haber.metin}</Haber></div>}
          <div className="border-t border-border pt-3 sm:col-span-3"><Button variant="ghost" size="sm" onClick={() => kaydet({ ihlalModulu: false }, "Modül kapatıldı. Mevcut kayıtlar silinmez.")} disabled={bekliyor}>Modülü kapat</Button></div>
        </div>
      </details>
    </Card>
  );
}
