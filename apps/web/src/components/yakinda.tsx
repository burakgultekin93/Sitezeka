import type { LucideIcon } from "lucide-react";
import { BosDurum } from "@/components/bos-durum";
import { SayfaBasligi } from "@/components/sayfa-basligi";

export function Yakinda({ baslik, ikon, aciklama }: { baslik: string; ikon: LucideIcon; aciklama: string }) {
  return (
    <>
      <SayfaBasligi baslik={baslik} />
      <BosDurum ikon={ikon} baslik="Çok yakında" aciklama={aciklama} eylem={{ href: "/panel", etiket: "Gösterge paneline dön" }} />
    </>
  );
}
