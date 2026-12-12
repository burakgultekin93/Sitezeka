// Yönetim planı alanları, uyarılar ve eşikler. SAF tipler (UI/DB bağımsız). Kaynak: docs/hukuk/yonetim-plani-analizi.md (TASLAK).

export type Risk = "YUKSEK" | "ORTA" | "DUSUK";
export type AlanDurum = "BULUNDU" | "BULUNAMADI" | "BELIRSIZ";

/** Tek alan. `undefined` (alan hiç girilmedi) = değerlendirilmez; BULUNAMADI/BELIRSIZ = "planda yok / emin değilim" (kural tetikleyebilir). */
export interface AlanDegeri<T> {
  deger?: T;
  durum: AlanDurum;
  kaynakSayfa?: number;
  guven?: number; // 0-1 (Aşama 2 AI); düşükse BELIRSIZ sayılır
  alinti?: string; // en çok 200 karakter, maskeli
}

export type DagitimEsasi = "ARSA_PAYI" | "ESIT" | "M2" | "KISI" | "OZEL" | "BELIRSIZ";
export type GecikmeYontemiPlan = "GUN" | "TAM_AY" | "BELIRSIZ";
export type OdemePeriyodu = "AYLIK" | "UCAYLIK" | "YILLIK" | "DIGER";
export type Tebligat = "IMZA" | "TAAHHUTLU" | "NOTER" | "ILAN" | "EPOSTA" | "DIGER";
export type KiraciSorumlulugu = "MALIK" | "KIRACI_KALEM" | "KARISIK" | "YOK";
export type MahsupHukmu = "TAZMINAT_ONCE" | "ANAPARA_ONCE" | "ESKI_BORC" | "YOK";
export type EvcilHayvan = "SERBEST" | "KISITLI" | "YASAK" | "YOK";
export type IsinmaEsasi = "ARSA" | "M2" | "SAYAC" | "KARMA";

export interface PlanAlanlari {
  dagitimEsasi?: AlanDegeri<DagitimEsasi>;
  /** Aylık oran, ondalık string ("0.05" = %5) veya "YOK". */
  gecikmeOrani?: AlanDegeri<string>;
  gecikmeYontemi?: AlanDegeri<GecikmeYontemiPlan>;
  /** 1-31 */
  aidatVadeGunu?: AlanDegeri<number>;
  odemePeriyodu?: AlanDegeri<OdemePeriyodu>;
  /** ay 1-12 (toplantı ayı) veya aralikYil (kaç yılda bir) */
  olaganToplantiAyi?: AlanDegeri<{ ay?: number; aralikYil?: number }>;
  cagriSuresiGun?: AlanDegeri<number>;
  tebligatUsulu?: AlanDegeri<Tebligat[]>;
  /** oran: ondalık string ("0.5"); olcut: SAYI | PAY | IKISI | YOK (ölçüt yazılmamış) */
  toplantiNisabi?: AlanDegeri<{ oran?: string; olcut?: "SAYI" | "PAY" | "IKISI" | "YOK" }>;
  yoneticiSecimi?: AlanDegeri<{ tur?: "TEK" | "KURUL" | "PROFESYONEL"; sayi?: number; sureYil?: number }>;
  denetci?: AlanDegeri<{ var: boolean; sayi?: number; sureYil?: number }>;
  isletmeProjesi?: AlanDegeri<{ var: boolean; donem?: "TAKVIM" | "MALI"; itirazSuresiGun?: number }>;
  kiraciSorumlulugu?: AlanDegeri<KiraciSorumlulugu>;
  yakitIsinmaDagitimi?: AlanDegeri<{ esas: IsinmaEsasi; sabitYuzde?: number }>;
  /** Muaf bölüm kayıtları; `sayfaRef` plana dayanak sayfası (yoksa R22). */
  muafBolumler?: AlanDegeri<{ bolum: string; kalem: string; sayfaRef?: number }[]>;
  kapiciPersonel?: AlanDegeri<{ var: boolean; lojman?: boolean }>;
  ortakAlanKurallari?: AlanDegeri<string[]>;
  evcilHayvan?: AlanDegeri<EvcilHayvan>;
  mahsupHukmu?: AlanDegeri<MahsupHukmu>;
  /** oran: ondalık string ("0.8" = 4/5) veya ölçüt yoksa undefined */
  degisiklikHukmu?: AlanDegeri<{ oran?: string }>;
  // ---- meta (öneri değil)
  /** "YYYY-AA-GG" */
  planTarihi?: AlanDegeri<string>;
  bolumSayisi?: AlanDegeri<number>;
  /** Plan ek/tadil içeriyor mu (R27). */
  ekTadilVar?: boolean;
  /** Dosya taranmış/okunaksız görsel işaretlendi (R26; Aşama 1 elle, Aşama 2 OCR güveni). */
  okunamiyor?: boolean;
}
export type AlanKodu = Exclude<keyof PlanAlanlari, "ekTadilVar" | "okunamiyor"> | "belge";

