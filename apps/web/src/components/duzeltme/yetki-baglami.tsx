"use client";
// KY-F: oturumdaki etkin izinleri istemci bileşenlerine taşır (yalnız GÖSTERİM; asıl yetki sunucuda: izinGerekli).
import * as React from "react";

export interface YetkiDegeri { rol: string; izinler: readonly string[] }
const Baglam = React.createContext<YetkiDegeri>({ rol: "YONETICI", izinler: [] });

export function YetkiSaglayici({ deger, children }: { deger: YetkiDegeri; children: React.ReactNode }) {
  const m = React.useMemo(() => deger, [deger.rol, deger.izinler.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Baglam.Provider value={m}>{children}</Baglam.Provider>;
}
export function useYetki() {
  const v = React.useContext(Baglam);
  const var_ = (i: string) => v.izinler.includes(i);
  return {
    ...v,
    izinVar: var_,
    /** "Düzeltme talep et" yalnız talep.olustur olup doğrudan düzeltme (duzeltme.karar) yetkisi olmayan kullanıcıya görünür. */
    talepEdebilir: var_("talep.olustur") && !var_("duzeltme.karar"),
  };
}
