"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

interface TabItem {
  value: string;
  label: string;
}

/** Kontrollü, klavyeyle (ok tuşları) gezilebilir segment sekmeleri. İçeriği çağıran çizer. */
export function Tabs({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: TabItem[];
  value: string;
  onChange: (v: string) => void;
  label: string;
  className?: string;
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  // Dar ekranda sekme şeridi kayar: etkin sekme her zaman görünür kalır.
  React.useEffect(() => {
    const i = items.findIndex((t) => t.value === value);
    const el = refs.current[i];
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  function onKey(e: React.KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
    onChange(items[n]!.value);
    refs.current[n]?.focus();
  }
  return (
    <div role="tablist" aria-label={label} className={cn("inline-flex max-w-full overflow-x-auto rounded-lg bg-muted p-1", className)}>
      {items.map((t, i) => {
        const aktif = t.value === value;
        return (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            id={`tab-${t.value}`}
            aria-selected={aktif}
            tabIndex={aktif ? 0 : -1}
            onClick={() => onChange(t.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "h-9 max-sm:h-11 whitespace-nowrap rounded-md px-4 text-sm font-medium transition-colors",
              aktif ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
