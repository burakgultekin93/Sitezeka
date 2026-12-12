"use client";
import { PanelLeft, PanelTop } from "lucide-react";
import { cn } from "@/lib/utils";

export type MenuKonumu = "UST" | "SOL";

/** UM-1: menü konumunu değiştiren düğme (yalnız masaüstü). Hedef açıkça yazılır: "Menüyü üste taşı" / "Menüyü sola taşı". Seçim kabukta sunucuya kaydedilir. */
export function MenuKonumuDugmesi({ hedef, onSec, bicim, dar = false }: { hedef: MenuKonumu; onSec: (k: MenuKonumu) => void; bicim: "baslik" | "kenar"; dar?: boolean }) {
  const Ikon = hedef === "UST" ? PanelTop : PanelLeft;
  const ad = hedef === "UST" ? "Menüyü üste taşı" : "Menüyü sola taşı";
  if (bicim === "baslik") {
    return (
      <button type="button" onClick={() => onSec(hedef)} aria-label={ad} title={ad} data-testid="menu-konumu-sola-tasi"
        className="hidden size-11 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary lg:grid">
        <Ikon className="size-[18px]" aria-hidden />
      </button>
    );
  }
  return (
    <button type="button" onClick={() => onSec(hedef)} aria-label={ad} title={ad} data-testid="menu-konumu-uste-tasi"
      className={cn("mx-auto mb-3 mt-1 flex h-11 items-center gap-2.5 rounded-lg text-sm font-medium text-sidebar-muted outline-none transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-foreground", dar ? "w-11 justify-center" : "w-[calc(100%-1.5rem)] px-3")}>
      <Ikon className="size-5 shrink-0" aria-hidden />
      {!dar && <span>{ad}</span>}
    </button>
  );
}
