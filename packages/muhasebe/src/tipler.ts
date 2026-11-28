export type Tarih = string; // YYYY-AA-GG

export type HesapTuru = "AKTIF" | "PASIF" | "FON" | "GELIR" | "GIDER";

export interface Hesap {
  kod: string;
  ad: string;
  tur: HesapTuru;
}

export type FisTuru =
  | "BORCLANDIRMA"
  | "TAHSILAT"
  | "AVANS_MAHSUP"
  | "AVANS_SINIFLAMA"
  | "GIDER_TAHAKKUK"
  | "GIDER_ODEME"
  | "VIRMAN"
  | "HARICI_GELIR"
  | "ACILIS"
  | "TAZMINAT_TAHAKKUK"
  | "TERS";

export type FisDurumu = "AKTIF" | "TERS_EDILDI" | "TERS";

export interface FisSatiri {
  hesapKod: string;
  cariId?: string;
  kasaHesapId?: string;
  kalemKodu?: string;
  borcKurus: number;
  alacakKurus: number;
  aciklama?: string;
}

export interface Fis {
  id?: string;
  siteId?: string;
  no?: number;
  tarih: Tarih;
  tur: FisTuru;
  aciklama: string;
  kaynakTur?: string;
  kaynakId?: string;
  belgeNo?: string; // fatura/makbuz no (işletme defteri)
  karsiTaraf?: string; // firma/kişi adı (işletme defteri)
  durum: FisDurumu;
  tersiOlanFisId?: string; // bu fiş hangi fişin tersi
  satirlar: FisSatiri[];
}

/** Üreticilerin ortak girdisi. */
export interface FisGirdisiOrtak {
  tarih: Tarih;
  aciklama?: string;
  kaynakTur?: string;
  kaynakId?: string;
  siteId?: string;
}

export interface Donem {
  baslangic?: Tarih; // dahil
  bitis?: Tarih; // dahil
}

export type KasaKodu = "100" | "102";
export interface KasaRef {
  kasaHesapId: string;
  hesapKod: KasaKodu;
}
