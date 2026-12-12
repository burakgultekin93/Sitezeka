"use client";
import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DaireKarti, type KartKisiBaglantisi } from "@/components/daire/daire-islemleri";
import type { KasaSecenek } from "@/components/tahsilat/tahsilat-ekrani";
import { sonraYenile } from "@/lib/istemci-yenile";

/** Daire listesi dışındaki sayfalar (Cari) için kişi kartı katmanı: `?kisi=<id>` ile açılır. Daireye geçiş /daireler?daire=... sayfasına gider. */
export function KisiKartiKatmani({ kisiId, kasalar, bugun }: { kisiId: string | null; kasalar: KasaSecenek[]; bugun: string }) {
  const router = useRouter(); const yol = usePathname(); const sp = useSearchParams();
  const kapat = () => { const p = new URLSearchParams(sp.toString()); p.delete("kisi"); const q = p.toString(); router.replace(q ? `${yol}?${q}` : yol, { scroll: false }); };
  const baglanti: KartKisiBaglantisi = {
    kisiAc: (id) => { const p = new URLSearchParams(sp.toString()); p.set("kisi", id); router.push(`${yol}?${p}`, { scroll: false }); },
    daireAc: (kod, sekme) => router.push(`/daireler?daire=${encodeURIComponent(kod)}${sekme ? `&ds=${sekme}` : ""}`),
    geriDaire: kapat,
  };
  return <DaireKarti satir={null} kod={null} kapat={kapat} baglam={{ kasalar, bugun, yenile: () => sonraYenile(router) }} onizleme={false} kisiId={kisiId} baglanti={baglanti} />;
}
