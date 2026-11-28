"use client";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function YazdirDugmesi() {
  return <Button variant="outline" onClick={() => window.print()} data-testid="yazdir"><Printer className="size-4" aria-hidden /> Yazdır</Button>;
}
