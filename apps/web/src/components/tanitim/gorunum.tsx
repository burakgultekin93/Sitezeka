"use client";
// Kaydırınca belirme: IntersectionObserver ile data-gorundu="1" koyar (CSS modülü geçişi yapar). Betik satır içi değil; paketten gelir (CSP uyumlu).
import * as React from "react";
import { cn } from "@/lib/utils";
import s from "./tanitim.module.css";

export function Gorunum({ children, className, gecikme = 0, birles = false }: { children: React.ReactNode; className?: string; gecikme?: number; birles?: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [gor, setGor] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setGor(true); return; }
    const o = new IntersectionObserver((k) => { if (k.some((x) => x.isIntersecting)) { setGor(true); o.disconnect(); } }, { threshold: 0.15 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return <div ref={ref} data-gorundu={gor ? "1" : "0"} style={{ ["--gec" as string]: `${gecikme}ms` }} className={cn(birles ? s.birlesGor : s.gor, className)}>{children}</div>;
}
