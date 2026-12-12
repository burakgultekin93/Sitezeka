"use client";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Hata({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-warning/40 bg-warning-soft px-6 py-12 text-center">
      <AlertCircle className="size-8 text-warning-text" aria-hidden />
      <h2 className="text-lg font-semibold">Yönetim planı sayfası yüklenemedi</h2>
      <p className="max-w-md text-sm text-muted-foreground">Kaydedilmiş bilgileriniz kaybolmadı. Tekrar deneyin.</p>
      <Button onClick={reset}>Tekrar dene</Button>
    </div>
  );
}
