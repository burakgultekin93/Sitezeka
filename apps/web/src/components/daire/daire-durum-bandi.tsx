"use client";
import * as React from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { borcDokumuAction } from "@/lib/veri/liste-filtre-actions";
import { daireHukukDurumuGetir } from "@/lib/veri/hukuk-actions";
import { bildirimKuyrugu } from "@/lib/veri/bildirim-actions";

/**
 * KART-2: dairenin "ne yapmalıyım" rozetleri için MEVCUT veriler: açık hukuk/icra dosyası, vadesi geçmiş ay sayısı
 * (borç dökümünden, yeni hesap yok), bekleyen ödeme bildirimi. Okunamayan veri rozeti göstermez (sessizce eksik kalır, hata değil).
 * "Rıza eksik" rozeti YOK: RizaKaydi sakin portalı onamlarını tutar, "eksik" olmak için daire/kişi bazlı zorunluluk tanımı yoktur.
 */
export interface DaireRozetleri { icra: boolean; gecikmeAy: number; bekleyenBildirim: number; acikKalem: number | null; yuklendi: boolean }

export function useDaireRozetleri(kod: string, anahtar: number): DaireRozetleri {
  const [r, setR] = React.useState<DaireRozetleri>({ icra: false, gecikmeAy: 0, bekleyenBildirim: 0, acikKalem: null, yuklendi: false });
  React.useEffect(() => {
    let iptal = false;
    setR((o) => ({ ...o, yuklendi: false }));
    Promise.allSettled([borcDokumuAction(kod), daireHukukDurumuGetir(), bildirimKuyrugu()]).then(([b, h, k]) => {
      if (iptal) return;
      const dokum = b.status === "fulfilled" && b.value.ok ? b.value.dokum : null;
      const hukuk = h.status === "fulfilled" && h.value.ok ? h.value.durumlar[kod] : undefined;
      const kuyruk = k.status === "fulfilled" && k.value.ok ? k.value.bildirimler.filter((x) => x.daireKod === kod).length : 0;
      const aylar = dokum ? new Set(dokum.vadesiGelmis.satirlar.map((s) => s.vade.slice(0, 7))).size : 0;
      setR({ icra: hukuk?.asama === "ICRADA", gecikmeAy: aylar, bekleyenBildirim: kuyruk, acikKalem: dokum ? dokum.vadesiGelmis.satirlar.length + dokum.yaklasan.satirlar.length : null, yuklendi: true });
    });
    return () => { iptal = true; };
  }, [kod, anahtar]);
  return r;
}

export function DaireDurumBandi({ rozetler }: { rozetler: DaireRozetleri }) {
  const { icra, gecikmeAy, bekleyenBildirim, yuklendi } = rozetler;
  const bos = !icra && gecikmeAy === 0 && bekleyenBildirim === 0;
  return (
    <section aria-label="Durum rozetleri" data-testid="kart-rozetler" className="flex flex-wrap items-center gap-2" aria-busy={!yuklendi}>
      {!yuklendi && <span className="h-7 w-28 animate-pulse rounded-full bg-muted" aria-hidden />}
      {icra && <Badge tone="warning" data-testid="kart-rozet-icra" className="px-3 py-1 text-sm">İcrada</Badge>}
      {gecikmeAy > 0 && <Badge tone="warning" data-testid="kart-rozet-gecikme" className="px-3 py-1 text-sm">{gecikmeAy} ay gecikmiş</Badge>}
      {bekleyenBildirim > 0 && <Link href="/tahsilat/bildirimler" prefetch={false} data-testid="kart-rozet-bildirim" className="inline-flex min-h-8 items-center rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent hover:underline">{bekleyenBildirim} ödeme bildirimi bekliyor</Link>}
      {yuklendi && bos && <Badge tone="success" data-testid="kart-rozet-temiz" className="px-3 py-1 text-sm">Dikkat gerektiren durum yok</Badge>}
    </section>
  );
}
