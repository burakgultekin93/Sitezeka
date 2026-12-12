// Logodaki katmanlı plaka: üç plaka kayarak birleşir (yalnız CSS; prefers-reduced-motion'da sabit).
import { cn } from "@/lib/utils";
import s from "./tanitim.module.css";

export function PlakaIkon({ className }: { className?: string }) {
  return (
    <div className={cn(s.plakaSahne, className)} role="img" aria-label="Doku Yönetim katmanlı plaka simgesi">
      <div className={cn(s.ayak, s.a1)} /><div className={cn(s.ayak, s.a2)} />
      <div className={cn(s.plaka, s.p3)} /><div className={cn(s.plaka, s.p2)} /><div className={cn(s.plaka, s.p1)} />
    </div>
  );
}
