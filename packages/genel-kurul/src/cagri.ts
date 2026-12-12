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

/** Çağrı süresi (K-14, ≥ cagriGunu; sayım: tarih farkı, kaynağı kontrol edin) ve ikinci toplantı aralığı (≥ toplantiArasiGun). */
export function cagriKontrol(
  cagriTarihi: string, birinciTarih: string, ikinciTarih: string | null, ayar: Partial<Ayar> = {},
): CagriKontrolSonucu {
  const a = { ...VARSAYILAN_AYAR, ...ayar };
  const uyarilar: string[] = [];
  const cagriGun = gunFarki(cagriTarihi, birinciTarih);
  // ONAY-18 (2026-12-04) onaylı varsayılan (Q-3): TAM_GUN_HARIC => çağrı ve toplantı günü hariç tam cagriGunu gün => fark >= cagriGunu + 1.
  const gerekenFark = a.cagriSayim === "FARK" ? a.cagriGunu : a.cagriGunu + 1;
  const cagriSaglandi = cagriGun >= gerekenFark;
  if (!cagriSaglandi) uyarilar.push(`Çağrı süresi ${cagriGun} gün (tarih farkı); en az ${gerekenFark} gün fark gerekir (K-14, kaynağı kontrol edin).`);
  let ikinciAralikGun: number | null = null;
  let ikinciSaglandi: boolean | null = null;
  if (ikinciTarih) {
    ikinciAralikGun = gunFarki(birinciTarih, ikinciTarih);
    ikinciSaglandi = ikinciAralikGun >= a.toplantiArasiGun;
    if (!ikinciSaglandi) uyarilar.push(`İkinci toplantı ${ikinciAralikGun} gün sonra; en az ${a.toplantiArasiGun} gün gerekir (K-14, kaynağı kontrol edin).`);
  } else {
    uyarilar.push("İkinci toplantı tarihi çağrıda belirtilmelidir (K-14).");
  }
  return { cagriGun, cagriSaglandi, ikinciAralikGun, ikinciSaglandi, uyarilar };
}

// ---------------------------------------------------------------- KR-34 olağan toplantı ayı
export interface OlaganToplantiSonucu { uygun: boolean; uyarilar: string[] }
/** Olağan toplantı ayı ayar ayı (varsayılan Ocak) dışındaysa UYARI (engel yok). */
export function olaganToplantiKontrol(toplantiTarihi: string, olaganToplantiAyi = 1): OlaganToplantiSonucu {
  const ay = Number(toplantiTarihi.slice(5, 7));
  const uygun = ay === olaganToplantiAyi;
  return { uygun, uyarilar: uygun ? [] : [`Olağan toplantı yönetim planındaki zamanda / ${olaganToplantiAyi}. ayda yapılmalıdır (K-13, kaynağı kontrol edin).`] };
}

// ---------------------------------------------------------------- KR-35 iptal davası süresi (yalnız hatırlatma)
function ayEkle(t: string, n: number): string {
  const [y, m, d] = t.split("-").map(Number) as [number, number, number];
  const toplam = y * 12 + (m - 1) + n;
  const yy = Math.floor(toplam / 12), mm = (toplam % 12) + 1;
  const son = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  return `${String(yy).padStart(4, "0")}-${String(mm).padStart(2, "0")}-${String(Math.min(d, son)).padStart(2, "0")}`;
}
export interface IptalDavaSuresi { iptalSonTarih: string; azamiSure: string; etiket: string }
export function iptalDavaSuresi(kararTarihi: string, iptalDavaSuresiAy = 1, azamiSureAy = 6): IptalDavaSuresi {
  return {
    iptalSonTarih: ayEkle(kararTarihi, iptalDavaSuresiAy),
    azamiSure: ayEkle(kararTarihi, azamiSureAy),
    etiket: "hukuki hesap değildir",
  };
}
