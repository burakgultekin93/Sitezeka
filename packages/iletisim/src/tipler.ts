export type Kanal = "SMS" | "EPOSTA";
export type IletisimTercihi = "SMS" | "EPOSTA" | "IKISI" | "YOK";
export type YasDilimKodu = "GELMEMIS" | "0-30" | "31-60" | "61-90" | "90+";

export interface KisiBilgi {
  kisiId: string;
  ad: string;
  telefon?: string | null;
  eposta?: string | null;
  tercih?: IletisimTercihi;
}

/** Kitle seçiminin girdisi: daire başına özet (veri katmanı hazırlar; bakiye = bakiyeHesapla). */
export interface KitleDaire {
  daireKod: string; // "B-7"
  blok: string; // "B"
  malik?: KisiBilgi;
  kiraci?: KisiBilgi;
  /** Malik sorumlu borç (anapara + tazminat), kuruş. */
  borcKurus: number;
  anaparaKurus: number;
  tazminatKurus: number;
  /** Kiracı carisinin borcu, kuruş. */
  kiraciBorcKurus: number;
  /** Açık anaparası olan vade dilimleri (yaşlandırma raporu R11 ile aynı tanım). */
  yasDilimleri: YasDilimKodu[];
}

export type KitleFiltre =
  | { tur: "TUMU" }
  | { tur: "BLOK"; bloklar: string[] }
  | { tur: "BORCLULAR"; minBorcKurus?: number }
  | { tur: "YAS_DILIMI"; dilimler: YasDilimKodu[] }
  | { tur: "KIRACILAR" }
  | { tur: "MALIKLER" }
  /** T2: kiracı carisi borçlu olan dairelerin MALİKLERİ (kiracı borcu yalnız malike bildirilir). */
  | { tur: "KIRACI_BORCLU_MALIKLER" }
  /** UY-1: Üye listesinden elle seçilen kişiler (kişi + rol). Aktif malik/kiracılar arasından eşleşenler alıcı olur; başka kural yok. */
  | { tur: "SECILI"; kisiler: { kisiId: string; rol: "MALIK" | "KIRACI" }[] };

export interface AliciDaire {
  daireKod: string;
  borcKurus: number;
  anaparaKurus: number;
  tazminatKurus: number;
}

export interface Alici {
  /** Birleştirme anahtarı: normalize telefon, yoksa e-posta, yoksa kisiId. */
  anahtar: string;
  kisiId: string;
  ad: string;
  rol: "MALIK" | "KIRACI";
  telefon?: string | null;
  eposta?: string | null;
  tercih: IletisimTercihi;
  daireler: AliciDaire[];
  /** Bu alıcıya bildirilecek toplam borç (daireler toplamı). */
  borcKurus: number;
  anaparaKurus: number;
  tazminatKurus: number;
  /** KIRACI_BORCLU_MALIKLER: borcu olan kiracının adı. */
  kiraciAd?: string;
}

export interface AtlananAlici {
  ad: string;
  daireler: string[];
  neden: string;
}
