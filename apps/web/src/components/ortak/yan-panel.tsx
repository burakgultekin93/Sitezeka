"use client";
import * as React from "react";
import { Katman } from "./katman";

// Eski içe aktarmalar çalışmaya devam eder: ortak iskelet katman.tsx'tedir.
export { PanelSekmeleri, PanelAltCubuk, useKatmanKirli, useKatmanKapat } from "./katman";

/**
 * Sağdan açılan geniş panel (masaüstü ~720px, mobilde tam ekran) = Katman'ın "panel" varyantı.
 * İçerik yalnız açıkken çizilir (gereksiz veri çekilmez). Kapanınca odak paneli açan öğeye döner.
 */
export function YanPanel({ acik, kapat, baslik, altBaslik, children, testid, genislik = "720px", kirli }: {
  acik: boolean; kapat: () => void; baslik: React.ReactNode; altBaslik?: React.ReactNode; children: React.ReactNode; testid?: string; genislik?: string; kirli?: boolean;
}) {
  return <Katman tur="panel" acik={acik} kapat={kapat} baslik={baslik} altBaslik={altBaslik} testid={testid} genislik={genislik} kirli={kirli}>{children}</Katman>;
}
