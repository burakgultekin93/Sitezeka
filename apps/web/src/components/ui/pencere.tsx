"use client";
import * as React from "react";
import { Katman } from "@/components/ortak/katman";

/** Orta pencere (mobilde alt sayfa) = Katman'ın "pencere" varyantı. Esc kapatır, odağı hapseder, kapanışta odak tetikleyene döner. */
export function Pencere({ acik, kapat, baslik, children, testid, altBaslik, genislik, kirli }: { acik: boolean; kapat: () => void; baslik: string; children: React.ReactNode; testid?: string; altBaslik?: React.ReactNode; genislik?: string; kirli?: boolean }) {
  return <Katman tur="pencere" acik={acik} kapat={kapat} baslik={baslik} altBaslik={altBaslik} testid={testid} genislik={genislik} kirli={kirli}>{children}</Katman>;
}
