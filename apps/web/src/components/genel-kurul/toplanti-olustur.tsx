"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toplantiOlustur } from "@/lib/veri/genel-kurul-olustur";

export function ToplantiOlusturDugmesi() {
  const router = useRouter();
  const [bekle, basla] = useTransition();
  const [hata, setHata] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-center gap-2">
      <Button data-testid="toplanti-olustur" disabled={bekle} onClick={() => basla(async () => {
        const s = await toplantiOlustur();
        if (!s.ok) setHata(s.hata ?? "Toplantı oluşturulamadı."); else router.refresh();
      })}>
        <CalendarPlus className="size-4" aria-hidden /> {bekle ? "Oluşturuluyor…" : "Toplantı oluştur"}
      </Button>
      {hata && <p role="alert" className="text-sm text-destructive">{hata}</p>}
    </div>
  );
}
