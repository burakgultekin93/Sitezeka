import type { Ayar } from "./tipler.js";
import { VARSAYILAN_AYAR } from "./tipler.js";

/** "YYYY-MM-DD" farkı (UTC gün). */
export function gunFarki(bas: string, son: string): number {
  const t = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y!, m! - 1, d!);
  };
  return Math.round((t(son) - t(bas)) / 86_400_000);
}

export interface CagriKontrolSonucu {
  cagriGun: number;
  cagriSaglandi: boolean;
  ikinciAralikGun: number | null;
  ikinciSaglandi: boolean | null;
  uyarilar: string[];
}

/** Çağrı süresi (K-14, ≥ cagriGunu; sayım: tarih farkı, DOĞRULANMADI) ve ikinci toplantı aralığı (≥ toplantiArasiGun). */
export function cagriKontrol(
  cagriTarihi: string, birinciTarih: string, ikinciTarih: string | null, ayar: Partial<Ayar> = {},
): CagriKontrolSonucu {
  const a = { ...VARSAYILAN_AYAR, ...ayar };
  const uyarilar: string[] = [];
  const cagriGun = gunFarki(cagriTarihi, birinciTarih);
  const cagriSaglandi = cagriGun >= a.cagriGunu;
  if (!cagriSaglandi) uyarilar.push(`Çağrı süresi ${cagriGun} gün; en az ${a.cagriGunu} gün gerekir (K-14, DOĞRULANMADI).`);
  let ikinciAralikGun: number | null = null;
  let ikinciSaglandi: boolean | null = null;
  if (ikinciTarih) {
    ikinciAralikGun = gunFarki(birinciTarih, ikinciTarih);
    ikinciSaglandi = ikinciAralikGun >= a.toplantiArasiGun;
    if (!ikinciSaglandi) uyarilar.push(`İkinci toplantı ${ikinciAralikGun} gün sonra; en az ${a.toplantiArasiGun} gün gerekir (K-14, DOĞRULANMADI).`);
  } else {
    uyarilar.push("İkinci toplantı tarihi çağrıda belirtilmelidir (K-14).");
  }
  return { cagriGun, cagriSaglandi, ikinciAralikGun, ikinciSaglandi, uyarilar };
}
