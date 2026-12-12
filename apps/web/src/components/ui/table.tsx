import * as React from "react";
import { cn } from "@/lib/utils";

export function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div className="relative w-full max-w-full overflow-x-auto">
      <table className={cn("w-full border-collapse text-[13px]", className)} {...props} />
    </div>
  );
}
export function THead(props: React.ComponentProps<"thead">) {
  return <thead {...props} />;
}
export function TBody(props: React.ComponentProps<"tbody">) {
  return <tbody {...props} />;
}
export function TR({ className, ...props }: React.ComponentProps<"tr">) {
  return <tr className={cn("border-b border-border last:border-0 hover:bg-muted/50", className)} {...props} />;
}
export function TH({ className, align, ...props }: React.ComponentProps<"th"> & { align?: "right" }) {
  return (
    <th
      scope="col"
      className={cn("h-11 px-4 text-xs font-medium text-muted-foreground", align === "right" ? "text-right" : "text-left", className)}
      {...props}
    />
  );
}
export function TD({ className, align, ...props }: React.ComponentProps<"td"> & { align?: "right" }) {
  return <td className={cn("h-11 px-4", align === "right" && "text-right tabular-nums", className)} {...props} />;
}
