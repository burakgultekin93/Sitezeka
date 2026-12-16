"use client";
// SY-1: "Binada ortak sayaç/ısınma dağıtımı var mı?" site ayarı anahtarı (Ayarlar sayfası ve kapalı /sayac sayfası).
import * as React from "react";
import { useRouter } from "next/navigation";
import { Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sonraYenile } from "@/lib/istemci-yenile";
import { sayacKullanimDegistir } from "@/lib/veri/sayac-actions";

export function SayacKullanimAnahtari({ acik, yazabilir = true }: { acik: boolean; yazabilir?: boolean }) {
  const router = useRouter();
  const [bekliyor, basla] = React.useTransition();
  const [hata, setHata] = React.useState<string | null>(null);
  const degistir = () => basla(async () => {
    setHata(null);
    const s = await sayacKullanimDegistir(!acik);
    if (!s.ok) return setHata(s.hata);
    sonraYenile(router);
  });
  return (
    <section data-testid="sayac-kullanim-karti" className="mt-6 flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] border border-border bg-card p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><Flame className="size-5" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">Binada ortak sayaç / ısınma dağıtımı var mı?</h2>
        <p className="text-sm text-muted-foreground">{acik ? "Evet: Borçlandır menüsünde \"Sayaç ve yakıt\" görünür." : "Hayır: sayaç ekranı menüde gizli. Merkezi ısıtma, ortak su/doğalgaz sayacı varsa açın."}</p>
        {hata && <p role="alert" className="mt-1 text-sm text-warning-text">{hata}</p>}
      </div>
      {yazabilir && <Button variant={acik ? "outline" : "default"} onClick={degistir} disabled={bekliyor} role="switch" aria-checked={acik} data-testid="sayac-kullanim-anahtar">{acik ? "Kapat" : "Aç"}</Button>}
    </section>
  );
}
