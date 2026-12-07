"use client";
import * as React from "react";
import { birimEtiketi, type BirimEtiketi } from "@/lib/birim";

// BT-1 Aşama 2: istemci bileşenlerinin site birim adını ("Daire" | "İşyeri" | "Bölüm") prop taşımadan okuması için.
// Sağlayıcı yoksa "Daire" (eski davranış).
const Baglam = React.createContext<BirimEtiketi>(birimEtiketi("Daire"));
export function BirimSaglayici({ birimAdi, children }: { birimAdi?: string | null; children: React.ReactNode }) {
  const b = React.useMemo(() => birimEtiketi(birimAdi), [birimAdi]);
  return <Baglam.Provider value={b}>{children}</Baglam.Provider>;
}
export const useBirim = (): BirimEtiketi => React.useContext(Baglam);
