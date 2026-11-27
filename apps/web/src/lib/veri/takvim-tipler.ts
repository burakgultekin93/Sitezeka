import type { Kategori, OlayDurumu, Periyot } from "@sitezeka/takvim";

export interface YukumlulukSatiri {
  id: string;
  ad: string;
  kategori: Kategori;
  periyot: Periyot;
  aylar: number[];
  vadeGunu: number | "SON_GUN";
  /** Mevzuat/hukuk doğrulaması yapılmamış periyot (şablon uyarısına göre). */
  dogrulanmadi: boolean;
}

export interface SablonSatiri {
  anahtar: string;
  ad: string;
  kategori: Kategori;
  periyot: Periyot;
  aylar: number[];
  vadeGunu: number | "SON_GUN";
  dogrulandi: boolean;
  not: string;
  /** Siteye zaten ekli (aynı adlı yükümlülük var). */
  ekli: boolean;
}

export interface TakvimVeri {
  bugun: string;
  ilkAy: string;
  sonAy: string;
  olaylar: OlayDurumu[];
  eksikler: OlayDurumu[];
  /** Önceki aylardan yapılmadan kalanlar. */
  gecmisEksikler: OlayDurumu[];
  ozet: { baslik: string; eksik: number; kategoriBazli: Partial<Record<Kategori, number>> };
  yukumlulukler: YukumlulukSatiri[];
  sablonlar: SablonSatiri[];
  demoMode: boolean;
}

export interface TakvimSonuc {
  tamam: boolean;
  mesaj: string;
}
