import type { HesapAyar } from "@sitezeka/hesap";
import type { Kayit, Yukumluluk } from "@sitezeka/takvim";

/** Tüm tutarlar kuruş (tam sayı). Veri DB'den apps/web'de derlenir; bu paket DB'ye dokunmaz. */
export interface DaireKaydi {
  kod: string; // "B-3"
  blok: string; // "B"
  /** Yalnızca yönetici ekranı/taslak için. LLM'e ASLA gitmez. */
  malikAd?: string;
}
export interface TahakkukKaydi { id: string; daire: string; kalem: string; donem: string; vade: string; tutarKurus: number }
export interface OdemeKaydi { daire: string; tarih: string; tutarKurus: number }
export interface BankaBekleyenSatir { sira: number; tarih: string; tutarKurus: number; oneriDaire?: string | null; guven?: number | null }
export interface GenelKurulBilgi {
  sonToplantiTarihi?: string | null;
  planliToplantiTarihi?: string | null;
  cagriGonderildi?: boolean;
  notlar?: string;
}

export interface AsistanVeri {
  siteAd?: string;
  /** "YYYY-MM-DD" */
  bugun: string;
  daireler: DaireKaydi[];
  tahakkuklar: TahakkukKaydi[];
  odemeler: OdemeKaydi[];
  ayar?: Partial<HesapAyar>;
  yukumlulukler?: Yukumluluk[];
  kayitlar?: Kayit[];
  bankaBekleyen?: BankaBekleyenSatir[];
  genelKurul?: GenelKurulBilgi;
  /** Site ayarları; yoksa demo sabitleri kullanılır */
  siteAyar?: { iletisim?: string; odemeYolu?: string; sonOdemeOnerisi?: string };
}

export type Ton = "NAZIK" | "RESMI";
export type AracAdi =
  | "borclu_daireler" | "daire_ozeti" | "eksik_yukumlulukler" | "tahsilat_ozeti"
  | "banka_bekleyen" | "hatirlatma_taslagi" | "genel_kurul_durumu";

export interface Tablo { basliklar: string[]; satirlar: string[][]; toplam?: string[] }
export interface Taslak {
  daire: string; alici: string; ton: Ton; metin: string; durum: "taslak";
  uyari?: string[];
  /** GRUP/PANO kanalı bilerek tanımlı değil */
  kanal?: "EPOSTA" | "SMS" | "PORTAL";
  /** Taslak ekranında ayrı alanda gösterilir; metnin parçası değildir */
  ortakAlanUyarisi?: string;
}

export interface AracSonucu {
  arac: AracAdi;
  girdi: Record<string, unknown>;
  ozet: string;
  /** "Kullanılan filtre / neden" satırı */
  filtre: string;
  /** Ekran verisi (isim içerebilir) */
  veri: unknown;
  /** LLM'e gidebilecek sürüm: isim/telefon YOK, daire kodu + tutar var */
  llmVeri: unknown;
  tablo?: Tablo;
  taslaklar?: Taslak[];
  /** Sonraki adım (taslak) için daire kodları */
  daireKodlari?: string[];
  kaynak: "hesap" | "takvim" | "veri";
}

export interface Adim { arac: AracAdi; girdi: Record<string, unknown>; ozet: string }
export interface Cevap {
  adimlar: Adim[];
  cevapMetni: string;
  filtre?: string;
  tablo?: Tablo;
  taslaklar?: Taslak[];
  kaynaklar: string[];
  desteklenmiyor?: boolean;
  oneriler?: string[];
  /** Gerçek mod notu (ör. "AI yanıt veremedi, kural tabanlı yanıt gösterildi") */
  not?: string;
}
