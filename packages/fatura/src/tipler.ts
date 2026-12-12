/** ESKİ (OCR çıktı sözlüğü). GD-1'den beri fatura türü = gider ALT GRUBU; OCR/DEMO hâlâ bu 4 değeri üretir, `faturaTuruAltGrubaCoz` ile alt gruba eşlenir. */
export type FaturaTuru = "ELEKTRIK" | "SU" | "DOGALGAZ" | "DIGER";
export const FATURA_TURLERI: readonly FaturaTuru[] = ["ELEKTRIK", "SU", "DOGALGAZ", "DIGER"];

/** Eski tür -> varsayılan gider alt grubu kodu (packages/muhasebe gider-agaci.ts ile aynı kodlar). */
export const FATURA_TURU_ALT_GRUP_KODU: Readonly<Record<FaturaTuru, string>> = {
  ELEKTRIK: "ENERJI.ELEKTRIK", SU: "ENERJI.SU", DOGALGAZ: "ENERJI.DOGALGAZ", DIGER: "DIGER.DIGER",
};

/**
 * Fatura türü değerini (alt grup ID'si, alt grup kodu ya da eski ELEKTRIK/SU/DOGALGAZ/DIGER) gider alt grubuna çözer.
 * Bulunamazsa null. Pasif alt grup da çözülür (eski kayıt görünür kalır); seçim ekranı pasifleri ayrıca gizler.
 */
export function faturaTuruAltGrubaCoz<T extends { id: string; kod: string | null }>(deger: string | null | undefined, altGruplar: readonly T[]): T | null {
  const d = (deger ?? "").trim();
  if (!d) return null;
  const dogrudan = altGruplar.find((g) => g.id === d || g.kod === d);
  if (dogrudan) return dogrudan;
  const kod = (FATURA_TURU_ALT_GRUP_KODU as Record<string, string | undefined>)[d];
  return kod ? altGruplar.find((g) => g.kod === kod) ?? null : null;
}

/** Doğrulanabilir alan adları (güven haritası anahtarları). */
export type FaturaAlani = "tedarikci" | "faturaTuru" | "donem" | "sonOdemeTarihi" | "tutar" | "aboneNo";
export const FATURA_ALANLARI: readonly FaturaAlani[] = ["tedarikci", "faturaTuru", "donem", "sonOdemeTarihi", "tutar", "aboneNo"];

export const DUSUK_GUVEN_ESIGI = 80;

export interface Uyari {
  kod:
    | "OKUNAMADI" | "TUTAR_GECERSIZ" | "SON_ODEME_ERKEN" | "DONEM_GECERSIZ" | "DONEM_UZUN"
    | "MUKERRER" | "DUSUK_GUVEN" | "EKSIK_ALAN" | "AI_NOTU";
  alan?: FaturaAlani;
  mesaj: string;
  /** HATA = onaylanamaz, düzeltilmeli; UYARI = yönetici dikkatine. */
  seviye: "HATA" | "UYARI";
}

/** Okunan fatura. Okunamayan alan null; alanGuven yalnızca okunan alanlar için. Tarihler ISO (YYYY-MM-DD). */
export interface FaturaTaslagi {
  tedarikci: string | null;
  /** Eski OCR değeri (FaturaTuru) ya da alt grup ID'si/kodu (GD-1). */
  faturaTuru: FaturaTuru | string | null;
  donemBaslangic: string | null;
  donemBitis: string | null;
  sonOdemeTarihi: string | null;
  tutarKurus: number | null;
  aboneNo?: string | null;
  alanGuven: Partial<Record<FaturaAlani, number>>;
  uyarilar: Uyari[];
}

export interface FaturaGorseli {
  ad: string;
  icerik: Uint8Array;
  /** ör. image/png, image/jpeg, application/pdf */
  mime?: string;
}

/** Aynı abone+dönem kontrolü için daha önce girilmiş fatura. */
export interface MevcutFatura {
  aboneNo?: string | null;
  tedarikci?: string | null;
  donemBaslangic: string;
  donemBitis: string;
}
