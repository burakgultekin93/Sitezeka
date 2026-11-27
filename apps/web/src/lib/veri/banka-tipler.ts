/** İstemciye giden (serileştirilebilir) banka eşleştirme tipleri. Sunucu içe aktarımı yok. */
export type SatirTuru = "TAHSILAT" | "GIDER" | "FAIZ_GELIRI";
export type EslesmeDurumu = "ONERI_YUKSEK" | "ONERI_DUSUK" | "ESLESMEDI";

export interface BankaSatir {
  /** BankaHareket.id */
  id: string;
  sira: number;
  /** YYYY-MM-DD */
  tarih: string;
  aciklama: string;
  tutarKurus: number;
  tur: SatirTuru | null;
  durum: EslesmeDurumu;
  daire?: string;
  sakin?: string;
  kalem?: string;
  donem?: string;
  kategori?: string;
  /** 0-100 */
  guven: number;
  nedenler: string[];
  kaynak: "KURAL" | "AI" | null;
  /** Kayıtlı durum: YENI | ASKIDA (ONAYLI satırlar listeye girmez) */
  kayitDurumu: string;
}

export interface DaireSecenegi { kod: string; sakin: string }

export interface BankaVeri {
  satirlar: BankaSatir[];
  daireler: DaireSecenegi[];
  demoMode: boolean;
  onayliSayisi: number;
}

/** Gider ya da faiz geliri satırı: daireye ödeme oluşturmaz, yalnız durum güncellenir. */
export const daireOdemesiMi = (s: BankaSatir) => s.tur === "TAHSILAT" && s.tutarKurus > 0;

/** Yalnız durum güncellenebilen satır: gider, faiz geliri ya da kategorisiz gider. */
export const durumOnayiMi = (s: BankaSatir) => s.tur === "GIDER" || s.tur === "FAIZ_GELIRI" || (s.tur === null && s.tutarKurus < 0);

/** Toplu onaya girebilen satır: kural kaynaklı ve yüksek güvenli. AI önerisi asla girmez. */
export function topluOnayaUygun(s: BankaSatir): boolean {
  return s.durum === "ONERI_YUKSEK" && s.kaynak === "KURAL" && s.kayitDurumu === "YENI" && (daireOdemesiMi(s) ? !!s.daire : durumOnayiMi(s));
}

export type Sekme = "yuksek" | "kontrol" | "eslesmedi" | "gider";
/** Sekmeler: ilk üçü güven durumuna göre; "Giderler" tutarı eksi olan tüm satırları gösteren süzgeçtir. */
export function sekmedeMi(s: BankaSatir, sekme: Sekme): boolean {
  if (sekme === "gider") return s.tutarKurus < 0;
  return s.durum === (sekme === "yuksek" ? "ONERI_YUKSEK" : sekme === "kontrol" ? "ONERI_DUSUK" : "ESLESMEDI");
}
