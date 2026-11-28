"use client";
import { Button } from "@/components/ui/button";

export default function Hata({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="py-10 text-center">
      <h1 className="text-xl font-semibold">Bilgileriniz şu an yüklenemedi</h1>
      <p className="mt-1 text-muted-foreground">Birkaç saniye sonra tekrar deneyin.</p>
      <Button onClick={reset} className="mt-4">Tekrar dene</Button>
    </div>
  );
}