/** Ayara dönüşebilecek öneri. `desteklenir=false`: SiteAyar'da karşılığı yok -> kart görünür, Uygula YOK. */
export type AyarAlani =
  | "gecikmeOraniAylik" | "gecikmeYontemi" | "tazminatSirasi" | "mahsupSirasi" // SiteAyar'da var (Aşama 1 uygulanabilir)
  | "dagitimAnahtari" | "olaganToplantiAyi" | "cagriMinGun" | "kararModeli"; // şemada karşılığı yok / elle
export const DESTEKLENEN_AYARLAR: readonly AyarAlani[] = ["gecikmeOraniAylik", "gecikmeYontemi", "tazminatSirasi", "mahsupSirasi"];

export interface Oneri {
  ayarAlani: AyarAlani;
  deger: string | number;
  desteklenir: boolean;
  destekNotu?: string;
  /** TAM_AY gibi: uygulamak için yönetici dayanak (plan/kurul kararı) girmeli. */
  dayanakGerekli?: boolean;
}

export interface Uyari {
  kod: string; // "YP-R01"
  risk: Risk;
  alanKodu: AlanKodu;
  /** Yöneticiye gösterilecek taslak metin (doğrulanmamış atıf notu içerir). */
  tavsiye: string;
  oneri?: Oneri;
  /** "K-01 (KMK m.20)" gibi; boş = atıf yok. */
  atif: string;
  /** Atıf doğrulandı mı: Aşama 1'de her zaman false. */
  dogrulandi: false;
  /** Yalnız bilgi: Uygula/engelleme yok (R12 gibi). */
  yalnizBilgi?: boolean;
  /** Plan sessiz: öneri ürün varsayılanıdır, "planda yok" etiketi gösterilir. */
  etiket?: "PLANDA_YOK";
  altNot: string;
}

/** Sabit değil, ayarlanabilir eşikler/politikalar (ONAY-51 öneri varsayımları kolay değişsin). */
export interface Esikler {
  kanuniOranAylik: string; // "0.05"
  /** R01 tetiğinde kanuni oranı öner (ONAY-51 a). false: yalnız uyarı. */
  r01KanuniOraniOner: boolean;
  /** Plan sessizken ürün varsayılanını "planda yok" etiketiyle öner (ONAY-51 b). */
  planSessizVarsayilanOner: boolean;
  /** R12 yalnız bilgi (ONAY-51 c). */
  r12YalnizBilgi: boolean;
  cagriMinGun: number; // 15
  degisiklikNisabi: string; // "0.8" (4/5)
  planEskiYil: number; // 10
  minGuven: number; // 0.7
  varsayilanOlaganToplantiAyi: number; // 1
  /** Ürün varsayılan mahsup: ANAPARA_ONCE dışındaki hükümler bununla uyumlu sayılır. */
  varsayilanMahsup: readonly MahsupHukmu[];
}

export interface Baglam {
  /** Kurulumdaki daire sayısı (R25). */
  daireSayisi?: number;
  /** Toplu yapı: iki yılda bir toplantı R16 tetiklemez. */
  toplulukYapi?: boolean;
  /** Merkezi ısınma ipucu (R09: yakıt alanı bulunamadıysa). */
  merkeziIsinmaVar?: boolean;
  /** "YYYY-AA-GG"; verilmezse R27 değerlendirilmez (saf fonksiyon: saat okumaz). */
  bugun?: string;
}
