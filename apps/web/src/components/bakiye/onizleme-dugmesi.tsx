"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sakinOnizlemeAc } from "@/lib/veri/sakin-onizleme-actions";

export function SakinOnizlemeDugmesi({ daireId }: { daireId: string }) {
  const router = useRouter();
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, basla] = useTransition();
  return (
    <>
      <Button variant="outline" disabled={bekliyor} data-testid="sakin-onizleme" onClick={() => basla(async () => {
        setHata(null);
        const s = await sakinOnizlemeAc(daireId);
        if (s.ok) router.push(s.yol); else setHata(s.hata);
      })}><Eye /> Sakin gözüyle bak</Button>
      {hata && <span role="alert" className="text-sm text-warning-text">{hata}</span>}
    </>
  );
}
