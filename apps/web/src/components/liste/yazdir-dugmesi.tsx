"use client";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function YazdirDugmesi({ etiket = "Yazdır" }: { etiket?: string }) {
  return (
    <Button type="button" variant="outline" size="sm" className="print:hidden max-sm:h-11" onClick={() => window.print()} data-testid="liste-yazdir">
      <Printer aria-hidden />{etiket}
    </Button>
  );
}
