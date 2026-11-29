"use client";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RaporYazdirDugmesi() {
  return <Button variant="outline" onClick={() => window.print()} data-testid="rapor-yazdir"><Printer aria-hidden /> Yazdır / PDF</Button>;
}
