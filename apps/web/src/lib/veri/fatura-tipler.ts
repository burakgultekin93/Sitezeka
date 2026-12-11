import type { FaturaTaslagi } from "@sitezeka/fatura";

export type Anahtar = "ESIT" | "ARSA_PAYI";
export const ANAHTAR_ADI: Record<Anahtar, string> = { ESIT: "Eşit", ARSA_PAYI: "Arsa payı" };
export const TUR_ADI: Record<string, string> = { ELEKTRIK: "Elektrik", SU: "Su", DOGALGAZ: "Doğalgaz", DIGER: "Diğer" };
export const TURLER = ["ELEKTRIK", "SU", "DOGALGAZ", "DIGER"] as const;

/** Form alanları metin olarak tutulur; tutar "4.872,35" biçiminde. */
export interface FaturaForm {
  tedarikci: string;
  faturaTuru: string;
  donemBaslangic: string;
  donemBitis: string;
  sonOdemeTarihi: string;
  tutar: string;
  aboneNo: string;
}

export interface OnizlemeSatir { id: string; kod: string; payKurus: number; yuzde: string }
export interface OnizlemeSonuc {
  anahtar: Anahtar;
  toplamKurus: number;
  satirlar: OnizlemeSatir[];
  ozet: { minKurus: number; maxKurus: number; ortalamaKurus: number; dahilSayisi: number };
}
/** ARSA_PAYI hesaplanamıyorsa (arsa payları girilmemiş) null; neden metni arsaPayiNeden'de. */
export type OnizlemeSeti = { ESIT: OnizlemeSonuc; ARSA_PAYI: OnizlemeSonuc | null; arsaPayiNeden: string | null } | null;

export interface OkumaSonucu {
  tamam: boolean;
  mesaj?: string;
  ad: string;
  gorsel: string | null; // data URL (yalnız görüntü)
  taslak: FaturaTaslagi;
  onizleme: OnizlemeSeti;
}

export interface GiderOzet { id: string; tarih: string; tedarikci: string; tur: string; donem: string; tutarKurus: number; anahtar: Anahtar; aciklama: string }

export interface FaturaSayfaVeri { giderler: GiderOzet[]; demoMode: boolean; ornekler: { ad: string; baslik: string }[]; eksikSayisi: number }

export interface IslemSonucu { tamam: boolean; mesaj: string; sayi?: number; toplamKurus?: number; hatalar?: string[] }
