/** Ekstre satırı. Tutar kuruş (Int); negatif = gider. */
export interface EkstreSatiri {
  /** 1 tabanlı sıra (başlık hariç) */
  sira: number;
  /** ISO: YYYY-MM-DD */
  tarih: string;
  aciklama: string;
  tutarKurus: number;
  bakiyeKurus: number | null;
}

export interface KisiBilgi {
  ad: string;
  soyad: string;
  rol: "malik" | "kiraci";
}

export interface DaireBilgi {
  /** "A-5" biçimi (blok-no) */
  kod: string;
  blok: string;
  no: string;
  kisiler: KisiBilgi[];
}

export interface AcikTahakkuk {
  daire: string;
  /** AIDAT, YAKIT, DEMIRBAS, ELEKTRIK, SU, DOGALGAZ, DIGER */
  kalem: string;
  /** YYYY-MM */
  donem: string;
  tutarKurus: number;
}

export interface Baglam {
  daireler: DaireBilgi[];
  acikTahakkuklar: AcikTahakkuk[];
}

export type OneriTuru = "TAHSILAT" | "GIDER" | "FAIZ_GELIRI";
export type OneriKaynak = "KURAL" | "AI";

export interface Oneri {
  tur: OneriTuru;
  /** TAHSILAT için daire kodu */
  daire?: string;
  kalem?: string;
  donem?: string;
  /** GIDER / FAIZ_GELIRI için kategori */
  kategori?: string;
  /** 0-100 */
  guven: number;
  /** Kullanıcıya gösterilecek Türkçe gerekçeler */
  nedenler: string[];
  kaynak: OneriKaynak;
}

export type EslesmeDurumu = "ONERI_YUKSEK" | "ONERI_DUSUK" | "ESLESMEDI";

export interface SatirSonucu {
  satir: EkstreSatiri;
  oneri: Oneri | null;
  durum: EslesmeDurumu;
}

export const YUKSEK_ESIK = 85;
/** AI hiçbir zaman yüksek güvenle önceden işaretlenemez. */
export const AI_GUVEN_TAVANI = 84;
