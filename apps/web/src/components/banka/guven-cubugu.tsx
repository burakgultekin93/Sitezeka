import { cn } from "@/lib/utils";

/** Güven göstergesi: renk + yüzde + sözcük (renk körü kullanıcı için metin de var). */
export function GuvenCubugu({ guven }: { guven: number }) {
  const seviye = guven >= 85 ? { ad: "Yüksek güven", bar: "bg-success", yazi: "text-success-text" }
    : guven >= 60 ? { ad: "Orta güven", bar: "bg-warning", yazi: "text-warning-text" }
    : { ad: "Düşük güven", bar: "bg-zinc-400", yazi: "text-muted-foreground" };
  return (
    <div className="flex items-center gap-2" role="img" aria-label={`${seviye.ad}, yüzde ${guven}`}>
      <div className="h-2 w-20 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", seviye.bar)} style={{ width: `${Math.max(4, guven)}%` }} />
      </div>
      <span className={cn("text-xs font-semibold tabular-nums", seviye.yazi)}>%{guven}</span>
      <span className={cn("hidden text-xs sm:inline", seviye.yazi)}>{seviye.ad}</span>
    </div>
  );
}
