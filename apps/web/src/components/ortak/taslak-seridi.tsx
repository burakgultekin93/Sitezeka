import { FileWarning } from "lucide-react";
import { cn } from "@/lib/utils";

/** Hukuki metin/şablon/belge ekranlarında her zaman görünen şerit (altın kural 4). */
export function HukukTaslakSeridi({ className, ek }: { className?: string; ek?: string }) {
  return (
    <p role="note" data-testid="hukuk-taslak-seridi"
      className={cn("mb-4 flex items-start gap-2 rounded-lg border border-amber-500 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950", className)}>
      <FileWarning className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>TASLAK — AVUKAT ONAYI BEKLİYOR{ek ? <span className="ml-2 font-normal">{ek}</span> : null}</span>
    </p>
  );
}
