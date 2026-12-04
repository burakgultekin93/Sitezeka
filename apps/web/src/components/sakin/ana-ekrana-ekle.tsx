"use client";
// Sakin ana ekranı: "Ana ekrana ekle" ipucu. Kapatılabilir (localStorage görünüm tercihi); uygulama gibi açıldıysa (standalone) gösterilmez.
import * as React from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const ANAHTAR = "sitezeka.ipucu.anaekran";
type YuklemeOlayi = Event & { prompt: () => Promise<void> };

export function AnaEkranaEkleIpucu() {
  const [goster, setGoster] = React.useState(false);
  const [ios, setIos] = React.useState(false);
  const [istem, setIstem] = React.useState<YuklemeOlayi | null>(null);

  React.useEffect(() => {
    let kapali = false;
    try { kapali = localStorage.getItem(ANAHTAR) === "kapali"; } catch { /* tercih okunamadı */ }
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent));
    setGoster(!kapali && !standalone);
    const olay = (e: Event) => { e.preventDefault(); setIstem(e as YuklemeOlayi); };
    window.addEventListener("beforeinstallprompt", olay);
    return () => window.removeEventListener("beforeinstallprompt", olay);
  }, []);

  const kapat = () => { setGoster(false); try { localStorage.setItem(ANAHTAR, "kapali"); } catch { /* yoksay */ } };
  if (!goster) return null;
  return (
    <Card className="relative border-primary/20 bg-primary-soft p-4 pr-14 text-sm" data-testid="ana-ekrana-ekle" role="note" aria-label="Ana ekrana ekle">
      <p className="font-semibold">Telefonunuzun ana ekranına ekleyin</p>
      <p className="mt-1 text-muted-foreground">Böylece borcunuza tek dokunuşla ulaşırsınız.</p>
      {istem ? (
        <Button className="mt-3 min-h-11" onClick={async () => { await istem.prompt(); setIstem(null); kapat(); }} data-testid="ana-ekrana-yukle"><Download /> Yükle</Button>
      ) : ios ? (
        <p className="mt-2 flex flex-wrap items-center gap-1" data-testid="ana-ekrana-ios">Alttaki <Share className="size-4" aria-hidden /> <strong>Paylaş</strong> düğmesine, sonra <SquarePlus className="size-4" aria-hidden /> <strong>Ana Ekrana Ekle</strong> seçeneğine dokunun.</p>
      ) : (
        <p className="mt-2" data-testid="ana-ekrana-android">Tarayıcı menüsünden (⋮) <strong>Ana ekrana ekle</strong> ya da <strong>Uygulamayı yükle</strong> seçeneğini seçin.</p>
      )}
      <button type="button" onClick={kapat} aria-label="İpucunu kapat" data-testid="ana-ekrana-kapat" className="absolute right-1 top-1 inline-flex size-12 items-center justify-center rounded-lg text-muted-foreground hover:bg-card focus-visible:outline-2 focus-visible:outline-primary"><X className="size-5" aria-hidden /></button>
    </Card>
  );
}
