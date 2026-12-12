import type { GecikmeYontemi } from "./gecikme";
import type { Tarih } from "./tarih";

export type MahsupSirasi = "ESKI_BORC_ONCE" | "KALEM_SIRASI";
export type TazminatSirasi = "TAZMINAT_ONCE" | "ANAPARA_ONCE";

/** SiteAyar ile uyumlu alanlar (prisma SiteAyar). */
export interface HesapAyar {
  gecikmeYontemi: GecikmeYontemi;
  gecikmeOraniAylik: string;
  gecikmeBolen: number;
  mahsupSirasi: MahsupSirasi;
  tazminatSirasi: TazminatSirasi;
  kalemSirasi: string; // "AIDAT,YAKIT,..."
  /** Gecikme tazminatı işlemeyen kalemler (ONAY-15: devir bakiyesine tazminat işlemez). Varsayılan ["DEVIR"]. */
  tazminatsizKalemler?: string[];
  /**
   * KR-17 / Q-2: kiracı ödemesi (sifat=KIRACI) belirleme yoksa nereye mahsup edilir?
   * KIRA_DONEMI_ONCE (varsayılan): önce kira süresiyle kesişen dönemlere (Borc.kiraDonemi), sonra normal sıra.
   * CARI_SIRASI: malik carisindeki normal mahsup sırası. // ONAY-18 (2026-12-04) onaylı varsayılan
   */
  kiraciOdemeMahsup?: "KIRA_DONEMI_ONCE" | "CARI_SIRASI";
  /**
   * YK-B / ONAY-25 S-7 (hukuk onaylı): vadesi gelmemiş borca ödeme otomatik mahsup EDİLMEZ; fazla ödeme avans (alacak) olarak durur
   * ve borcun vade günü ESKI_BORC_ONCE/mahsup sırasıyla otomatik mahsup edilir. false: avans vadede de mahsup edilmez (yönetici elle).
   * Varsayılan true. Borçlunun açık beyanı (Odeme.borcId, S-5) yaklaşan borca doğrudan mahsup eder.
   */
  avansVadedeMahsup?: boolean;
}

export const VARSAYILAN_AYAR: HesapAyar = {
  gecikmeYontemi: "GUN_BAZLI",
  gecikmeOraniAylik: "0.05",
  gecikmeBolen: 30,
  mahsupSirasi: "ESKI_BORC_ONCE",
  tazminatSirasi: "TAZMINAT_ONCE",
  kalemSirasi: "AIDAT,YAKIT,DEMIRBAS,ELEKTRIK,SU,DOGALGAZ,DIGER",
  tazminatsizKalemler: ["DEVIR"],
  kiraciOdemeMahsup: "KIRA_DONEMI_ONCE", // ONAY-18 (2026-12-04) onaylı varsayılan (Q-2)
  avansVadedeMahsup: true, // ONAY-25 S-7
};

export interface Borc {
  id: string;
  kalem: string;
  anaparaKurus: number;
  vade: Tarih;
  /** Dönem kiracının kira süresiyle kesişiyor mu (KR-16). Yalnız kiracı ödemesi mahsubunda kullanılır. */
  kiraDonemi?: boolean;
  /** ONAY-63: kesinleşmemiş cezai şart; otomatik mahsup dışı (yalnız Odeme.borcId ile açıkça seçilirse düşer). */
  mahsupDisi?: boolean;
}

export interface Odeme {
  tarih: Tarih;
  tutarKurus: number;
  /** Ödeyenin sıfatı (KR-17): KIRACI ödemesi malik carisine "malik adına" işlenir. */
  sifat?: "MALIK" | "KIRACI";
  /** Borçlunun açık belirlemesi (KR-08): doluysa ayardan önce bu borca mahsup edilir. */
  borcId?: string;
}

export interface MahsupSatiri {
  /** Kaynak ödemenin tarihi. */
  odemeTarihi: Tarih;
  /** Kaynak ödemenin `odemeler` dizisindeki sırası (YK-B: avans vadede mahsup edildiğinde mahsup ödemeden sonra doğar). */
  odemeSira: number;
  /** Mahsubun gerçekleştiği tarih (peşin ödeme/borç vadesinde ise vade günü; yoksa odemeTarihi). */
  mahsupTarihi: Tarih;
  borcId: string;
  tur: "TAZMINAT" | "ANAPARA";
  tutarKurus: number;
}

export interface BorcDurumu {
  id: string;
  kalem: string;
  vade: Tarih;
  anaparaKurus: number; // kalan
  tazminatKurus: number; // kalan (tahakkuk etmiş, ödenmemiş)
  toplamKurus: number;
  toplamTazminatTahakkuku: number; // bu borç için hesap tarihine dek tahakkuk eden toplam tazminat
}

export interface BakiyeSonuc {
  borclar: BorcDurumu[];
  kalemBakiyeleri: Record<string, { anaparaKurus: number; tazminatKurus: number; toplamKurus: number }>;
  anaparaToplamKurus: number;
  tazminatKalanToplamKurus: number;
  toplamTazminatTahakkukKurus: number;
  borcBakiyesiKurus: number; // birleşik açık borç = vadesiGelmisKurus + yaklasanKurus (defter 120 kimliği)
  alacakBakiyesiKurus: number; // fazla ödeme (avans; defter 340 kimliği)
  /** RP-3b K3 (tek sakin borcu tanımı): vade <= hesap tarihi olan borçların kalan anaparası. */
  vadesiGelmisAnaparaKurus: number;
  /** K3: "Borç" = vadesiGelmisAnaparaKurus + tazminatKalanToplamKurus (ONAY-24/25: vade günü Borç'a geçer). */
  vadesiGelmisKurus: number;
  /** K3: "Yaklaşan" = vadesi gelmemiş (vade > hesap tarihi) borçların kalan tutarı (tazminat işlemez). */
  yaklasanKurus: number;
  mahsuplar: MahsupSatiri[];
  aciklama: string[];
}
