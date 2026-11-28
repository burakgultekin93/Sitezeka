import * as React from "react";
import { cn } from "@/lib/utils";

export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn("h-11 w-full rounded-lg border border-border bg-card px-3 text-sm disabled:opacity-50", className)} {...props} />;
}
