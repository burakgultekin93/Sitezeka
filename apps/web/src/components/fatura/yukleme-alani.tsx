"use client";
import * as React from "react";
import { Camera, FileImage, PencilLine, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Sürükle-bırak + dosya seç + (mobilde) kamera + örnek fatura. */
export function YuklemeAlani({ onDosya, onOrnek, onElle, ornekler, mesgul }: {
  onDosya: (f: File) => void; onElle: () => void; onOrnek: (ad: string) => void; ornekler: { ad: string; baslik: string }[]; mesgul: boolean;
}) {
  const [uzerinde, setUzerinde] = React.useState(false);
  const dosyaRef = React.useRef<HTMLInputElement>(null);
  const kameraRef = React.useRef<HTMLInputElement>(null);
  const sec = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) onDosya(f);
  };
  return (
    <div>
      <div
        data-testid="yukleme-alani"
        onDragOver={(e) => { e.preventDefault(); setUzerinde(true); }}
        onDragLeave={() => setUzerinde(false)}
        onDrop={(e) => { e.preventDefault(); setUzerinde(false); const f = e.dataTransfer.files?.[0]; if (f && !mesgul) onDosya(f); }}
        className={cn("flex flex-col items-center gap-3 rounded-[var(--radius-card)] border-2 border-dashed px-4 py-10 text-center transition-colors sm:py-12",
          uzerinde ? "border-primary bg-primary-soft" : "border-border bg-card")}
      >
        <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary"><FileImage className="size-7" aria-hidden /></span>
        <h2 className="text-lg font-semibold">Faturayı nasıl girmek istersiniz?</h2>
        <p className="max-w-md text-sm text-muted-foreground">İki yol da aynı kontrolden geçer: tutar, dönem ve dağıtım doğrulanır; onayınız olmadan hiçbir borç yazılmaz. Fotoğrafta alanları sistem okur, elle girişte siz yazarsınız.</p>
        <input ref={dosyaRef} type="file" accept="image/*,application/pdf" className="sr-only" aria-label="Fatura dosyası seç" data-testid="dosya-girdisi" onChange={sec} />
        <input ref={kameraRef} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Kamera ile fatura çek" onChange={sec} />
        <div className="grid w-full max-w-lg gap-3 sm:grid-cols-2">
          <Button className="h-14 text-base" disabled={mesgul} onClick={() => dosyaRef.current?.click()} data-testid="fatura-foto"><Camera /> Fotoğraf çek / yükle</Button>
          <Button className="h-14 text-base" variant="outline" disabled={mesgul} onClick={onElle} data-testid="fatura-elle"><PencilLine /> Elle gir</Button>
        </div>
        <button type="button" className="text-xs text-muted-foreground underline" onClick={() => kameraRef.current?.click()}>Telefondaysanız doğrudan kamerayı aç</button>
      </div>
      {ornekler.length > 0 && (
      <div className="mt-4 rounded-[var(--radius-card)] border border-accent/20 bg-accent-soft p-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-accent"><Sparkles className="size-4" aria-hidden /> Örnek faturayı dene</p>
        <p className="mt-1 text-sm text-muted-foreground">Elinizde fatura yoksa örneklerden birini seçin.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {ornekler.map((o) => (
            <Button key={o.ad} variant="outline" size="sm" disabled={mesgul} onClick={() => onOrnek(o.ad)} data-testid={`ornek-${o.ad.replace(".svg", "")}`}>{o.baslik}</Button>
          ))}
        </div>
      </div>
      )}
    </div>
  );
}
