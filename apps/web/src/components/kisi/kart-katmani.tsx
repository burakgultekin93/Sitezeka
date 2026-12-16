"use client";
// DZ-2: Tahsilat ve Giderler sayfalarında daire kartı + kişi kartı katmanı. Adres: `?kartDaire=B-7` (daire kartı) ve `?kisi=<id>` (kişi kartı).
// Kişi karttan açıldıysa "Daire B-7" geri düğmesiyle daire kartına dönülür (bakiye ekranıyla aynı davranış).
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DaireKarti, type KartKisiBaglantisi } from "@/components/daire/daire-islemleri";
import type { KasaSecenek } from "@/components/tahsilat/tahsilat-ekrani";
import { sonraYenile } from "@/lib/istemci-yenile";
import { daireKartiSatiriEylem } from "@/lib/veri/kart-katman-actions";
import type { DaireListeSatiri } from "@/lib/veri/liste-filtre";

export function KartKatmani({ kasalar, bugun }: { kasalar: KasaSecenek[]; bugun: string }) {
  const router = useRouter(); const yol = usePathname(); const sp = useSearchParams();
  const kartDaire = sp.get("kartDaire");
  const kisiHam = sp.get("kisi");
  const kisiId = kisiHam && /^[\w-]{1,64}$/.test(kisiHam) ? kisiHam : null;
  const [veri, setVeri] = React.useState<{ kod: string; satir: DaireListeSatiri | null; onizleme: boolean } | null>(null);
  React.useEffect(() => {
    if (!kartDaire) { setVeri(null); return; }
    let iptal = false;
    daireKartiSatiriEylem(kartDaire).then((r) => { if (!iptal) setVeri({ kod: kartDaire, satir: r.ok ? r.satir : null, onizleme: r.ok ? r.onizleme : false }); });
    return () => { iptal = true; };
  }, [kartDaire]);
  const git = (p: URLSearchParams, yaz: "push" | "replace" = "push") => { const q = p.toString(); router[yaz](q ? `${yol}?${q}` : yol, { scroll: false }); };
  const kapat = () => { const p = new URLSearchParams(sp.toString()); p.delete("kartDaire"); p.delete("kisi"); p.delete("ds"); git(p, "replace"); };
  const baglanti: KartKisiBaglantisi = {
    kisiAc: (id, karttan) => { const p = new URLSearchParams(sp.toString()); p.set("kisi", id); if (!karttan) p.delete("kartDaire"); git(p); },
    daireAc: (kod, sekme) => { const p = new URLSearchParams(sp.toString()); p.set("kartDaire", kod); p.delete("kisi"); if (sekme) p.set("ds", sekme); else p.delete("ds"); git(p); },
    geriDaire: () => { const p = new URLSearchParams(sp.toString()); p.delete("kisi"); git(p); },
  };
  const hazir = !kartDaire || (veri && veri.kod === kartDaire);
  if (!kisiId && !kartDaire) return null;
  if (!hazir) return null;
  return <DaireKarti satir={veri?.satir ?? null} kod={kartDaire} kapat={kapat} baglam={{ kasalar, bugun, yenile: () => sonraYenile(router) }} onizleme={veri?.onizleme ?? false} kisiId={kisiId} baglanti={baglanti} />;
}
