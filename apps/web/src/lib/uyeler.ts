// UY-1: Üye listesi için SAF yardımcılar (veritabanı yok, hesap yok). Süzgeç kuralları ve etiketler burada; test edilebilir.

export type UyeRol = "MALIK" | "KIRACI";
export interface UyeSatiriTemel { rol: UyeRol; aktif: boolean; hissedar: boolean; baslangic: string; borcKurus: number }

export const UYE_SEKMELERI = ["TUMU", "AKTIF_MALIK", "AKTIF_KIRACI", "ESKI_MALIK", "ESKI_KIRACI", "YENI_MALIK", "YENI_KIRACI", "BORCLU"] as const;
export type UyeSekme = (typeof UYE_SEKMELERI)[number];
export const UYE_SEKME_ADI: Record<UyeSekme, string> = {
  TUMU: "Tümü", AKTIF_MALIK: "Aktif malikler", AKTIF_KIRACI: "Aktif kiracılar", ESKI_MALIK: "Eski malikler", ESKI_KIRACI: "Eski kiracılar",
  YENI_MALIK: "Yeni malikler", YENI_KIRACI: "Yeni kiracılar", BORCLU: "Borçlular",
};
export const YENI_GUNLERI = [30, 90, 180] as const;
export const VARSAYILAN_YENI_GUN = 90;

export const uyeSekmeMi = (s: string | undefined): s is UyeSekme => !!s && (UYE_SEKMELERI as readonly string[]).includes(s);
export const yeniGunCoz = (s: string | undefined): number => YENI_GUNLERI.find((g) => String(g) === s) ?? VARSAYILAN_YENI_GUN;

/** yyyy-aa-gg tarihinden n gün öncesi (UTC gün aritmetiği; saat dilimi kayması yok). */
export function gunGeri(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

/** "Yeni" = görevi son n gün içinde başlamış ve hâlâ sürüyor (bugün - n gün <= başlangıç <= bugün). */
export const yeniMi = (s: Pick<UyeSatiriTemel, "aktif" | "baslangic">, bugun: string, gun: number): boolean => s.aktif && s.baslangic >= gunGeri(bugun, gun) && s.baslangic <= bugun;

export function sekmeUyar(s: UyeSatiriTemel, sekme: UyeSekme, bugun: string, gun: number): boolean {
  switch (sekme) {
    case "TUMU": return true;
    case "AKTIF_MALIK": return s.aktif && s.rol === "MALIK";
    case "AKTIF_KIRACI": return s.aktif && s.rol === "KIRACI";
    case "ESKI_MALIK": return !s.aktif && s.rol === "MALIK";
    case "ESKI_KIRACI": return !s.aktif && s.rol === "KIRACI";
    case "YENI_MALIK": return s.rol === "MALIK" && yeniMi(s, bugun, gun);
    case "YENI_KIRACI": return s.rol === "KIRACI" && yeniMi(s, bugun, gun);
    case "BORCLU": return s.borcKurus > 0;
  }
}

/** Rol rozeti metni. Hissedar: aynı bağımsız bölümde birden çok aktif malik olan malik (paylı mülkiyet). */
export function rolEtiketi(s: Pick<UyeSatiriTemel, "rol" | "aktif" | "hissedar">): string {
  if (!s.aktif) return s.rol === "MALIK" ? "Eski malik" : "Eski kiracı";
  if (s.rol === "KIRACI") return "Kiracı";
  return s.hissedar ? "Hissedar" : "Malik";
}
