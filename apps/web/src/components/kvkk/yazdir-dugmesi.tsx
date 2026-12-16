"use client";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function YazdirDugmesi() {
  return (
    <Button type="button" variant="outline" className="h-11 print:hidden" onClick={() => window.print()} data-testid="kvkk-yazdir">
      <Printer aria-hidden /> Yazdır / PDF olarak indir
    </Button>
  );
}
