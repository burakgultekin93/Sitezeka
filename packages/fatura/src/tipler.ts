export type FaturaTuru = "ELEKTRIK" | "SU" | "DOGALGAZ" | "DIGER";
export const FATURA_TURLERI: readonly FaturaTuru[] = ["ELEKTRIK", "SU", "DOGALGAZ", "DIGER"];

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
  faturaTuru: FaturaTuru | null;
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
